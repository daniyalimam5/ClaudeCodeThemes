// Blueprint: a technical drawing. Meshed gears turn slowly on both sides,
// a protractor and a compass rose sit in the top band, and outlines draw
// themselves in with a pencil line over a fine drafting grid.
import { r1, stops } from './kit.js'

const P = (r, a) => `${r1(r * Math.cos(a))} ${r1(r * Math.sin(a))}`
const rad = d => (d * Math.PI) / 180

// A gear drawn around (0,0): n teeth, tip and root radius, phase in degrees.
function gear(n, tip, root, phase, holes) {
  const step = (Math.PI * 2) / n
  const ph = rad(phase)
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = ph + i * step
    pts.push(P(root, a - step * 0.27), P(tip, a - step * 0.13), P(tip, a + step * 0.13), P(root, a + step * 0.27))
  }
  const hub = Math.round(root * 0.32)
  const bore = Math.round(root * 0.16)
  const mid = (root + hub) / 2
  const hr = Math.max(5, (root - hub) * 0.28)
  let out = `<circle class="bb" r="${tip + 2}"/><path class="ln fl" d="M${pts.join('L')}Z"/>`
  out += `<circle class="ln2" r="${r1(root - 7)}"/><circle class="ln" r="${hub}"/><circle class="ln" r="${bore}"/>`
  out += `<path class="ln" d="M${-3} ${-bore - 5}H3V${-bore + 1}H-3Z"/>`
  for (let k = 0; k < holes; k++) {
    const a = ph + (k * Math.PI * 2) / holes
    out += `<circle class="ln2" cx="${r1(mid * Math.cos(a))}" cy="${r1(mid * Math.sin(a))}" r="${r1(hr)}"/>`
  }

  return out
}

// Center lines, pitch circle and the rotating gear.
function gearAt(x, y, n, m, phase, holes, spin) {
  const pitch = (m * n) / 2
  const tip = pitch + m
  const root = pitch - m * 1.2
  const c = tip + 16
  return (
    `<g transform="translate(${x} ${y})"><line class="cn" x1="${-c}" y1="0" x2="${c}" y2="0"/><line class="cn" x1="0" y1="${-c}" x2="0" y2="${c}"/>` +
    `<circle class="cn" r="${pitch}"/><g class="${spin}">${gear(n, tip, root, phase, holes)}</g></g>`
  )
}

// A dimension line with arrowheads, extension lines and a value box.
function dim(x1, y1, x2, y2, off) {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  const ux = dx / len
  const uy = dy / len
  const nx = -uy * off
  const ny = ux * off
  const a1 = [x1 + nx, y1 + ny]
  const a2 = [x2 + nx, y2 + ny]
  const head = (p, s) => {
    const bx = p[0] + ux * 10 * s
    const by = p[1] + uy * 10 * s
    return `<path class="ah" d="M${r1(p[0])} ${r1(p[1])}L${r1(bx - uy * 3.5)} ${r1(by + ux * 3.5)}L${r1(bx + uy * 3.5)} ${r1(by - ux * 3.5)}Z"/>`
  }
  const mx = (a1[0] + a2[0]) / 2
  const my = (a1[1] + a2[1]) / 2
  const ext = (sx, sy) => `<line class="ln2" x1="${r1(sx + nx * 0.15)}" y1="${r1(sy + ny * 0.15)}" x2="${r1(sx + nx * 1.25)}" y2="${r1(sy + ny * 1.25)}"/>`
  return (
    ext(x1, y1) + ext(x2, y2) +
    `<line class="dm" x1="${r1(a1[0])}" y1="${r1(a1[1])}" x2="${r1(a2[0])}" y2="${r1(a2[1])}"/>` +
    head(a1, 1) + head(a2, -1) +
    `<rect class="tag" x="${r1(mx - 18)}" y="${r1(my - 6)}" width="36" height="12" rx="2"/><line class="ln2" x1="${r1(mx - 11)}" y1="${r1(my)}" x2="${r1(mx + 11)}" y2="${r1(my)}"/>`
  )
}

// Protractor arc in the top band.
function protractor(cx, cy, r) {
  let out = `<path class="ln" d="M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}Z"/><path class="ln2" d="M${cx - r + 22} ${cy}A${r - 22} ${r - 22} 0 0 1 ${cx + r - 22} ${cy}"/>`
  for (let d = 0; d <= 180; d += 5) {
    const a = rad(180 + d)
    const inner = d % 30 === 0 ? r - 16 : d % 10 === 0 ? r - 10 : r - 6
    out += `<line class="${d % 30 === 0 ? 'ln' : 'ln2'}" x1="${r1(cx + r * Math.cos(a))}" y1="${r1(cy + r * Math.sin(a))}" x2="${r1(cx + inner * Math.cos(a))}" y2="${r1(cy + inner * Math.sin(a))}"/>`
  }
  out += `<circle class="ln" cx="${cx}" cy="${cy}" r="4"/><line class="cn" x1="${cx}" y1="${cy}" x2="${r1(cx + (r + 30) * Math.cos(rad(-56)))}" y2="${r1(cy + (r + 30) * Math.sin(rad(-56)))}"/>`
  out += `<path class="dr d2 hl" pathLength="100" d="M${r1(cx + (r - 40) * Math.cos(rad(180)))} ${cy}A${r - 40} ${r - 40} 0 0 1 ${r1(cx + (r - 40) * Math.cos(rad(-56)))} ${r1(cy + (r - 40) * Math.sin(rad(-56)))}"/>`

  return out
}

