// Agent Canvas: an AI agent workflow running beside lines of code.
// Code types itself in on the left; tasks flow through nodes on the right.
import { seeded, stops } from './kit.js'

const rand = seeded(5)
const int = (a, b) => a + Math.floor(rand() * (b - a + 1))
const pick = list => list[Math.floor(rand() * list.length)]

// Code rows on the left, typed in one after another.
let code = ''
let indent = 0
for (let i = 0; i < 27; i++) {
  indent = Math.max(0, Math.min(4, indent + pick([-1, 0, 0, 1, 1])))
  let x = 58 + indent * 24
  const y = 50 + i * 30
  if (rand() < 0.13) continue
  code += `<g class="row" style="animation-delay:${(i * 0.35).toFixed(2)}s"><rect class="ln" x="22" y="${y}" width="12" height="6" rx="3"/>`
  const words = int(1, 4)
  for (let w = 0; w < words; w++) {
    const width = int(22, 80)
    if (x + width > 360) break
    code += `<rect class="k${int(0, 3)}" x="${x}" y="${y}" width="${width}" height="6" rx="3"/>`
    x += width + 10
  }
  code += '</g>'
}

// 24-unit line icons.
const ICON = {
  bolt: 'M13 3L5 14H11L10 21L19 10H13Z',
  chat: 'M4 5H20V16H11L6 20V16H4Z',
  branch: 'M4 12H9M9 12L15 6H20M9 12L15 18H20',
  code: 'M9 6L3 12L9 18M15 6L21 12L15 18',
  doc: 'M6 3H14L19 8V21H6ZM9 12H16M9 16H16',
  check: 'M4 13L9 18L20 6',
  db: 'M4 6C4 3 20 3 20 6V18C20 21 4 21 4 18ZM4 6C4 9 20 9 20 6M4 12C4 15 20 15 20 12',
  send: 'M3 11L21 3L14 21L11 13Z',
  chip: 'M7 7H17V17H7ZM10 3V7M14 3V7M10 17V21M14 17V21M3 10H7M3 14H7M17 10H21M17 14H21',
  tool: 'M4 7H20M4 17H20M9 4V10M15 14V20',
  clock: 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3M12 7V12L16 14',
  bot: 'M5 8H19V19H5ZM12 8V4M2 12V15M22 12V15',
}

const node = (x, y, icon, c, delay = 0, ripple = false) =>
  (ripple ? `<circle class="rip" cx="${x}" cy="${y}" r="34"/>` : '') +
  `<rect class="card" x="${x - 30}" y="${y - 30}" width="60" height="60" rx="14"/>` +
  `<path class="i ${c}" transform="translate(${x - 14} ${y - 14}) scale(1.17)" d="${ICON[icon]}"/>` +
  `<circle class="port" cx="${x - 30}" cy="${y}" r="3.5"/><circle class="port" cx="${x + 30}" cy="${y}" r="3.5"/>` +
  `<rect class="gl ${c}" style="animation-delay:${delay}s" x="${x - 30}" y="${y - 30}" width="60" height="60" rx="14"/>`

const sub = (x, y, icon, c) =>
  `<circle class="ring ${c}" cx="${x}" cy="${y}" r="33"/><circle class="card" cx="${x}" cy="${y}" r="27"/>` +
  `<path class="i ${c}" transform="translate(${x - 12} ${y - 12})" d="${ICON[icon]}"/>`

let links = 0
const link = (x1, y1, x2, y2) => {
  const m = Math.floor((x1 + x2) / 2)
  const d = `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`
  links++

  return `<path class="e" d="${d}"/><path class="p p${links % 5}" pathLength="100" d="${d}"/><path class="p q p${(links + 1) % 5}" pathLength="100" d="${d}"/>`
}
const tie = (x, y, x2, y2) => `<path class="e s" d="M${x} ${y}C${x} ${Math.floor((y + y2) / 2)} ${x2} ${Math.floor((y + y2) / 2)} ${x2} ${y2}"/>`

