// Aurora: curtains of northern light across the top band that sway and shift
// slowly over a starry sky, with snowy spruce ridges low on the far left and
// right. By day: a pale icy sky with soft pastel ribbons.
import { seeded, r1, smoothPath, stops } from './kit.js'

const rand = seeded(77)
const rr = (a, b) => a + rand() * (b - a)

// A curtain: a smooth lower edge with a taller, softer top above it. The edge
// sags lower at the sides (where there is room) and stays high in the middle.
function curtain({ x0, x1, mid, sag, height, waves, phase }) {
  const bottom = []
  const top = []
  const n = 16
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    const u = (x - 800) / 800
    const side = Math.min(1, u * u * 1.4)
    const y = mid + sag * side + 26 * Math.sin(phase + (i / n) * Math.PI * waves) + rr(-8, 8)
    bottom.push([x, y])
    top.push([x + rr(-20, 20), y - height * (0.75 + 0.4 * Math.sin(phase * 2 + i * 0.9)) - rr(0, 30)])
  }
  const edge = smoothPath(bottom)
  const back = smoothPath(top.reverse()).replace(/^M/, 'L')

  return { body: `${edge}${back}Z`, edge }
}

const A = curtain({ x0: -260, x1: 1860, mid: 175, sag: 170, height: 190, waves: 3.2, phase: 0.4 })
const B = curtain({ x0: -200, x1: 1800, mid: 110, sag: 130, height: 150, waves: 2.4, phase: 2.1 })
const C = curtain({ x0: -300, x1: 1100, mid: 210, sag: 120, height: 130, waves: 2, phase: 4.2 })
const D = curtain({ x0: 700, x1: 1900, mid: 140, sag: 150, height: 160, waves: 2.2, phase: 1.3 })

const ribbon = (cv, k, gid) =>
  `<g class="cv c${k}"><g class="sh s${k}"><path class="bd" fill="url(#${gid})" d="${cv.body}"/>` +
  `<path class="ry" fill="url(#rays)" d="${cv.body}"/>` +
  `<path class="ed e${k}" d="${cv.edge}"/><path class="sm" d="${cv.edge}"/></g></g>`

// Stars, fewer and smaller in the middle.
let stars = ''
for (let i = 0; i < 70; i++) {
  const x = rr(10, 1590)
  const mid = x > 420 && x < 1180
  const y = mid ? rr(10, 240) : rr(10, 640)
  const r = mid ? rr(0.6, 1.2) : rr(0.7, 1.9)
  const tw = i % 4 === 0 ? ` tw d${i % 5}` : ''
  stars += `<circle class="st${tw}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"/>`
}

// A snow ridge with a row of spruces along its crest.
function spruce(x, y, h) {
  const w = h * 0.3
  const tiers = 4
  const right = []
  let ty = y
  for (let i = 1; i <= tiers; i++) {
    ty = y - h + (h * 0.88 * i) / tiers
    const tw = (w * i) / tiers
    right.push([x + tw, ty])
    if (i < tiers) right.push([x + tw * 0.45, ty - h * 0.03])
  }
  right.push([x + w * 0.08, ty], [x + w * 0.08, y])
  const left = right.slice().reverse().map(([px, py]) => [2 * x - px, py])
  const R = Math.round
  let d = `M${R(x)} ${R(y - h)}`
  for (const [px, py] of [...right, ...left]) d += `L${R(px)} ${R(py)}`

  return `${d}Z`
}
function slope(x, x0, x1, yHigh, yLow) {
  const u = Math.max(0, Math.min(1, (x - x0) / (x1 - x0)))

  return yHigh + (yLow - yHigh) * (u * u * (3 - 2 * u))
}
function shore(dir) {
  // dir 1 = left side, -1 = right side; positions are in left-side terms.
  const px = x => (dir === 1 ? x : 1600 - x)
  const backLine = x => slope(x, 120, 560, 770, 1000) + 14 * Math.sin(x / 70)
  const frontLine = x => slope(x, 60, 470, 850, 1010) + 10 * Math.sin(x / 55 + 1)
  const pts = (fn, x1) => {
    const out = []
    for (let x = -460; x <= x1; x += 40) out.push([px(x), fn(x)])

    return out
  }
  const close = list => `${smoothPath(list)}L${r1(list[list.length - 1][0])} 1015L${r1(list[0][0])} 1015Z`
  let back = ''
  let front = ''
  for (let x = -300; x < 440; x += rr(20, 34)) {
    const y = backLine(x)
    if (y > 960) continue
    back += spruce(px(x), y + 4, rr(40, 78) * (1 - (y - 770) / 420))
  }
  for (let x = -320; x < 330; x += rr(26, 42)) {
    const y = frontLine(x)
    if (y > 980) continue
    front += spruce(px(x), y + 5, rr(60, 112) * (1 - (y - 850) / 300))
  }

  return (
    `<path class="tb" d="${back}"/><path class="sb" fill="url(#snow)" d="${close(pts(backLine, 640))}"/>` +
    `<path class="tf" d="${front}"/><path class="sf" fill="url(#snow)" d="${close(pts(frontLine, 560))}"/>`
  )
}

