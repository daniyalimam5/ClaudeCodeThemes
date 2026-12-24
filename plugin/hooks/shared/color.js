// Color math shared by the plugin and the Studio. Plain JS, no DOM.

const HEX = /^#[0-9a-f]{6}$/i

export function isHex(value) {
  return typeof value === 'string' && HEX.test(value)
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)

  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex([r, g, b]) {
  const part = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')

  return `#${part(r)}${part(g)}${part(b)}`
}

export function rgbToHsl([r, g, b]) {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0
  let s = 0

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
  }

  return [h, s, l]
}

export function hslToRgb([h, s, l]) {
  h = ((h % 360) + 360) % 360
  s = Math.max(0, Math.min(1, s))
  l = Math.max(0, Math.min(1, l))
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let rgb

  if (h < 60) rgb = [c, x, 0]
  else if (h < 120) rgb = [x, c, 0]
  else if (h < 180) rgb = [0, c, x]
  else if (h < 240) rgb = [0, x, c]
  else if (h < 300) rgb = [x, 0, c]
  else rgb = [c, 0, x]

  return rgb.map(v => (v + m) * 255)
}

export function hexToHsl(hex) {
  return rgbToHsl(hexToRgb(hex))
}

export function hsl(h, s, l) {
  return rgbToHex(hslToRgb([h, s, l]))
}