// Compass rose.
function rose(cx, cy) {
  let out = `<g transform="translate(${cx} ${cy})"><circle class="ln2" r="70"/><circle class="ln" r="62"/><g class="rr"><circle class="cn" r="82"/>`
  for (let d = 0; d < 360; d += 10) {
    const a = rad(d)
    const i = d % 90 === 0 ? 70 : 74
    out += `<line class="ln2" x1="${P(i, a).split(' ')[0]}" y1="${P(i, a).split(' ')[1]}" x2="${r1(78 * Math.cos(a))}" y2="${r1(78 * Math.sin(a))}"/>`
  }
  out += '</g>'
  for (let k = 0; k < 8; k++) {
    const a = rad(k * 45 - 90)
    const long = k % 2 === 0 ? 58 : 34
    const s1 = a - rad(22.5)
    const s2 = a + rad(22.5)
    out += `<path class="ln${k % 2 ? '2' : ''} fl" d="M0 0L${P(11, s1)}L${P(long, a)}Z"/><path class="ln${k % 2 ? '2' : ''} sf" d="M0 0L${P(11, s2)}L${P(long, a)}Z"/>`
  }
  out += '<circle class="ln fl" r="5"/></g>'

  return out
}

// An isometric box with hidden edges dashed.
function iso(x, y, s) {
  const c = Math.cos(rad(30)) * s
  const h = s * 0.5
  const pts = {
    t: [x, y], r: [x + c, y + h], b: [x, y + s], l: [x - c, y + h],
    rd: [x + c, y + h + s], bd: [x, y + s + s], ld: [x - c, y + h + s], td: [x, y + s],
  }
  const L = (a, b, cls = 'ln') => `<line class="${cls}" x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`
  return (
    `<path class="ln fl" d="M${r1(pts.t[0])} ${r1(pts.t[1])}L${r1(pts.r[0])} ${r1(pts.r[1])}L${r1(pts.b[0])} ${r1(pts.b[1])}L${r1(pts.l[0])} ${r1(pts.l[1])}Z"/>` +
    L(pts.r, pts.rd) + L(pts.l, pts.ld) + L(pts.b, pts.bd) + L(pts.rd, pts.bd) + L(pts.ld, pts.bd) +
    `<line class="hid" x1="${r1(pts.t[0])}" y1="${r1(pts.t[1])}" x2="${r1(pts.t[0])}" y2="${r1(pts.t[1] + s)}"/>` +
    `<line class="hid" x1="${r1(pts.t[0])}" y1="${r1(pts.t[1] + s)}" x2="${r1(pts.rd[0])}" y2="${r1(pts.rd[1])}"/>` +
    `<line class="hid" x1="${r1(pts.t[0])}" y1="${r1(pts.t[1] + s)}" x2="${r1(pts.ld[0])}" y2="${r1(pts.ld[1])}"/>`
  )
}

// A stepped shaft in side view, its outline drawn in by the pencil.
const shaft = 'M60 700V676H110V660H230V672H330V690H372V710H330V728H230V740H110V724H60Z'
const shaftArt =
  `<rect class="hat" x="110" y="660" width="120" height="80" fill="url(#hatch)"/>` +
  `<path class="ln" d="${shaft}"/><path class="dr d1 hl" pathLength="100" d="${shaft}"/>` +
  '<line class="cn" x1="40" y1="700" x2="392" y2="700"/>' +
  '<line class="ln2" x1="110" y1="660" x2="110" y2="740"/><line class="ln2" x1="230" y1="660" x2="230" y2="740"/><line class="ln2" x1="330" y1="672" x2="330" y2="728"/>' +
  dim(60, 740, 372, 740, 34) + dim(110, 660, 230, 660, -26) + dim(372, 690, 372, 710, -28)