export default {
  id: 'aurora',
  name: 'Aurora',
  alt: 'Curtains of green and violet northern light swaying over a starry sky and snowy spruce ridges',
  colors: {
    dark: {
      k1: '#050a16', k2: '#08121f', k3: '#0d1d2a', hz: '#1a6b5c', green: '#56f0a8', teal: '#3fd6d0', violet: '#9a6cff', pink: '#e27ad6',
      star: '#e4f0ff', snowA: '#93a8b8', snowB: '#34465a', treeB: '#0e1a24', treeF: '#060d14',
    },
    light: {
      k1: '#dce9f0', k2: '#e8f0f4', k3: '#f2f6f7', hz: '#bfe6d8', green: '#3fbf8f', teal: '#4cb3c4', violet: '#9583dc', pink: '#d58cc8',
      star: '#e2ecf2', snowA: '#ffffff', snowB: '#d6e2ea', treeB: '#6d8590', treeF: '#3a515a',
    },
  },
  base: `
.z0{stop-opacity:0}.z1{stop-opacity:.22}.z2{stop-opacity:.42}.z3{stop-opacity:.72}.h1{stop-opacity:.35}.h2{stop-opacity:0}
.st{opacity:.8}
.bd{opacity:.9}.ry{opacity:.5}
.ed{fill:none;stroke-width:7;stroke-linecap:round;opacity:.28}
.sm{fill:none;stroke-width:1.8;stroke-linecap:round;stroke-dasharray:60 40 14 90;opacity:.7}
.c1{opacity:.75}.c2{opacity:.6}.c3{opacity:.7}
.rl{opacity:.32}`,
  paint: c => `
.k1{stop-color:${c.k1}}.k2{stop-color:${c.k2}}.k3{stop-color:${c.k3}}.hz{stop-color:${c.hz}}
.gG{stop-color:${c.green}}.gT{stop-color:${c.teal}}.gV{stop-color:${c.violet}}.gP{stop-color:${c.pink}}
.rl{fill:${c.green}}.st{fill:${c.star}}
.e0,.e2,.sm{stroke:${c.green}}.e1{stroke:${c.pink}}.e3{stroke:${c.teal}}
.sA{stop-color:${c.snowA}}.sB{stop-color:${c.snowB}}.tb{fill:${c.treeB}}.tf{fill:${c.treeF}}`,
  motion: t => `
.cv{transform-box:fill-box;transform-origin:50% 0;animation:sw ${t(34)} ease-in-out infinite}
.c1{animation-duration:${t(44)};animation-delay:${t(-12)}}.c2{animation-duration:${t(28)};animation-delay:${t(-6)}}.c3{animation-duration:${t(39)};animation-delay:${t(-20)}}
.sh{animation:sh ${t(21)} ease-in-out infinite}
.s1{animation-duration:${t(26)};animation-delay:${t(-9)}}.s2{animation-duration:${t(18)};animation-delay:${t(-4)}}.s3{animation-duration:${t(24)};animation-delay:${t(-15)}}
.sm{animation:sm ${t(30)} linear infinite}
.tw{animation:tw ${t(10)} ease-in-out infinite}
.d1{animation-delay:${t(-2)}}.d2{animation-delay:${t(-4)}}.d3{animation-delay:${t(-6)}}.d4{animation-delay:${t(-8)}}
@keyframes sw{0%,100%{transform:translateX(-28px) scaleY(.97)}50%{transform:translateX(28px) scaleY(1.05)}}
@keyframes sh{0%,100%{opacity:1}50%{opacity:.62}}
@keyframes sm{to{stroke-dashoffset:-204}}
@keyframes tw{0%,100%{opacity:.8}50%{opacity:.3}}`,
  defs:
    `<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'k1'], [0.6, 'k2'], [1, 'k3']])}</linearGradient>` +
    `<radialGradient id="hg"><stop offset="0" class="hz h1"/><stop offset="1" class="hz h2"/></radialGradient>` +
    '<linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="gV z0"/><stop offset=".45" class="gV z1"/><stop offset=".78" class="gT z2"/><stop offset="1" class="gG z3"/></linearGradient>' +
    '<linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="gP z0"/><stop offset=".5" class="gV z1"/><stop offset="1" class="gP z2"/></linearGradient>' +
    '<linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="gT z0"/><stop offset=".6" class="gT z1"/><stop offset="1" class="gG z3"/></linearGradient>' +
    '<linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="gV z0"/><stop offset=".55" class="gT z1"/><stop offset="1" class="gT z2"/></linearGradient>' +
    '<pattern id="rays" width="11" height="40" patternUnits="userSpaceOnUse"><rect class="rl" x="0" y="0" width="2.4" height="40"/><rect class="rl" x="6" y="0" width="1.2" height="40"/></pattern>' +
    `<linearGradient id="snow" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'sA'], [1, 'sB']])}</linearGradient>`,
  ground:
    '<rect width="1600" height="1000" fill="url(#sk)"/>' +
    '<ellipse cx="800" cy="160" rx="900" ry="300" fill="url(#hg)"/>',
  art:
    stars +
    `<g class="sky">${ribbon(B, 1, 'gb')}${ribbon(D, 3, 'gd')}${ribbon(C, 2, 'gc')}${ribbon(A, 0, 'ga')}</g>` +
    `<g class="L">${shore(1)}</g><g class="R">${shore(-1)}</g>`,
}
