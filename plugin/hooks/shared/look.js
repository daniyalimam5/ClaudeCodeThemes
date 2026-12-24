// Turns a checked theme into what $.theme.set takes, and the scene to draw.
// Plain JS: the plugin uses it to apply a theme, the tests and the Studio to
// check one.
import { buildScene, sceneAlt } from './scenes/index.js'
import { STRENGTHS } from './format.js'
import { themeColors, unpaintedLine } from './paint.js'

export { themeColors, unpaintedLine }

/** Proven in the desktop app: no blur (line art turned to mush at 18), a light veil. */
export const GLASS_BLUR = 0

/** Solid message cards keep words off the wallpaper; the names follow light and dark. */
export const CARD_STYLE = Object.freeze({
  AssistantMessage: { backgroundColor: 'surface-1', radius: 12, paddingX: 16, paddingY: 12 },
  UserMessage: { backgroundColor: 'surface-3', radius: 14, paddingX: 14, paddingY: 10 },
  ToolUse: { backgroundColor: 'surface-1', radius: 8, paddingX: 10, paddingY: 4 },
})

const GLASS_SHIFT = { low: 0.15, medium: 0, high: -0.12 }

export function glassOpacity(base, strength) {
  const v = (typeof base === 'number' ? base : 0.45) + (GLASS_SHIFT[strength] ?? 0)

  return Math.round(Math.max(0, Math.min(0.9, v)) * 100) / 100
}

/** Short stable hash, so a changed scene gets a new name and is drawn again. */
export function shortHash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }

  return (h >>> 0).toString(36)
}

function endOfFirstTag(svg) {
  let quote = ''
  for (let i = 0; i < svg.length; i++) {
    const ch = svg[i]
    if (quote) {
      if (ch === quote) quote = ''
    } else if (ch === '"' || ch === "'") quote = ch
    else if (ch === '>') return i + 1
  }

  return -1
}

/** A checked custom drawing, faded by strength and held still on request. */
export function customScene(svg, { strength = 'medium', still = false } = {}) {
  const open = endOfFirstTag(svg)
  const close = svg.lastIndexOf('</svg>')
  if (open < 0 || close < open) return svg
  const opacity = { low: 0.5, medium: 0.8, high: 1 }[strength] ?? 0.8

  return (
    svg.slice(0, open) +
    (still ? '<style>*{animation:none!important}</style>' : '') +
    `<g opacity="${opacity}">${svg.slice(open, close)}</g></svg>`
  )
}

/**
 * Everything needed to apply a checked theme.
 * @param theme a theme that passed validateTheme
 * @param settings strength (overrides the theme's), animate (false: a still), cards (overrides the theme's)
 * @returns plain: ThemeSetArgs without style; readable: with solid cards, or null;
 *   problems: makeColors' lines; scene: { name, svg, alt } or null
 */
export function buildLook(theme, settings = {}) {
  const sceneDef = theme.scene ?? { kind: 'none' }
  const strength = STRENGTHS.includes(settings.strength) ? settings.strength : sceneDef.strength ?? 'medium'
  const still = settings.animate === false
  const cards = typeof settings.cards === 'boolean' ? settings.cards : theme.cards !== false
  const { theme: colors, problems } = themeColors(theme)

  let scene = null
  let backdrop

  if (sceneDef.kind === 'builtin') {
    const svg = buildScene(sceneDef.id, { strength, speed: sceneDef.speed ?? 1, still })
    scene = { svg, alt: sceneAlt(sceneDef.id) }
  } else if (sceneDef.kind === 'svg' && sceneDef.svg) {
    scene = { svg: customScene(sceneDef.svg, { strength, still }), alt: `${theme.name}, a picture redrawn as vector art` }
  } else if (sceneDef.kind === 'gradient' && sceneDef.stops?.length >= 2) {
    backdrop = { gradient: { stops: [...sceneDef.stops], angle: sceneDef.angle ?? 180 } }
  }

  if (scene) {
    scene.name = `cct-${shortHash(scene.svg)}`
    backdrop = { scene: scene.name, glass: { blur: GLASS_BLUR, opacity: glassOpacity(theme.glass?.opacity, strength) } }
  }

  const plain = backdrop ? { colors, backdrop } : { colors }
  const readable = cards ? { ...plain, style: CARD_STYLE } : null

  return { plain, readable, problems, scene, strength, still, cards }
}