// A flange in top view, with bolt holes on a dashed circle.
function flange(cx, cy) {
  let out = `<g transform="translate(${cx} ${cy})"><circle class="ln fl" r="92"/><circle class="ln" r="40"/><circle class="ln2" r="30"/>`
  out += '<circle class="cn" r="66"/><line class="cn" x1="-112" y1="0" x2="112" y2="0"/><line class="cn" x1="0" y1="-112" x2="0" y2="112"/>'
  for (let k = 0; k < 6; k++) {
    const a = rad(k * 60 + 30)
    out += `<circle class="ln" cx="${r1(66 * Math.cos(a))}" cy="${r1(66 * Math.sin(a))}" r="9"/>`
  }
  out += '<path class="dr d3 hl" pathLength="100" d="M92 0A92 92 0 1 1 -92 0A92 92 0 1 1 92 0"/>'
  out += '<line class="dm" x1="28" y1="-28" x2="118" y2="-118"/><path class="ah" d="M28.3 -28.3L39.6 -34.6L34.6 -39.6Z"/><line class="dm" x1="118" y1="-118" x2="150" y2="-118"/>'
  out += '<rect class="tag" x="124" y="-132" width="36" height="12" rx="2"/></g>'

  return out
}

// The title block in the bottom-right corner, all bars, no words.
const titleBlock =
  '<rect class="ln tb" x="1262" y="842" width="300" height="118"/>' +
  '<line class="ln" x1="1262" y1="882" x2="1562" y2="882"/><line class="ln" x1="1262" y1="922" x2="1562" y2="922"/>' +
  '<line class="ln" x1="1382" y1="842" x2="1382" y2="960"/><line class="ln" x1="1472" y1="882" x2="1472" y2="960"/>' +
  '<rect class="bar" x="1276" y="856" width="80" height="6" rx="2"/><rect class="bar b2" x="1276" y="868" width="52" height="4" rx="2"/>' +
  '<rect class="bar" x="1396" y="858" width="140" height="8" rx="2"/>' +
  '<rect class="bar b2" x="1276" y="898" width="64" height="5" rx="2"/><rect class="bar b2" x="1276" y="938" width="88" height="5" rx="2"/>' +
  '<rect class="bar b2" x="1396" y="898" width="56" height="5" rx="2"/><rect class="bar b2" x="1396" y="938" width="44" height="5" rx="2"/>' +
  '<circle class="ln" cx="1517" cy="902" r="10"/><circle class="ln2" cx="1517" cy="902" r="4"/><path class="ln" d="M1500 946H1534M1506 940L1500 946L1506 952"/>'

// Sheet border ticks, as on a drawing sheet.
let ticks = ''
for (let x = 60; x < 1560; x += 40) ticks += `<line class="ln2" x1="${x}" y1="24" x2="${x}" y2="${x % 200 === 60 ? 36 : 30}"/>`
for (let y = 60; y < 960; y += 40) ticks += `<line class="ln2" x1="24" y1="${y}" x2="${y % 200 === 60 ? 36 : 30}" y2="${y}"/><line class="ln2" x1="1576" y1="${y}" x2="${y % 200 === 60 ? 1564 : 1570}" y2="${y}"/>`

// Gear pairs: module 7 on the left, 6 on the right, phases set so they mesh.
const left =
  iso(150, 64, 72) +
  gearAt(210, 340, 24, 7, 0, 6, 'cw') +
  gearAt(315.4, 420.9, 14, 7, 11.8, 4, 'ccw') +
  dim(119, 340, 301, 340, -110) +
  '<line class="dm" x1="210" y1="340" x2="140" y2="270"/><path class="ah" d="M140 270L144 281.3L151.3 274Z"/>' +
  '<line class="ln2" x1="34" y1="250" x2="34" y2="560"/><path class="ah" d="M34 250L30.5 260H37.5Z"/><path class="ah" d="M34 560L30.5 550H37.5Z"/><rect class="tag" x="28" y="387" width="12" height="36" rx="2"/>' +
  shaftArt +
  '<path class="ln2" d="M80 910A100 100 0 0 1 280 910"/><path class="cn" d="M100 910A80 80 0 0 1 260 910"/><line class="cn" x1="60" y1="910" x2="300" y2="910"/><line class="cn" x1="180" y1="796" x2="180" y2="924"/>'

const right =
  flange(1392, 190) +
  gearAt(1400, 560, 20, 6, 0, 5, 'cw2') +
  gearAt(1314.5, 516.4, 12, 6, 27, 0, 'ccw2') +
  dim(1334, 640, 1466, 640, 26) +
  titleBlock

const top =
  protractor(610, 228, 128) +
  rose(1052, 126) +
  dim(470, 70, 950, 70, 0) +
  '<line class="ln2" x1="470" y1="56" x2="470" y2="104"/><line class="ln2" x1="950" y1="56" x2="950" y2="104"/>' +
  '<path class="ln2" d="M1160 44L1176 60M1160 60L1176 44"/>'

