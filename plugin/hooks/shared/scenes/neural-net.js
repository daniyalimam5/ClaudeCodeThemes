// Neural Net: a layered network of nodes and weighted links. One net rises up
// the left side, one runs across the top band, one falls down the right side.
// Soft signal pulses travel along the links and the nodes breathe.
import { seeded, r1, stops } from './kit.js'

const rand = seeded(23)
const rr = (a, b) => a + rand() * (b - a)

// A layer laid out as a row (for the side nets, which flow up or down).
function row(n, y, x0, x1, j = 22) {
  const out = []
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1)
    out.push([r1(x + rr(-j, j)), r1(y + rr(-j, j))])
  }

  return out
}
// A layer laid out as a column (for the top net, which flows across).
function col(n, x, y0, y1, j = 12) {
  const out = []
  for (let i = 0; i < n; i++) {
    const y = n === 1 ? (y0 + y1) / 2 : y0 + ((y1 - y0) * i) / (n - 1)
    out.push([r1(x + rr(-j, j)), r1(y + rr(-j, j))])
  }

  return out
}

const leftLayers = [
  row(3, 930, 80, 320), row(4, 800, 50, 375), row(5, 660, 40, 390),
  row(4, 520, 60, 380), row(4, 385, 70, 370), row(3, 245, 110, 350),
]
// The right net falls downward: same idea, its own jitter.
const rightLayers = [
  row(3, 235, 1250, 1490), row(4, 370, 1225, 1530), row(5, 510, 1210, 1555),
  row(4, 650, 1225, 1540), row(4, 790, 1230, 1535), row(3, 925, 1280, 1520),
]
const topLayers = [
  col(2, 470, 70, 170), col(3, 590, 45, 205), col(4, 720, 35, 220),
  col(3, 870, 45, 205), col(4, 1010, 35, 220), col(3, 1135, 50, 200),
]

let pulses = 0
function links(layers, vertical, keep) {
  let edges = ''
  let glow = ''
  for (let l = 0; l < layers.length - 1; l++) {
    for (const a of layers[l]) {
      for (const b of layers[l + 1]) {
        if (rand() > keep) continue
        const w = rand()
        let d
        if (vertical) {
          const m = r1((a[1] + b[1]) / 2)
          d = `M${a[0]} ${a[1]}C${a[0]} ${m} ${b[0]} ${m} ${b[0]} ${b[1]}`
        } else {
          const m = r1((a[0] + b[0]) / 2)
          d = `M${a[0]} ${a[1]}C${m} ${a[1]} ${m} ${b[1]} ${b[0]} ${b[1]}`
        }
        const cls = w > 0.82 ? 'e3' : w > 0.5 ? 'e2' : 'e1'
        const hue = rand() < 0.5 ? 'ct' : 'ci'
        edges += `<path class="e ${cls} ${hue}" d="${d}"/>`
        if (w > 0.45 && rand() < 0.5) {
          pulses++
          const tone = ['pt', 'pi', 'pv'][pulses % 3]
          glow += `<path class="p ${tone} s${pulses % 4} d${pulses % 6}" pathLength="100" d="${d}"/>`
        }
      }
    }
  }

  return edges + glow
}

let nodeCount = 0
function nodes(layers) {
  let out = ''
  for (const layer of layers) {
    for (const [x, y] of layer) {
      nodeCount++
      const teal = nodeCount % 3 !== 0
      const r = r1(rr(5, 8))
      out +=
        `<circle class="h d${nodeCount % 6}" cx="${x}" cy="${y}" r="${r1(r * 3.6)}" fill="url(#${teal ? 'gt' : 'gi'})"/>` +
        `<circle class="nd ${teal ? 'rt' : 'ri'}" cx="${x}" cy="${y}" r="${r}"/>` +
        `<circle class="${teal ? 'ft' : 'fi'}" cx="${x}" cy="${y}" r="${r1(r * 0.45)}"/>`
    }
  }

  return out
}

