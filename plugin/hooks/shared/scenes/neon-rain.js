// Neon Rain: a rainy night city. Towers stand at both edges with abstract
// neon frames on their faces, a string of lights sags across the top, rain
// slants down slowly, and puddles at the far sides of the foot hold the glow.
import { seeded, r1, stops } from './kit.js'

const rand = seeded(23)
const rr = (a, b) => a + rand() * (b - a)
const int = (a, b) => a + Math.floor(rand() * (b - a + 1))

// Far towers: a ragged random skyline, dim.
function farTowers(x0, x1) {
  let out = ''
  let x = x0
  while (x < x1) {
    const w = int(46, 96)
    const y = int(110, 330)
    out += `<rect class="bf" x="${x}" y="${y}" width="${w + 1}" height="${1000 - y}"/>`
    if (rand() < 0.4) {
      const tw = int(10, 20)
      out += `<rect class="bf" x="${x + int(6, Math.max(6, w - tw - 6))}" y="${y - int(10, 24)}" width="${tw}" height="40"/>`
    }
    if (rand() < 0.5) {
      const ax = x + int(8, w - 8)
      const ah = int(28, 70)
      out += `<line class="ant" x1="${ax}" y1="${y}" x2="${ax}" y2="${y - ah}"/><circle class="tip" cx="${ax}" cy="${y - ah}" r="2.4"/>`
    }
    out += `<rect class="wfar" x="${x + 6}" y="${y + 12}" width="${w - 12}" height="${1000 - y - 12}" fill="url(#wpf)"/>`
    x += w
  }

  return out
}

// Near towers: placed by hand so the signs sit on their faces.
function nearTowers(list) {
  let out = ''
  for (const [x, y, w] of list) {
    out += `<rect class="bn" x="${x}" y="${y}" width="${w + 1}" height="${1000 - y}"/>`
    out += `<rect class="edge" x="${x}" y="${y}" width="${w + 1}" height="3"/>`
    out += `<rect class="wnear" x="${x + 8}" y="${y + 18}" width="${w - 16}" height="${1000 - y - 18}" fill="url(#wpn)"/>`
    for (let k = 0; k < 6; k++) {
      const gx = Math.floor((x + 8 + rand() * (w - 24)) / 14) * 14 + 4
      const gy = Math.floor((y + 24 + rand() * (900 - y - 40)) / 20) * 20 + 5
      if (gx < x + 6 || gx > x + w - 12) continue
      const cls = rand() < 0.6 ? 'lwa' : 'lwc'
      const slow = rand() < 0.25 ? ` lw${int(1, 3)}` : ''
      out += `<rect class="lw ${cls}${slow}" x="${gx}" y="${gy}" width="6" height="9"/>`
    }
  }

  return out
}

// Neon shapes: abstract frames and bars, drawn local to (0,0).
const SHAPES = {
  blade: '<rect x="0" y="0" width="30" height="140" rx="7"/><line x1="9" y1="24" x2="21" y2="24"/><line x1="9" y1="46" x2="21" y2="46"/><line x1="9" y1="68" x2="21" y2="68"/><line x1="9" y1="90" x2="21" y2="90"/><circle cx="15" cy="116" r="6"/>',
  box: '<rect x="0" y="0" width="112" height="42" rx="9"/><line x1="16" y1="21" x2="68" y2="21"/><circle cx="90" cy="21" r="8"/>',
  ring: '<circle cx="0" cy="0" r="27"/><path d="M-13 5A14 14 0 0 0 13 5"/><line x1="-6" y1="-8" x2="-6" y2="-6"/><line x1="6" y1="-8" x2="6" y2="-6"/>',
  tri: '<path d="M0 -32L30 22H-30Z"/><line x1="-12" y1="10" x2="12" y2="10"/>',
  frame: '<rect x="0" y="0" width="72" height="92" rx="5"/><rect x="9" y="9" width="54" height="74" rx="3"/><path d="M16 62Q26 48 36 62T56 62"/>',
  chev: '<path d="M0 0L16 16L0 32"/><path d="M16 0L32 16L16 32"/><path d="M32 0L48 16L32 32"/>',
  strip: '<rect x="0" y="0" width="220" height="18" rx="9"/><line x1="16" y1="9" x2="60" y2="9"/><line x1="74" y1="9" x2="146" y2="9"/><line x1="160" y1="9" x2="204" y2="9"/>',
  arc: '<path d="M0 40A40 40 0 0 1 80 40"/><path d="M14 40A26 26 0 0 1 66 40"/><line x1="-6" y1="48" x2="86" y2="48"/>',
}
const PANEL = {
  blade: '<rect x="-6" y="-6" width="42" height="152" rx="9"/>',
  box: '<rect x="-7" y="-7" width="126" height="56" rx="12"/>',
  ring: '<circle cx="0" cy="0" r="36"/>',
  tri: '<path d="M0 -46L42 30H-42Z"/>',
  frame: '<rect x="-7" y="-7" width="86" height="106" rx="8"/>',
  chev: '<rect x="-10" y="-8" width="68" height="48" rx="8"/>',
  strip: '<rect x="-8" y="-8" width="236" height="34" rx="14"/>',
  arc: '<rect x="-14" y="-6" width="108" height="64" rx="10"/>',
}
const SIZE = { blade: [15, 70], box: [56, 21], ring: [0, 0], tri: [0, 0], frame: [36, 46], chev: [24, 16], strip: [110, 9], arc: [40, 30] }