export default {
  id: 'blueprint',
  name: 'Blueprint',
  alt: 'A technical drawing of meshed gears, a compass rose and dimension lines on a fine grid',
  colors: {
    dark: {
      bg1: '#0f2647', bg2: '#123058', bg3: '#0e2442', ln: '#e4eeff', ln2: '#9fc0ea', grid: '#2a568d', grid2: '#3d6ca6',
      fl: '#5f93d6', hl: '#ffd27a', glow: '#3f7fd0', bar: '#cfe0fa',
    },
    light: {
      bg1: '#f7f9fc', bg2: '#eef3fa', bg3: '#f3f6fb', ln: '#1f4f9a', ln2: '#5b84c2', grid: '#dbe6f4', grid2: '#bfd2ec',
      fl: '#a9c3e8', hl: '#c4552e', glow: '#9cbbe8', bar: '#3e66a8',
    },
  },
  base: `
.gl1{stop-opacity:.22}.gl0{stop-opacity:0}
.ln,.ln2,.cn,.dm,.hid,.hl,.bb{fill:none;stroke-linecap:round;stroke-linejoin:round}
.ln{stroke-width:1.6}.ln2{stroke-width:1}.cn{stroke-width:.9;stroke-dasharray:18 4 3 4;opacity:.8}
.dm{stroke-width:1}.hid{stroke-width:1.1;stroke-dasharray:5 4;opacity:.7}
.fl{fill-opacity:.12}.sf{fill-opacity:.32}.ln2.fl{fill-opacity:.06}
.hat{opacity:.45}.tag{fill:none;stroke-width:1;opacity:.8}.tb{stroke-width:2}
.bar{opacity:.65}.b2{opacity:.4}
.hl{stroke-width:2.2;stroke-dasharray:100 100;stroke-dashoffset:0;opacity:.9}
.gm{opacity:.55}.gM{opacity:.5}
.dw{opacity:.9}
@media (max-width: 1050px){.dw{opacity:.65}}`,
  paint: c => `
.b1{stop-color:${c.bg1}}.b2s{stop-color:${c.bg2}}.b3{stop-color:${c.bg3}}
.gl1,.gl0{stop-color:${c.glow}}
.gm{stroke:${c.grid}}.gM{stroke:${c.grid2}}
.ln,.tag{stroke:${c.ln}}.ln2,.cn,.dm,.hid{stroke:${c.ln2}}.ah{fill:${c.ln2}}
.fl,.sf{fill:${c.fl}}.hl{stroke:${c.hl}}.bar{fill:${c.bar}}.hs{stroke:${c.ln2}}`,
  motion: t => `
.cw,.ccw,.cw2,.ccw2,.rr{transform-box:fill-box;transform-origin:center}
.cw{animation:spin ${t(60)} linear infinite}
.ccw{animation:spin ${t(35)} linear infinite reverse}
.cw2{animation:spin ${t(50)} linear infinite}
.ccw2{animation:spin ${t(30)} linear infinite reverse}
.rr{animation:spin ${t(120)} linear infinite}
.dr{animation:draw ${t(22)} ease-in-out infinite}
.d2{animation-duration:${t(18)};animation-delay:${t(-6)}}
.d3{animation-duration:${t(26)};animation-delay:${t(-13)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes draw{0%{stroke-dashoffset:100;opacity:.9}45%,82%{stroke-dashoffset:0;opacity:.9}96%{stroke-dashoffset:0;opacity:0}100%{stroke-dashoffset:100;opacity:0}}`,
  defs:
    `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">${stops([[0, 'b1'], [0.5, 'b2s'], [1, 'b3']])}</linearGradient>` +
    `<radialGradient id="glo">${stops([[0, 'gl1'], [1, 'gl0']])}</radialGradient>` +
    '<pattern id="gr" width="20" height="20" patternUnits="userSpaceOnUse"><path class="gm" d="M20 0H0V20" fill="none" stroke-width=".6"/></pattern>' +
    '<pattern id="gR" width="100" height="100" patternUnits="userSpaceOnUse"><path class="gM" d="M100 0H0V100" fill="none" stroke-width="1"/></pattern>' +
    '<pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="hs" x1="0" y1="0" x2="0" y2="8" stroke-width="1"/></pattern>',
  ground:
    '<rect width="1600" height="1000" fill="url(#bg)"/>' +
    '<ellipse cx="220" cy="420" rx="520" ry="520" fill="url(#glo)"/><ellipse cx="1400" cy="420" rx="520" ry="560" fill="url(#glo)"/>' +
    '<rect width="1600" height="1000" fill="url(#gr)"/><rect width="1600" height="1000" fill="url(#gR)"/>',
  art:
    `<g class="dw"><rect class="ln2" x="24" y="24" width="1552" height="952" fill="none"/>${ticks}` +
    `<g>${top}</g>` +
    `<g class="L">${left}</g>` +
    `<g class="R">${right}</g></g>`,
}
