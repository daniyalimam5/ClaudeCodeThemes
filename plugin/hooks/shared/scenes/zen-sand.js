// Zen Sand: a raked sand garden seen from above. Concentric rake lines ring
// mossy stones at the sides and top, long parallel lines fade out in the
// middle, a branch reaches in from the top right, and ripples spread slowly.
import { seeded, r1, smoothPath, stops } from './kit.js'

const rand = seeded(108)
const rr = (a, b) => a + rand() * (b - a)
const ri = (a, b) => Math.floor(rr(a, b + 1))
const dot = (x, y) => `M${r1(x)} ${r1(y)}h0`

// An irregular stone outline around 0 0.
function blob(R, squash = 0.84, n = 11, wob = 0.12) {
  const pts = []
  const ph = rr(0, 6)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const r = R * (1 + Math.sin(a * 2 + ph) * wob * 0.6 + rr(-wob, wob) * 0.5)
    pts.push([Math.cos(a) * r, Math.sin(a) * r * squash])
  }
  return smoothPath(pts, true)
}

function stone(x, y, R) {
  let moss = ''
  let mDark = ''
  let mLight = ''
  const patches = R > 40 ? 2 : 1
  for (let p = 0; p < patches; p++) {
    const mx = -R * 0.22 + p * R * 0.42
    const my = -R * 0.2 + p * R * 0.28
    const mr = R * (p ? 0.26 : 0.4)
    moss += `<path class="ms" transform="translate(${r1(mx)} ${r1(my)})" d="${blob(mr, 0.8, 9, 0.3)}"/>`
    for (let i = 0; i < mr * 0.9; i++) {
      const a = rr(0, 6.3)
      const d = Math.sqrt(rand()) * mr * 0.95
      const px = mx + Math.cos(a) * d
      const py = my + Math.sin(a) * d * 0.8
      if (rand() < 0.5) mDark += dot(px, py)
      else mLight += dot(px, py)
    }
  }
  let speck = ''
  for (let i = 0; i < R * 0.5; i++) {
    const a = rr(0, 6.3)
    const d = Math.sqrt(rand()) * R * 0.8
    speck += dot(Math.cos(a) * d, Math.sin(a) * d * 0.8)
  }
  const crack = `M${r1(R * 0.15)} ${r1(R * 0.2)}q${r1(R * 0.2)} ${r1(R * 0.1)} ${r1(R * 0.38)} ${r1(R * 0.02)}`

  return (
    `<g transform="translate(${r1(x)} ${r1(y)})">` +
    `<ellipse cx="${r1(R * 0.2)}" cy="${r1(R * 0.26)}" rx="${r1(R * 1.18)}" ry="${r1(R * 1.02)}" fill="url(#ss)"/>` +
    `<path class="sn" d="${blob(R)}" fill="url(#sf)"/><path class="sx" d="${speck}"/><path class="ck" d="${crack}"/>` +
    `${moss}<path class="md" d="${mDark}"/><path class="ml" d="${mLight}"/></g>`
  )
}

// A cluster: rake rings around one or two stones, with optional ripples.
const masks = []
function cluster(cx, cy, rot, ring, list, ripple = false) {
  const [bx, by, n, gap] = ring
  let rings = ''
  for (let k = 0; k < n; k++) rings += `<ellipse cx="${r1(k * 0.9)}" cy="${r1(k * 0.5)}" rx="${bx + k * gap}" ry="${by + k * gap}"/>`
  const outer = [bx + (n - 1) * gap + 6, by + (n - 1) * gap + 6]
  masks.push(`<ellipse class="mk" transform="translate(${cx} ${cy}) rotate(${rot})" cx="${r1(n * 0.9)}" cy="${r1(n * 0.5)}" rx="${outer[0]}" ry="${outer[1]}"/>`)
  let rip = ''
  if (ripple) {
    for (let i = 0; i < 3; i++) rip += `<ellipse class="rp p${i}" rx="${bx - 4}" ry="${by - 4}"/>`
  }
  return (
    `<g transform="translate(${cx} ${cy}) rotate(${rot})">` +
    `<g class="gs">${rings}</g><g class="gh" transform="translate(0 1.6)">${rings}</g>${rip}` +
    list.map(([x, y, R]) => stone(x, y, R)).join('') +
    '</g>'
  )
}