// A small weight heatmap in the top-left corner.
let heat = ''
for (let yy = 0; yy < 4; yy++) {
  for (let xx = 0; xx < 9; xx++) {
    const v = rand()
    const k = v > 0.7 ? 'w3' : v > 0.4 ? 'w2' : 'w1'
    const fade = rand() < 0.2 ? ` hb d${(xx + yy) % 6}` : ''
    heat += `<rect class="${k}${fade}" x="${56 + xx * 26}" y="${48 + yy * 26}" width="20" height="20" rx="4"/>`
  }
}

// A loss curve settling down in the top-right corner.
const loss = []
for (let i = 0; i <= 24; i++) {
  const x = 1290 + i * 10
  const y = 70 + 92 * (1 - Math.exp(-i / 5)) + rr(-5, 5) * Math.exp(-i / 14)
  loss.push(`${r1(x)} ${r1(y)}`)
}
const lossLine = `M${loss.join('L')}`

// A few motes drifting in the side columns.
const motes = ['', '']
for (let i = 0; i < 16; i++) {
  const x = i % 2 ? r1(rr(1200, 1560)) : r1(rr(40, 400))
  motes[i % 2] += `<circle class="mo d${i % 6} s${i % 4}" cx="${x}" cy="${r1(rr(280, 960))}" r="${r1(rr(1.2, 2.4))}"/>`
}

const left = links(leftLayers, true, 0.72) + nodes(leftLayers)
const top = links(topLayers, false, 0.62) + nodes(topLayers)
const right = links(rightLayers, true, 0.72) + nodes(rightLayers)