let flow = ''
flow += link(90, 130, 150, 130) + link(370, 130, 430, 130) + tie(200, 170, 170, 253) + tie(260, 170, 260, 253) + tie(320, 170, 350, 253)
flow += node(60, 130, 'bolt', 'o', 0, true) + node(460, 130, 'check', 'g', 3)
flow += '<rect class="halo" x="142" y="82" width="236" height="96" rx="22"/><rect class="card ag" x="150" y="90" width="220" height="80" rx="16"/>'
flow += `<path class="i v" transform="translate(172 110) scale(1.67)" d="${ICON.bot}"/><g transform="translate(172 110) scale(1.67)"><path class="i v eye" d="M9 12V14M15 12V14"/></g>`
flow += '<rect class="bar th" x="230" y="117" width="96" height="8" rx="4"/><rect class="bar b2x th t2" x="230" y="137" width="62" height="6" rx="3"/>'
flow += '<circle class="port" cx="150" cy="130" r="3.5"/><circle class="port" cx="370" cy="130" r="3.5"/>'
flow += sub(170, 280, 'chip', 'v') + sub(260, 280, 'db', 'o') + sub(350, 280, 'tool', 'g')
flow += link(90, 490, 170, 490) + link(230, 490, 300, 420) + link(230, 490, 300, 560) + link(360, 420, 430, 490) + link(360, 560, 430, 490)
flow += node(60, 490, 'chat', 'v', 1, true) + node(200, 490, 'branch', 'o', 2) + node(330, 420, 'code', 'g', 3) + node(330, 560, 'doc', 'v', 3.6) + node(460, 490, 'send', 'o', 4.6)
flow += link(150, 750, 220, 750) + link(280, 750, 350, 710)
flow += node(120, 750, 'clock', 'o', 2, true) + node(250, 750, 'db', 'v', 3) + node(380, 710, 'check', 'g', 4)

// Motes drifting up, kept to the lower sides and corners.
let motes = ''
for (let i = 0; i < 18; i++) {
  const x = rand() < 0.5 ? int(60, 420) : int(1180, 1540)
  motes += `<circle class="pt k${[0, 1, 3][i % 3]}" style="animation-duration:${int(16, 30)}s;animation-delay:-${int(0, 30)}s" cx="${x}" cy="${int(250, 980)}" r="${pick([1.6, 2, 2.6])}"/>`
}