// The parallel rake pattern: a gentle wave repeated every 15 units.
const wave = []
for (let x = -50; x <= 450; x += 50) wave.push([x, 7.5 + Math.sin((x / 400) * Math.PI * 2) * 2.6])
const waveD = smoothPath(wave)

// A tapered limb as one closed shape.
function limb(pts, w0, w1) {
  const left = []
  const right = []
  const n = pts.length
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(n - 1, i + 1)]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = Math.hypot(dx, dy) || 1
    const w = (w0 + (w1 - w0) * (i / (n - 1))) / 2
    left.push([pts[i][0] - (dy / len) * w, pts[i][1] + (dx / len) * w])
    right.push([pts[i][0] + (dy / len) * w, pts[i][1] - (dx / len) * w])
  }
  return smoothPath([...left, ...right.reverse()], true)
}

function leaf(x, y, ang, L) {
  const W = L * 0.32
  const ca = Math.cos(ang)
  const sa = Math.sin(ang)
  const tx = x + ca * L
  const ty = y + sa * L
  const mx = x + ca * L * 0.45
  const my = y + sa * L * 0.45
  return `M${r1(x)} ${r1(y)}Q${r1(mx - sa * W)} ${r1(my + ca * W)} ${r1(tx)} ${r1(ty)}Q${r1(mx + sa * W)} ${r1(my - ca * W)} ${r1(x)} ${r1(y)}z`
}

// The branch from the top right corner.
const main = [[1680, -40], [1590, 22], [1500, 62], [1410, 92], [1320, 128], [1235, 150]]
let wood = limb(main, 22, 3)
const leaves = ['', '', '']
const lshadow = []
const twigs = [[1, 0.5, 1], [1, 0.5, -1], [2, 0.3, 1], [2, 0.7, -1], [3, 0.4, 1], [3, 0.8, -1], [4, 0.5, 1], [4, 0.2, -1]]
const twigEnds = []
for (const [seg, f, side] of twigs) {
  const a = main[seg]
  const b = main[seg + 1]
  const sx = a[0] + (b[0] - a[0]) * f
  const sy = a[1] + (b[1] - a[1]) * f
  const base = Math.atan2(b[1] - a[1], b[0] - a[0])
  const ang = base + side * rr(0.6, 1.0)
  const L = rr(60, 105) * (1 - seg * 0.1)
  const ex = sx + Math.cos(ang) * L
  const ey = sy + Math.sin(ang) * L
  const mxp = (sx + ex) / 2 + Math.cos(ang + side * 1.57) * 8
  const myp = (sy + ey) / 2 + Math.sin(ang + side * 1.57) * 8
  wood += limb([[sx, sy], [mxp, myp], [ex, ey]], 6 - seg * 0.6, 1.4)
  twigEnds.push([sx, sy, ex, ey, ang])
}
for (const [sx, sy, ex, ey, ang] of twigEnds) {
  for (let i = 0; i < 6; i++) {
    const f = 0.3 + i * 0.13
    const px = sx + (ex - sx) * f
    const py = sy + (ey - sy) * f
    const side = i % 2 ? 1 : -1
    const d = leaf(px, py, ang + side * rr(0.5, 0.95), rr(18, 26))
    leaves[ri(0, 2) === 2 && rand() < 0.4 ? 2 : i % 2] += d
    lshadow.push(d)
  }
  const d = leaf(ex, ey, ang + rr(-0.2, 0.2), rr(20, 28))
  leaves[0] += d
  lshadow.push(d)
}
for (let i = 1; i < main.length - 1; i++) {
  const [x, y] = main[i]
  const d = leaf(x, y + 4, 1.6 + rr(-0.5, 0.5), rr(18, 24))
  leaves[1] += d
  lshadow.push(d)
}
const branch =
  `<g class="R"><g transform="translate(26 44)"><g class="bs sb"><path d="${wood}"/><path d="${lshadow.join('')}"/></g></g>` +
  `<g class="sw"><path class="wd" d="${wood}"/>` +
  `<path class="lf l0" d="${leaves[0]}"/><path class="lf l1" d="${leaves[1]}"/><path class="lf l2" d="${leaves[2]}"/></g></g>`