export default {
  id: 'neural-net',
  name: 'Neural Net',
  alt: 'Layers of glowing network nodes joined by weighted links, with soft signals travelling between them',
  colors: {
    dark: {
      b1: '#0c0e1f', b2: '#0d1122', b3: '#0a1620', glowI: '#5a5ff0', glowT: '#1fb5a8', dot: '#6d74a8',
      edge: '#3a4486', edgeT: '#2c7f86', teal: '#4fe0d0', indigo: '#8b93ff', violet: '#c49bff',
      core: '#10132a', haloT: '#36d1c4', haloI: '#7480ff', cell: '#5a63c8', cell2: '#2fb3a8', axis: '#3c4470',
    },
    light: {
      b1: '#e9edf3', b2: '#edf0f5', b3: '#e7eef1', glowI: '#7c86e6', glowT: '#4fb3aa', dot: '#8792ab',
      edge: '#8d9bc0', edgeT: '#7aa9ad', teal: '#11807a', indigo: '#2f4ba8', violet: '#6a48b8',
      core: '#f7f9fc', haloT: '#2aa69c', haloI: '#5a6fd8', cell: '#4a5fb8', cell2: '#2b958d', axis: '#9aa6c0',
    },
  },
  base: `
.a1{stop-opacity:.2}.a2{stop-opacity:0}.c1{stop-opacity:.75}.c2{stop-opacity:0}
.dot{opacity:.2}
.e{fill:none;stroke-linecap:round}.e1{stroke-width:.8;opacity:.35}.e2{stroke-width:1.3;opacity:.55}.e3{stroke-width:2.1;opacity:.75}
.p{fill:none;stroke-width:2.8;stroke-linecap:round;stroke-dasharray:6 94;stroke-dashoffset:-47;opacity:.9}
.h{opacity:.7}.nd{stroke-width:1.8}
.w1{opacity:.14}.w2{opacity:.32}.w3{opacity:.55}
.ax{fill:none;stroke-width:1.2;opacity:.6}.ls{fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;opacity:.8}
.mo{opacity:.4}
@media (max-width: 1100px){.top{opacity:.6}}`,
  paint: c => `
.b1{stop-color:${c.b1}}.b2{stop-color:${c.b2}}.b3{stop-color:${c.b3}}
.gI{stop-color:${c.glowI}}.gT{stop-color:${c.glowT}}
.hT{stop-color:${c.haloT}}.hI{stop-color:${c.haloI}}
.dot{fill:${c.dot}}
.ci{stroke:${c.edge}}.ct{stroke:${c.edgeT}}
.pt{stroke:${c.teal}}.pi{stroke:${c.indigo}}.pv{stroke:${c.violet}}
.nd{fill:${c.core}}.rt{stroke:${c.teal}}.ri{stroke:${c.indigo}}.ft{fill:${c.teal}}.fi{fill:${c.indigo}}
.w1,.w2{fill:${c.cell}}.w3{fill:${c.cell2}}
.ax{stroke:${c.axis}}.ls{stroke:${c.teal}}.lp{fill:${c.violet}}
.mo{fill:${c.teal}}`,
  motion: t => `
.p{animation:go ${t(9)} ease-in-out infinite}
.h{transform-box:fill-box;transform-origin:center;animation:br ${t(10)} ease-in-out infinite}
.hb{animation:hb ${t(14)} ease-in-out infinite}
.lp{transform-box:fill-box;transform-origin:center;animation:lp ${t(6)} ease-in-out infinite}
.mo{animation:mo ${t(24)} linear infinite}
.s1{animation-duration:${t(11)}}.s2{animation-duration:${t(13)}}.s3{animation-duration:${t(8)}}
.d1{animation-delay:${t(-2)}}.d2{animation-delay:${t(-4.5)}}.d3{animation-delay:${t(-6)}}.d4{animation-delay:${t(-8)}}.d5{animation-delay:${t(-10.5)}}
@keyframes go{0%{stroke-dashoffset:6;opacity:0}8%,52%{opacity:.95}62%,100%{stroke-dashoffset:-94;opacity:0}}
@keyframes br{0%,100%{transform:scale(.85);opacity:.55}50%{transform:scale(1.12);opacity:.9}}
@keyframes hb{0%,100%{opacity:.14}50%{opacity:.5}}
@keyframes lp{0%,100%{transform:scale(1)}50%{transform:scale(1.6)}}
@keyframes mo{0%{transform:translateY(40px);opacity:0}25%,75%{opacity:.5}100%{transform:translateY(-160px);opacity:0}}`,
  defs:
    `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">${stops([[0, 'b1'], [0.5, 'b2'], [1, 'b3']])}</linearGradient>` +
    `<radialGradient id="ga"><stop offset="0" class="gI a1"/><stop offset="1" class="gI a2"/></radialGradient>` +
    `<radialGradient id="gb"><stop offset="0" class="gT a1"/><stop offset="1" class="gT a2"/></radialGradient>` +
    `<radialGradient id="gt"><stop offset="0" class="hT c1"/><stop offset="1" class="hT c2"/></radialGradient>` +
    `<radialGradient id="gi"><stop offset="0" class="hI c1"/><stop offset="1" class="hI c2"/></radialGradient>` +
    '<pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><circle class="dot" cx="16" cy="16" r="1"/></pattern>',
  ground:
    '<rect width="1600" height="1000" fill="url(#bg)"/>' +
    '<ellipse cx="180" cy="420" rx="620" ry="560" fill="url(#ga)"/><ellipse cx="1420" cy="640" rx="620" ry="560" fill="url(#gb)"/>' +
    '<ellipse cx="800" cy="90" rx="560" ry="220" fill="url(#ga)"/>' +
    '<rect width="1600" height="1000" fill="url(#grid)"/>',
  art:
    `<g class="L">${heat}${left}${motes[0]}</g>` +
    `<g class="top">${top}</g>` +
    `<g class="R"><path class="ax" d="M1280 60V176H1540"/><path class="ls" d="${lossLine}"/>` +
    `<circle class="lp" cx="1530" cy="161" r="4"/>${motes[1]}${right}</g>`,
}
