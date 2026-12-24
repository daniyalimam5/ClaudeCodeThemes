// The scene kit: turns a scene definition into one SVG string.
//
// A definition holds:
//   id, name, alt          names and the words a screen reader hears
//   colors: { dark, light } named colors for each mode
//   base                   optional CSS that holds in both modes and never moves
//                          (stroke widths, resting opacity, dash lengths)
//   paint(c)               CSS that only sets colors, from one mode's colors
//   motion(t)              CSS for animation alone: rules and @keyframes.
//                          t(seconds) scales a duration or delay by the speed.
//   defs                   optional <defs> content (gradients, patterns)
//   ground                 markup under the art: the sky, the paper, the sea
//   art                    the drawing, faded by the strength
//
// The plain markup is the resting frame: motion is left out entirely for a
// still scene, and the desktop app takes it out for reduced motion, so each
// moving part already sits somewhere good without it.
//
// Side groups: wrap art that hugs an edge in <g class="L"> or <g class="R">
// and it slides inward as the window narrows, so it stays in view while the
// middle, where the words sit, stays quiet.

export const VIEW_W = 1600
export const VIEW_H = 1000

export const STRENGTH_OPACITY = Object.freeze({ low: 0.5, medium: 0.8, high: 1 })

const SIDES = [
  [160, 75], [145, 150], [130, 225], [115, 300], [100, 375], [85, 450],
]
const SIDE_CSS = SIDES.map(
  ([ratio, dx]) => `@media (max-aspect-ratio: ${ratio}/100){.L{transform:translateX(${dx}px)}.R{transform:translateX(-${dx}px)}}`,
).join('\n')

function seconds(speed) {
  return value => `${(value / speed).toFixed(2).replace(/\.?0+$/, '') || '0'}s`
}

/**
 * Builds a scene.
 * @param def a scene definition
 * @param options mode: 'auto' (follows the app), 'light' or 'dark';
 *   strength: 'low' | 'medium' | 'high'; speed: 0.25 to 3; still: no motion
 */
export function renderScene(def, { mode = 'auto', strength = 'medium', speed = 1, still = false } = {}) {
  const s = Math.max(0.25, Math.min(3, Number(speed) || 1))
  let css = def.base ? `${def.base.trim()}\n` : ''

  if (mode === 'light') css += def.paint(def.colors.light)
  else if (mode === 'dark') css += def.paint(def.colors.dark)
  else css += `${def.paint(def.colors.dark)}\n@media (prefers-color-scheme: light){\n${def.paint(def.colors.light)}\n}`

  if (!still) css += `\n${def.motion(seconds(s))}`
  css += `\n${SIDE_CSS}`

  const opacity = STRENGTH_OPACITY[strength] ?? STRENGTH_OPACITY.medium

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>\n${css.trim()}\n</style>` +
    (def.defs ? `<defs>${def.defs}</defs>` : '') +
    def.ground +
    `<g opacity="${opacity}">${def.art}</g>` +
    '</svg>'
  )
}

// Small helpers the scene files share. All output plain, quoted attributes.

/** A seeded random source, so a scene draws the same every time. */
export function seeded(seed) {
  let a = seed >>> 0

  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Rounds to one decimal for short path data. */
export function r1(v) {
  return Math.round(v * 10) / 10
}

/** A smooth closed or open path through points, as cubic Béziers (Catmull-Rom). */
export function smoothPath(points, closed = false) {
  const p = points
  const n = p.length
  if (n < 2) return ''
  const at = i => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))])
  let d = `M${r1(p[0][0])} ${r1(p[0][1])}`
  const last = closed ? n : n - 1

  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += `C${r1(c1x)} ${r1(c1y)} ${r1(c2x)} ${r1(c2y)} ${r1(p2[0])} ${r1(p2[1])}`
  }

  return closed ? `${d}Z` : d
}

/** Stops of a gradient whose colors come from classes: [[offset, className], ...]. */
export function stops(list) {
  return list.map(([offset, cls]) => `<stop offset="${offset}" class="${cls}"/>`).join('')
}