function sign(type, x, y, col, hum) {
  const [cx, cy] = SIZE[type]
  return (
    `<ellipse class="spill" cx="${x + cx}" cy="${y + cy}" rx="${110 + cx}" ry="${100 + cy}" fill="url(#g${col})"/>` +
    `<g class="${hum}" transform="translate(${x} ${y})"><g class="pan">${PANEL[type]}</g>` +
    `<g class="gw s${col}">${SHAPES[type]}</g><g class="nn s${col}">${SHAPES[type]}</g></g>`
  )
}

// Left side.
const leftNear = [[-10, 330, 96], [86, 250, 80], [166, 430, 112], [278, 300, 84]]
const rightNear = [[1232, 290, 90], [1322, 390, 104], [1426, 240, 82], [1508, 340, 110]]

const leftArt =
  farTowers(-20, 470) +
  nearTowers(leftNear) +
  sign('blade', 70, 300, 'm', 'h1') +
  sign('box', 184, 476, 'c', 'h2') +
  sign('ring', 320, 388, 'v', 'h3') +
  sign('frame', 12, 450, 'c', 'h3') +
  sign('arc', 286, 560, 'm', 'h2') +
  sign('strip', 30, 700, 'm', 'h1') +
  sign('chev', 196, 620, 'a', 'h3')

const rightArt =
  farTowers(1130, 1640) +
  nearTowers(rightNear) +
  sign('blade', 1412, 286, 'c', 'h2') +
  sign('box', 1332, 440, 'm', 'h1') +
  sign('tri', 1556, 418, 'v', 'h2') +
  sign('chev', 1250, 350, 'm', 'h3') +
  sign('frame', 1450, 540, 'm', 'h1') +
  sign('ring', 1290, 600, 'c', 'h3') +
  sign('strip', 1340, 712, 'c', 'h2')

// A sagging wire with a string of lights across the top band.
const P0 = [-20, 108]
const P1 = [800, 280]
const P2 = [1620, 98]
const qb = t => [
  (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0],
  (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1],
]
let bulbs = ''
const BC = ['m', 'c', 'a', 'v']
for (let i = 0; i < 25; i++) {
  const [x, y] = qb(0.04 + i * 0.038)
  const col = BC[i % 4]
  bulbs += `<line class="ant" x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x)}" y2="${r1(y + 9)}"/><g class="b${i % 3}"><circle class="bh f${col}" cx="${r1(x)}" cy="${r1(y + 13)}" r="11"/><circle class="f${col}" cx="${r1(x)}" cy="${r1(y + 13)}" r="3.6"/></g>`
}
const wires =
  `<path class="wire" d="M${P0[0]} ${P0[1]}Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}"/>` +
  '<path class="wire w2" d="M-20 52Q760 150 1620 40"/>' +
  bulbs

// Puddles at the far sides of the foot, holding the reflections.
function puddle(id, cx, cols) {
  let out = `<ellipse class="pud" cx="${cx}" cy="958" rx="236" ry="30" fill="url(#pd)"/><g clip-path="url(#${id})"><g class="sway">`
  cols.forEach(([x, col], k) => {
    out += `<line class="rf s${col}" x1="${x}" y1="930" x2="${x}" y2="992" stroke-width="${k % 2 ? 6 : 10}"/>`
  })
  out += '</g></g>'
  for (let k = 0; k < 4; k++) {
    out += `<ellipse class="rp q${k}" cx="${r1(cx - 150 + k * 95 + rr(-20, 20))}" cy="${r1(950 + rr(-10, 14))}" rx="14" ry="3.4"/>`
  }

  return out
}