export default {
  id: 'agent-canvas',
  name: 'Agent Canvas',
  alt: 'An AI agent workflow running beside lines of code',
  colors: {
    dark: {
      b1: '#0f0f1a', b2: '#12111e', b3: '#171322', glowA: '#f0704a', glowV: '#7d6bf0', dot: '#8d88b5',
      card: '#1c1a2b', cardLine: '#4a4569', agent: '#8f7dff', o: '#ff8a63', v: '#a798ff', g: '#5fd6b4',
      port: '#8a84b3', bar: '#cfc9ee', bar2: '#6d6791', edge: '#5b5580', ln: '#3b3856', k2: '#77728f',
    },
    light: {
      b1: '#f3f0f6', b2: '#f5f2f7', b3: '#f8f1ef', glowA: '#f0704a', glowV: '#7d6bf0', dot: '#77709a',
      card: '#fffdff', cardLine: '#cdc6de', agent: '#7b68e0', o: '#d9562d', v: '#6a57d6', g: '#1d8f70',
      port: '#a39cc0', bar: '#57507a', bar2: '#b5aecb', edge: '#c0b9d6', ln: '#c4bdd6', k2: '#9d96b3',
    },
  },
  base: `
.a1{stop-opacity:.17}.a2{stop-opacity:0}.v1{stop-opacity:.2}.v2{stop-opacity:0}
.dot{opacity:.26}.flow{opacity:.8}.code{opacity:.42}
.card{stroke-width:1.5}.halo{opacity:.16}
.i{fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.e{fill:none;stroke-width:2}.s{stroke-dasharray:5 6}
.p{fill:none;stroke-width:3;stroke-linecap:round;stroke-dasharray:14 186;stroke-dashoffset:-45}
.q{stroke-width:2;opacity:.7}.cur{opacity:.5}
.gl{fill:none;stroke-width:2.5;opacity:0}.rip{fill:none;stroke-width:1.5;opacity:0}
.ring{fill:none;stroke-width:1.5;stroke-dasharray:18 34;opacity:.7}
.pt{opacity:.3}
@media (max-width: 1500px){.flow{opacity:.62}.code{opacity:.3}}
@media (max-width: 1050px){.flow{opacity:.38}.code{opacity:.16}}`,
  paint: c => `
.b1{stop-color:${c.b1}}.b2{stop-color:${c.b2}}.b3{stop-color:${c.b3}}
.a1,.a2{stop-color:${c.glowA}}.v1,.v2{stop-color:${c.glowV}}
.dot{fill:${c.dot}}
.card{fill:${c.card};stroke:${c.cardLine}}.ag{stroke:${c.agent}}.halo{fill:${c.agent}}
.o{stroke:${c.o}}.v{stroke:${c.v}}.g{stroke:${c.g}}
.port{fill:${c.port}}.bar{fill:${c.bar}}.b2x{fill:${c.bar2}}.e{stroke:${c.edge}}
.p{stroke:${c.o}}.p1{stroke:${c.v}}.p3{stroke:${c.g}}.rip{stroke:${c.o}}
.ln{fill:${c.ln}}.k0{fill:${c.o}}.k1{fill:${c.v}}.k2{fill:${c.k2}}.k3{fill:${c.g}}.cur{fill:${c.o}}`,
  motion: t => `
.halo{animation:br ${t(7)} ease-in-out infinite}
.s{animation:tie ${t(3)} linear infinite}
.p{animation:go ${t(5)} linear infinite}
.p1{animation-duration:${t(6)};animation-delay:${t(-4)}}.p2{animation-duration:${t(5.5)};animation-delay:${t(-3)}}.p3{animation-duration:${t(7)};animation-delay:${t(-2)}}.p4{animation-duration:${t(6.5)};animation-delay:${t(-5)}}
.q{animation-delay:${t(-0.6)}}
.cur{animation:cu ${t(4)} ease-in-out infinite}
.row{transform-box:fill-box;transform-origin:0 0;animation:type ${t(32)} linear infinite backwards}
.mv{animation:mv ${t(32)} linear infinite}
.gl{animation:gl ${t(8)} ease-in-out infinite}
.rip{transform-box:fill-box;transform-origin:center;animation:rip ${t(5)} ease-out infinite}
.ring{transform-box:fill-box;transform-origin:center;animation:spin ${t(16)} linear infinite}
.eye{transform-box:fill-box;transform-origin:center;animation:eye ${t(6)} ease-in-out infinite}
.th{transform-box:fill-box;transform-origin:0 0;animation:th ${t(6)} ease-in-out infinite}.t2{animation-delay:${t(-2.5)}}
.pt{animation:pt ${t(22)} linear infinite}
@keyframes type{0%{transform:scaleX(0);opacity:1}2.5%,86%{transform:scaleX(1);opacity:1}92%,99.9%{transform:scaleX(1);opacity:0}100%{transform:scaleX(0);opacity:0}}
@keyframes mv{0%{transform:translateY(-812px)}30%,96%{transform:translateY(0)}100%{transform:translateY(-812px)}}
@keyframes gl{0%,30%,100%{opacity:0}12%{opacity:.95}}
@keyframes rip{0%{transform:scale(1);opacity:.6}70%,100%{transform:scale(1.7);opacity:0}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes eye{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
@keyframes th{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.55)}}
@keyframes tie{to{stroke-dashoffset:-22}}
@keyframes pt{0%{transform:translateY(60px);opacity:0}20%,75%{opacity:.45}100%{transform:translateY(-220px);opacity:0}}
@keyframes go{from{stroke-dashoffset:14}to{stroke-dashoffset:-186}}
@keyframes br{0%,100%{opacity:.1}50%{opacity:.26}}
@keyframes cu{0%,100%{opacity:.2}50%{opacity:.7}}`,
  defs:
    `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">${stops([[0, 'b1'], [0.5, 'b2'], [1, 'b3']])}</linearGradient>` +
    `<radialGradient id="ga">${stops([[0, 'a1'], [1, 'a2']])}</radialGradient>` +
    `<radialGradient id="gv">${stops([[0, 'v1'], [1, 'v2']])}</radialGradient>` +
    '<pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><circle class="dot" cx="14" cy="14" r="1.1"/></pattern>',
  ground:
    '<rect width="1600" height="1000" fill="url(#bg)"/>' +
    '<ellipse cx="1400" cy="220" rx="670" ry="580" fill="url(#ga)"/><ellipse cx="130" cy="850" rx="640" ry="580" fill="url(#gv)"/>' +
    '<rect width="1600" height="1000" fill="url(#grid)"/>',
  art:
    motes +
    `<g class="L"><g transform="translate(0 50)"><g class="code">${code}</g><g class="mv"><rect class="cur" x="40" y="858" width="10" height="18"/></g></g></g>` +
    `<g class="R"><g transform="translate(1080 50)"><g class="flow">${flow}</g></g></g>`,
}