// Two leaves drifting slowly over the sand, at the sides.
const drift = (x, y, rot, cls, color) => {
  const d = leaf(-12, 0, 0, 24)
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><g class="dl ${cls}"><path class="bs" transform="translate(5 8)" d="${d}"/><path class="lf ${color}" d="${d}"/><path class="vn" d="M-12 0H11"/></g></g>`
}

// Pebbles near the stones.
let pebbles = ''
const PB = [[420, 120, 7], [445, 140, 5], [96, 560, 6], [330, 930, 8], [356, 948, 5], [1190, 860, 7], [1560, 300, 6], [1250, 330, 5], [60, 120, 5]]
for (const [x, y, r] of PB) pebbles += `<ellipse class="pe" cx="${x}" cy="${y}" rx="${r}" ry="${r1(r * 0.78)}"/><ellipse class="ph" cx="${x - r * 0.3}" cy="${r1(y - r * 0.3)}" rx="${r1(r * 0.4)}" ry="${r1(r * 0.25)}"/>`

const art =
  `<rect width="1600" height="1000" fill="url(#rk)" mask="url(#mm)"/>` +
  `<g class="L">${cluster(250, 185, -15, [118, 84, 8, 13], [[-32, -6, 62], [66, 30, 27]])}${cluster(175, 800, 6, [70, 60, 6, 13], [[0, 0, 48]])}</g>` +
  cluster(935, 74, 0, [36, 28, 5, 12], [[0, 0, 22]]) +
  `<g class="R">${cluster(1385, 600, 20, [148, 112, 8, 13], [[12, 10, 78], [-92, -58, 30]], true)}${cluster(1475, 915, -8, [52, 44, 5, 12], [[0, 0, 34]])}</g>` +
  pebbles +
  branch +
  `<g class="R">${drift(1215, 300, 40, 'e0', 'l2')}</g><g class="L">${drift(372, 470, -30, 'e1', 'l0')}</g>`

export default {
  id: 'zen-sand',
  name: 'Zen Sand',
  alt: 'A raked sand garden seen from above, with mossy stones, rake rings and an overhanging branch',
  colors: {
    dark: {
      s0: '#16181d', s1: '#1a1d23', s2: '#14161b', glow: '#9fb0d0', grain: '#3a404c', grain2: '#0c0d11',
      groove: '#0b0c10', hi: '#363c48', mask: '#ffffff', ink: '#000000',
      st1: '#7a808c', st2: '#2a2e36', sRim: '#121418', shadow: '#060709', speck: '#a7adb9',
      moss: '#47603f', mossD: '#2d3f2c', mossL: '#6f8f5f',
      wood: '#2a2522', leafA: '#3d5a3f', leafB: '#557552', leafC: '#8a5a48', vein: '#1c201c', bshade: '#07080a', ripple: '#8a94a8',
      peb: '#5a606c', pebH: '#8d94a2',
    },
    light: {
      s0: '#efe5d3', s1: '#f2e9d9', s2: '#eadfca', glow: '#fff4d6', grain: '#c2ae8a', grain2: '#fbf6ec',
      groove: '#c4ad86', hi: '#fcf8ef', mask: '#ffffff', ink: '#000000',
      st1: '#a7a196', st2: '#5f5a53', sRim: '#4f4a44', shadow: '#9a8461', speck: '#d6d0c4',
      moss: '#71903c', mossD: '#4f6a2a', mossL: '#a1b85a',
      wood: '#5a4232', leafA: '#5f8a3a', leafB: '#86a84a', leafC: '#c8743a', vein: '#3f5a26', bshade: '#a58d68', ripple: '#a8916c',
      peb: '#8e877b', pebH: '#d2ccc0',
    },
  },
  base: `
.g0{stop-opacity:.22}.g1{stop-opacity:0}
.gn{opacity:.5}.gn2{opacity:.6}
.rg,.rh{fill:none;stroke-linecap:round}.rg{stroke-width:1.5}.rh{stroke-width:1.1}
.f0{stop-opacity:1}.f1{stop-opacity:.2}
.gs,.gh{fill:none}.gs{stroke-width:1.6;opacity:.8}.gh{stroke-width:1.2;opacity:.9}
.sn{stroke-width:1.2}.sx{fill:none;stroke-width:1.6;stroke-linecap:round;opacity:.35}.ck{fill:none;stroke-width:1.2;stroke-linecap:round;opacity:.5}
.ss0{stop-opacity:.55}.ss1{stop-opacity:0}
.ms{opacity:.92}.md,.ml{fill:none;stroke-width:2.4;stroke-linecap:round}.md{opacity:.8}.ml{opacity:.7}
.rp{fill:none;stroke-width:1.4;opacity:.25}
.bs{opacity:.22}.lf{opacity:.95}.vn{fill:none;stroke-width:1;opacity:.6}
.pe{opacity:.85}.ph{opacity:.5}`,
  paint: c => `
.s0{stop-color:${c.s0}}.s1{stop-color:${c.s1}}.s2{stop-color:${c.s2}}.g0,.g1{stop-color:${c.glow}}
.gn{fill:${c.grain}}.gn2{fill:${c.grain2}}
.rg{stroke:${c.groove}}.rh{stroke:${c.hi}}.f0,.f1{stop-color:${c.mask}}.mk{fill:${c.ink}}
.gs{stroke:${c.groove}}.gh{stroke:${c.hi}}
.sf0{stop-color:${c.st1}}.sf1{stop-color:${c.st2}}.sn{stroke:${c.sRim}}.sx{stroke:${c.speck}}.ck{stroke:${c.sRim}}
.ss0,.ss1{stop-color:${c.shadow}}
.ms{fill:${c.moss}}.md{stroke:${c.mossD}}.ml{stroke:${c.mossL}}
.rp{stroke:${c.ripple}}
.bs{fill:${c.bshade}}.wd{fill:${c.wood}}.l0{fill:${c.leafA}}.l1{fill:${c.leafB}}.l2{fill:${c.leafC}}.vn{stroke:${c.vein}}
.pe{fill:${c.peb}}.ph{fill:${c.pebH}}`,
  motion: t => `
.rp{transform-box:fill-box;transform-origin:center;animation:rp ${t(18)} ease-out infinite}.p1{animation-delay:${t(-6)}}.p2{animation-delay:${t(-12)}}
.sw,.sb{transform-origin:1640px -40px;animation:sw ${t(14)} ease-in-out infinite}.dl{animation:dl ${t(40)} ease-in-out infinite}.e1{animation-duration:${t(52)};animation-delay:${t(-26)}}
@keyframes rp{0%{transform:scale(1);opacity:.5}80%,100%{transform:scale(1.85);opacity:0}}
@keyframes sw{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-1.2deg)}}
@keyframes dl{0%{transform:translate(-70px,-150px) rotate(-50deg);opacity:0}15%{opacity:1}50%{transform:translate(0,0) rotate(0deg)}85%{opacity:1}100%{transform:translate(60px,160px) rotate(70deg);opacity:0}}`,
  defs:
    `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">${stops([[0, 's1'], [0.5, 's0'], [1, 's2']])}</linearGradient>` +
    `<radialGradient id="gl">${stops([[0, 'g0'], [1, 'g1']])}</radialGradient>` +
    '<pattern id="gr" width="23" height="19" patternUnits="userSpaceOnUse"><circle class="gn" cx="4" cy="5" r=".9"/><circle class="gn2" cx="15" cy="12" r=".8"/><circle class="gn" cx="19" cy="2" r=".6"/><circle class="gn2" cx="8" cy="16" r=".6"/></pattern>' +
    `<pattern id="rk" width="400" height="15" patternUnits="userSpaceOnUse"><path class="rg" d="${waveD}"/><path class="rh" transform="translate(0 1.6)" d="${waveD}"/></pattern>` +
    `<linearGradient id="fd" x1="0" y1="0" x2="1600" y2="0" gradientUnits="userSpaceOnUse">${stops([[0, 'f0'], [0.27, 'f1'], [0.73, 'f1'], [1, 'f0']])}</linearGradient>` +
    `<mask id="mm" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000"><rect width="1600" height="1000" fill="url(#fd)"/>${masks.join('')}</mask>` +
    `<radialGradient id="sf" cx=".36" cy=".3" r=".8">${stops([[0, 'sf0'], [1, 'sf1']])}</radialGradient>` +
    `<radialGradient id="ss">${stops([[0.5, 'ss0'], [1, 'ss1']])}</radialGradient>`,
  ground:
    '<rect width="1600" height="1000" fill="url(#bg)"/>' +
    '<ellipse cx="260" cy="120" rx="760" ry="520" fill="url(#gl)"/>' +
    '<rect width="1600" height="1000" fill="url(#gr)"/>',
  art,
}