// Rain: thin slanted streaks, thicker at the sides, faint in the middle.
let rain = ''
for (let i = 0; i < 124; i++) {
  const side = i < 92
  const x = side ? (rand() < 0.5 ? rr(-20, 470) : rr(1130, 1640)) : rr(470, 1130)
  const y = rr(-40, 1000)
  const len = rr(26, 60)
  rain += `<line class="rn s${i % 4} e${int(0, 7)}${side ? '' : ' rm'}" x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x - len * 0.2)}" y2="${r1(y + len)}"/>`
}

export default {
  id: 'neon-rain',
  name: 'Neon Rain',
  alt: 'A rainy night city with neon frames glowing on towers and puddles reflecting the light',
  colors: {
    dark: {
      sky1: '#0b0a16', sky2: '#110e21', sky3: '#19122d', haze: '#5a3fd0', far: '#1a1630', near: '#110e1e',
      edge: '#2a2346', win: '#3b345c', pan: '#0c0a15', m: '#ff4fae', c: '#3fe4ee', v: '#a97dff', a: '#ffb65c',
      ant: '#2c2547', street: '#0d0b18', rain: '#a3b6ea', pd1: '#2b2150', pd2: '#0d0b18', lwa: '#ffcf8a', lwc: '#8ff0f5',
    },
    light: {
      sky1: '#eef0f5', sky2: '#e6e9f0', sky3: '#dde1ea', haze: '#b9b2dd', far: '#cfd3de', near: '#b8bdcd',
      edge: '#a6acbf', win: '#9aa2b8', pan: '#aab0c2', m: '#cf5d99', c: '#3a9aa8', v: '#8672c4', a: '#c98d45',
      ant: '#9aa1b5', street: '#d6dae3', rain: '#6d7891', pd1: '#f4f6fa', pd2: '#cdd2dd', lwa: '#f1d29e', lwc: '#a9dde2',
    },
  },
  base: `
.h1s{stop-opacity:.28}.h0s{stop-opacity:0}.gs1{stop-opacity:.55}.gs0{stop-opacity:0}.p1s{stop-opacity:.9}.p0s{stop-opacity:.2}
.ant{stroke-width:1.6}.tip{opacity:.9}.wfar{opacity:.35}.wnear{opacity:.5}.lw{opacity:.75}
.spill{opacity:.45}.pan{opacity:.85}
.gw,.nn,.rf{fill:none;stroke-linecap:round;stroke-linejoin:round}
.gw{stroke-width:11;opacity:.2}.nn{stroke-width:2.6}
.wire{fill:none;stroke-width:1.8}.w2{opacity:.6}.bh{opacity:.28}
.rf{stroke-dasharray:5 5;opacity:.38}.rp{fill:none;stroke-width:1.2;opacity:.3}
.rn{stroke-width:1.2;stroke-linecap:round;opacity:.34}.rm{opacity:.13}
.fog{opacity:.5}
@media (max-width: 1050px){.rm{opacity:.06}}`,
  paint: c => `
.k1{stop-color:${c.sky1}}.k2{stop-color:${c.sky2}}.k3{stop-color:${c.sky3}}
.h1s,.h0s{stop-color:${c.haze}}
.gm .gs1,.gm .gs0{stop-color:${c.m}}.gc .gs1,.gc .gs0{stop-color:${c.c}}.gv .gs1,.gv .gs0{stop-color:${c.v}}.ga .gs1,.ga .gs0{stop-color:${c.a}}
.p1s{stop-color:${c.pd1}}.p0s{stop-color:${c.pd2}}
.bf{fill:${c.far}}.bn{fill:${c.near}}.edge{fill:${c.edge}}.wd{fill:${c.win}}
.ant,.wire{stroke:${c.ant}}.tip{fill:${c.m}}.pan{fill:${c.pan}}
.lwa{fill:${c.lwa}}.lwc{fill:${c.lwc}}
.sm{stroke:${c.m}}.sc{stroke:${c.c}}.sv{stroke:${c.v}}.sa{stroke:${c.a}}
.fm{fill:${c.m}}.fc{fill:${c.c}}.fv{fill:${c.v}}.fa{fill:${c.a}}
.street{fill:${c.street}}.rp{stroke:${c.c}}.rn{stroke:${c.rain}}`,
  motion: t => `
.h1{animation:hum ${t(7)} ease-in-out infinite}
.h2{animation:hum ${t(9)} ease-in-out infinite;animation-delay:${t(-3)}}
.h3{animation:hum ${t(11)} ease-in-out infinite;animation-delay:${t(-6)}}
.b0{animation:tw ${t(6)} ease-in-out infinite}
.b1{animation:tw ${t(6)} ease-in-out infinite;animation-delay:${t(-2)}}
.b2{animation:tw ${t(6)} ease-in-out infinite;animation-delay:${t(-4)}}
.lw1{animation:lit ${t(16)} ease-in-out infinite}
.lw2{animation:lit ${t(22)} ease-in-out infinite;animation-delay:${t(-8)}}
.lw3{animation:lit ${t(28)} ease-in-out infinite;animation-delay:${t(-15)}}
.rn{animation:rain ${t(3.4)} linear infinite}
.s1{animation-duration:${t(2.8)}}.s2{animation-duration:${t(3.9)}}.s3{animation-duration:${t(3.1)}}
.e1{animation-delay:${t(-0.4)}}.e2{animation-delay:${t(-0.8)}}.e3{animation-delay:${t(-1.2)}}.e4{animation-delay:${t(-1.6)}}
.e5{animation-delay:${t(-2)}}.e6{animation-delay:${t(-2.4)}}.e7{animation-delay:${t(-2.8)}}
.rp{transform-box:fill-box;transform-origin:center;animation:rip ${t(5)} ease-out infinite}
.q1{animation-delay:${t(-1.3)}}.q2{animation-delay:${t(-2.6)}}.q3{animation-delay:${t(-3.8)}}
.sway{animation:sw ${t(6)} ease-in-out infinite}
.fog{animation:fog ${t(40)} ease-in-out infinite}
@keyframes hum{0%,100%{opacity:1}50%{opacity:.74}}
@keyframes tw{0%,100%{opacity:1}50%{opacity:.55}}
@keyframes lit{0%,40%{opacity:.75}55%,85%{opacity:.12}100%{opacity:.75}}
@keyframes rain{from{transform:translate(120px,-600px)}to{transform:translate(-120px,600px)}}
@keyframes rip{0%{transform:scale(.6);opacity:.5}80%,100%{transform:scale(3.4);opacity:0}}
@keyframes sw{0%,100%{transform:translateX(-3px)}50%{transform:translateX(3px)}}
@keyframes fog{0%,100%{transform:translateX(-40px)}50%{transform:translateX(40px)}}`,
  defs:
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'k1'], [0.55, 'k2'], [1, 'k3']])}</linearGradient>` +
    `<radialGradient id="hz">${stops([[0, 'h1s'], [1, 'h0s']])}</radialGradient>` +
    ['m', 'c', 'v', 'a'].map(k => `<radialGradient id="g${k}" class="g${k}">${stops([[0, 'gs1'], [1, 'gs0']])}</radialGradient>`).join('') +
    `<radialGradient id="pd">${stops([[0, 'p1s'], [1, 'p0s']])}</radialGradient>` +
    '<pattern id="wpf" width="12" height="18" patternUnits="userSpaceOnUse"><rect class="wd" x="3" y="4" width="5" height="8"/></pattern>' +
    '<pattern id="wpn" width="14" height="20" patternUnits="userSpaceOnUse"><rect class="wd" x="4" y="5" width="6" height="9"/></pattern>' +
    '<clipPath id="pl"><ellipse cx="200" cy="958" rx="236" ry="30"/></clipPath>' +
    '<clipPath id="pr"><ellipse cx="1400" cy="958" rx="236" ry="30"/></clipPath>',
  ground:
    '<rect width="1600" height="1000" fill="url(#sky)"/>' +
    '<ellipse cx="800" cy="40" rx="520" ry="200" fill="url(#hz)"/>' +
    '<ellipse cx="160" cy="620" rx="520" ry="460" fill="url(#hz)"/><ellipse cx="1450" cy="520" rx="520" ry="480" fill="url(#hz)"/>' +
    '<rect class="street" x="0" y="922" width="1600" height="78"/>',
  art:
    wires +
    `<g class="L">${leftArt}${puddle('pl', 200, [[85, 'm'], [140, 'm'], [199, 'c'], [240, 'a'], [320, 'v']])}</g>` +
    `<g class="R">${rightArt}${puddle('pr', 1400, [[1274, 'm'], [1310, 'c'], [1388, 'm'], [1427, 'c'], [1480, 'm'], [1556, 'v']])}</g>` +
    '<g class="fog"><ellipse cx="200" cy="860" rx="320" ry="60" fill="url(#hz)"/><ellipse cx="1420" cy="840" rx="320" ry="60" fill="url(#hz)"/></g>' +
    rain,
}