function channel(v) {
  v /= 255

  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

/** WCAG relative luminance, 0 to 1. */
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex)

  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a, b) {
  const la = luminance(a)
  const lb = luminance(b)

  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

export function mix(a, b, t) {
  const x = hexToRgb(a)
  const y = hexToRgb(b)

  return rgbToHex(x.map((v, i) => v + (y[i] - v) * t))
}

/** Moves a color's lightness until it reaches `ratio` against `bg`, keeping its hue. */
export function ensureContrast(fg, bg, ratio) {
  if (contrast(fg, bg) >= ratio) return fg
  const [h, s] = hexToHsl(fg)
  const towardLight = luminance(bg) < 0.18
  let best = towardLight ? '#ffffff' : '#000000'

  for (let i = 0; i <= 100; i++) {
    const l = towardLight ? i / 100 : 1 - i / 100
    const candidate = hsl(h, s, l)

    if (contrast(candidate, bg) >= ratio) {
      best = candidate
      break
    }
  }

  // Search from the other side: the closest lightness that passes.
  const [, , l0] = hexToHsl(fg)
  for (let step = 0; step <= 100; step++) {
    const l = towardLight ? l0 + step / 100 : l0 - step / 100
    if (l < 0 || l > 1) break
    const candidate = hsl(h, s, l)
    if (contrast(candidate, bg) >= ratio) return candidate
  }

  return best
}

export const SURFACES_LIGHT = ['surface0', 'surface1', 'surface2']
export const SURFACES_DARK = ['surface0', 'surface1', 'surface2', 'surface3']
export const ROLE_NAMES = ['accent', 'danger', 'success', 'warning', 'pro']

/** The contrast figures the Studio shows, one row per check. */
export function contrastReport(theme) {
  const rows = []

  for (const mode of ['light', 'dark']) {
    const m = theme[mode]
    const surfaces = mode === 'light' ? SURFACES_LIGHT : SURFACES_DARK

    for (const s of surfaces) {
      rows.push({ mode, text: 'textPrimary', on: s, ratio: contrast(m.textPrimary, m[s]), target: 7 })
    }
    for (const s of ['surface0', 'surface2']) {
      rows.push({ mode, text: 'textSecondary', on: s, ratio: contrast(m.textSecondary, m[s]), target: 5.5 })
      rows.push({ mode, text: 'textMuted', on: s, ratio: contrast(m.textMuted, m[s]), target: 4.5 })
    }
  }

  return rows.map(row => ({ ...row, isOk: row.ratio >= row.target }))
}

/**
 * Returns a copy whose text colors meet the targets in contrastReport, and
 * whose dark surface-3 stays close to surface-0, the usual cause of
 * "Desktop won't paint" lines.
 */
export function fixContrast(theme) {
  const next = structuredCloneSafe(theme)

  for (const mode of ['light', 'dark']) {
    const m = next[mode]
    const surfaces = mode === 'light' ? SURFACES_LIGHT : SURFACES_DARK
    orderSurfaces(m, surfaces)

    if (mode === 'dark') {
      const [h, s, l0] = hexToHsl(m.surface0)
      const [, , l3] = hexToHsl(m.surface3)
      if (l3 - l0 > 0.12) m.surface3 = hsl(h, s, l0 + 0.1)
    }

    const fit = (key, ratio, on) => {
      for (let pass = 0; pass < 3; pass++) {
        for (const s of on) m[key] = ensureContrast(m[key], m[s], ratio)
      }
    }
    fit('textPrimary', 7.5, surfaces)
    fit('textSecondary', 5.8, ['surface0', 'surface2', surfaces[surfaces.length - 1]])
    fit('textMuted', 4.7, ['surface0', 'surface2', surfaces[surfaces.length - 1]])
  }

  return next
}

function orderSurfaces(m, surfaces) {
  // Each later surface is as light as or lighter than the one before.
  for (let i = 1; i < surfaces.length; i++) {
    const prev = m[surfaces[i - 1]]
    if (luminance(m[surfaces[i]]) < luminance(prev)) m[surfaces[i]] = prev
  }
}

function structuredCloneSafe(value) {
  return JSON.parse(JSON.stringify(value))
}

/** Hue distance in degrees, 0 to 180. */
function hueGap(a, b) {
  const d = Math.abs(a - b) % 360

  return d > 180 ? 360 - d : d
}

/** Pulls a role's hue toward its meaning: red, green or amber. */
function roleNear(targetHue, fromHue, s, l, pull = 0.8) {
  const d = ((fromHue - targetHue + 540) % 360) - 180
  const h = targetHue + d * (1 - pull)

  return hsl(h, s, l)
}

/**
 * A whole palette from one color: tinted grays for both modes, and roles
 * whose meaning holds (danger red, success green, warning amber).
 */
export function paletteFromColor(seed) {
  const [h, s0] = hexToHsl(isHex(seed) ? seed : '#7b68e0')
  const s = Math.max(0.35, Math.min(0.85, s0))
  const gray = Math.min(0.28, s * 0.3)
  const accent = hsl(h, s, 0.56)
  const pro = hsl(h + (hueGap(h, 25) < 40 ? 260 : 25), Math.min(0.75, s), 0.55)

  const theme = {
    roles: {
      accent,
      danger: roleNear(356, h, 0.62, 0.5),
      success: roleNear(140, h, 0.45, 0.42),
      warning: roleNear(38, h, 0.75, 0.45),
      pro,
    },
    light: {
      surface0: hsl(h, gray, 0.94),
      surface1: hsl(h, gray, 0.965),
      surface2: hsl(h, gray * 0.8, 0.99),
      textPrimary: hsl(h, gray * 1.2, 0.13),
      textSecondary: hsl(h, gray, 0.28),
      textMuted: hsl(h, gray * 0.8, 0.38),
    },
    dark: {
      surface0: hsl(h, gray * 0.9, 0.075),
      surface1: hsl(h, gray * 0.9, 0.1),
      surface2: hsl(h, gray * 0.85, 0.125),
      surface3: hsl(h, gray * 0.8, 0.16),
      textPrimary: hsl(h, gray * 0.8, 0.94),
      textSecondary: hsl(h, gray * 0.6, 0.8),
      textMuted: hsl(h, gray * 0.6, 0.66),
    },
  }

  return fixContrast(theme)
}

/**
 * A palette from a handful of picked colors, such as an image's main colors.
 * The most colorful one leads; the darkest and lightest tint the grays.
 */
export function paletteFromColors(colors) {
  const list = colors.filter(isHex)
  if (list.length === 0) return paletteFromColor('#7b68e0')

  const scored = list
    .map(hex => {
      const [h, s, l] = hexToHsl(hex)
      return { hex, h, s, l, score: s * (1 - Math.abs(l - 0.5) * 1.4) }
    })
    .sort((a, b) => b.score - a.score)

  const lead = scored[0]
  const base = paletteFromColor(lead.hex)
  const second = scored.find(c => hueGap(c.h, lead.h) > 35 && c.s > 0.25)
  if (second) base.roles.pro = hsl(second.h, Math.min(0.75, Math.max(0.4, second.s)), 0.55)

  const byLight = [...scored].sort((a, b) => a.l - b.l)
  const dark = byLight[0]
  const light = byLight[byLight.length - 1]

  if (dark.l < 0.35) {
    const g = Math.min(0.3, dark.s)
    base.dark.surface0 = hsl(dark.h, g, 0.075)
    base.dark.surface1 = hsl(dark.h, g, 0.1)
    base.dark.surface2 = hsl(dark.h, g * 0.9, 0.125)
    base.dark.surface3 = hsl(dark.h, g * 0.85, 0.16)
  }
  if (light.l > 0.65) {
    const g = Math.min(0.3, light.s)
    base.light.surface0 = hsl(light.h, g, 0.94)
    base.light.surface1 = hsl(light.h, g, 0.965)
    base.light.surface2 = hsl(light.h, g * 0.8, 0.99)
  }

  return fixContrast(base)
}
