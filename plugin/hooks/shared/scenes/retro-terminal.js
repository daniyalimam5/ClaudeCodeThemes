// Retro Terminal: a CRT phosphor screen. Blocky glyph rows print line by
// line in the left margin, a log and two little monitor panels run on the
// right, a status bar sits in the top band, and a block cursor blinks softly
// under faint scanlines and a vignette.
import { seeded, r1, stops } from './kit.js'

const rand = seeded(77)
const int = (a, b) => a + Math.floor(rand() * (b - a + 1))
const pick = l => l[Math.floor(rand() * l.length)]

// Glyph tiles: 3x5 pixel blobs at 2px, merged into runs. Abstract, not letters.
function glyphTile(id, count, cls) {
  let out = ''
  for (let g = 0; g < count; g++) {
    for (let row = 0; row < 5; row++) {
      let col = 0
      while (col < 3) {
        if (rand() < 0.55 || (row === 4 && col === 1)) {
          let end = col
          while (end + 1 < 3 && rand() < 0.6) end++
          out += `<rect x="${g * 9 + col * 2}" y="${row * 2}" width="${(end - col + 1) * 2}" height="2"/>`
          col = end + 2
        } else col++
      }
    }
  }
  return `<pattern id="${id}" width="${count * 9}" height="18" patternUnits="userSpaceOnUse"><g class="${cls}">${out}</g></pattern>`
}

const TILES = ['ga', 'gb', 'gc']

// A row of glyph words starting at x, on the 18px line grid.
function words(x, y, maxX, n) {
  let out = ''
  for (let w = 0; w < n; w++) {
    const k = int(2, 7)
    const width = k * 9 - 3
    if (x + width > maxX) break
    out += `<rect class="${rand() < 0.22 ? 'wd' : 'wb'}" x="${x}" y="${y}" width="${width}" height="10" fill="url(#${pick(TILES)})"/>`
    x += width + 9
  }
  return out
}

// Left margin: lines printing one after another.
let typed = ''
let indent = 0
for (let i = 0; i < 24; i++) {
  const y = 72 + i * 18
  indent = Math.max(0, Math.min(3, indent + pick([-1, 0, 0, 1])))
  if (rand() < 0.12) continue
  const prompt = i % 7 === 0
  const x0 = 45 + indent * 18 + (prompt ? 18 : 0)
  typed += `<g class="pr y${i}">${prompt ? `<rect class="pm" x="45" y="${y}" width="9" height="10"/>` : ''}${words(x0, y, 396, int(1, 5))}</g>`
}
const promptLine = '<rect class="pm" x="45" y="522" width="9" height="10"/>' + words(63, 522, 200, 2) + '<rect class="cur" x="153" y="520" width="9" height="13"/>'

// Left lower: a dump of columns, static and dim.
let dump = ''
for (let i = 0; i < 14; i++) {
  const y = 594 + i * 18
  dump += `<rect class="wd" x="45" y="${y}" width="42" height="10" fill="url(#gb)"/>`
  for (let c = 0; c < 5; c++) if (rand() < 0.9) dump += `<rect class="${rand() < 0.3 ? 'wb' : 'wd'}" x="${108 + c * 54}" y="${y}" width="33" height="10" fill="url(#${pick(TILES)})"/>`
}

// Frames drawn as double rules.
const frame = (x, y, w, h) =>
  `<rect class="fr" x="${x}" y="${y}" width="${w}" height="${h}"/><rect class="fr f2" x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}"/>` +
  `<rect class="ttl" x="${Math.ceil((x + 16) / 9) * 9}" y="${y - 5}" width="${int(5, 9) * 9 - 3}" height="10" fill="url(#ga)"/>`

// Right top: a level meter of segmented bars.
let bars = ''
for (let i = 0; i < 14; i++) {
  const h = int(5, 30) * 6
  bars += `<rect class="bar e${i % 4}" x="${1228 + i * 23}" y="${282 - h}" width="16" height="${h}" fill="url(#seg)"/>`
}

// Right middle: a scrolling wave inside its frame.
function wave(amp, period, y0, phase) {
  const pts = []
  const w = ((x, k) => Math.sin(((x + phase) / period) * Math.PI * 2 * k))
  for (let x = 0; x <= 360 + period; x += 6) pts.push(`${x} ${r1(y0 + amp * (0.75 * w(x, 1) + 0.25 * w(x, 3)))}`)
  return pts.join(' ')
}
const waves =
  '<clipPath id="wc"><rect x="1210" y="336" width="340" height="196"/></clipPath>'

// Right lower: a log printing in.
let log = ''
for (let i = 0; i < 14; i++) {
  const y = 594 + i * 18
  if (rand() < 0.1) continue
  log += `<g class="pr y${(i + 5) % 24}"><rect class="wd" x="1224" y="${y}" width="33" height="10" fill="url(#gc)"/>${words(1269, y, 1548, int(1, 4))}</g>`
}

// Top band: a status bar with a slow progress fill.
let header = '<rect class="fr" x="440" y="24" width="720" height="34"/>'
header += words(459, 36, 600, 3)
header += '<rect class="trk" x="640" y="36" width="320" height="10"/><rect class="pb" x="640" y="36" width="320" height="10" fill="url(#seg2)"/>'
header += words(981, 36, 1100, 2)
header += '<rect class="pip" x="1118" y="36" width="10" height="10"/><rect class="pip p2" x="1134" y="36" width="10" height="10"/>'

export default {
  id: 'retro-terminal',
  name: 'Retro Terminal',
  alt: 'A glowing CRT terminal with blocky lines printing in, small monitor panels and a blinking cursor',
  colors: {
    dark: {
      bg1: '#0a120c', bg2: '#070c08', ph: '#5df08b', ph2: '#2f9f57', glow: '#1f8f48', scan: '#000000', vig: '#000000', fr: '#2c8a4c',
    },
    light: {
      bg1: '#f6f0e2', bg2: '#eee5d0', ph: '#9a5310', ph2: '#c08443', glow: '#e7ae5a', scan: '#cdbd9b', vig: '#a88b5c', fr: '#c39355',
    },
  },
  base: `
.v0{stop-opacity:0}.v1{stop-opacity:.55}.o1{stop-opacity:.2}.o0{stop-opacity:0}.n0{stop-opacity:0}.n1{stop-opacity:.5}
.scn{opacity:.32}.band{opacity:.07}
.wb{opacity:.9}.wd{opacity:.45}.pm{opacity:.95}.cur{opacity:.85}
.fr{fill:none;stroke-width:1.4;opacity:.7}.f2{opacity:.35}.ttl{opacity:.8}
.trk{opacity:.18}.bar{opacity:.75}.pip{opacity:.6}.p2{opacity:.3}
.wv{fill:none;stroke-width:2;stroke-linejoin:round}.wv2{stroke-width:1.2;opacity:.45}
.dots{opacity:.35}.term{opacity:.92}
@media (max-width: 1050px){.term{opacity:.7}}`,
  paint: c => `
.k1{stop-color:${c.bg1}}.k2{stop-color:${c.bg2}}
.v0,.v1{stop-color:${c.vig}}.o1,.o0{stop-color:${c.glow}}.n0,.n1{stop-color:${c.ph}}
.sl{fill:${c.scan}}
.px,.pm,.cur,.pb,.pip,.sg{fill:${c.ph}}.px2,.sg2{fill:${c.ph2}}.trk{fill:${c.ph2}}.dt{fill:${c.ph2}}
.fr{stroke:${c.fr}}.wv{stroke:${c.ph}}.wv2{stroke:${c.ph2}}`,
  motion: t => `
.pr{animation:pr ${t(44)} linear infinite backwards}
${Array.from({ length: 24 }, (_, i) => `.y${i}{animation-delay:${t(i * 1.2)}}`).join('')}
.cur{animation:blink ${t(2.6)} ease-in-out infinite}
.pb{transform-box:fill-box;transform-origin:0 50%;animation:fill ${t(36)} ease-in-out infinite}
.bar{transform-box:fill-box;transform-origin:50% 100%;animation:eq ${t(9)} ease-in-out infinite}
.e1{animation-duration:${t(11)};animation-delay:${t(-3)}}.e2{animation-duration:${t(7)};animation-delay:${t(-5)}}.e3{animation-duration:${t(13)};animation-delay:${t(-8)}}
.wv{animation:scroll ${t(8)} linear infinite}.wv2{animation-duration:${t(12)}}
.band{animation:roll ${t(18)} linear infinite}
.pip{animation:pip ${t(5)} ease-in-out infinite}.p2{animation-delay:${t(-2.5)}}
@keyframes pr{0%{opacity:0}.6%,90%{opacity:1}94%,100%{opacity:0}}
@keyframes blink{0%,40%{opacity:.85}55%,90%{opacity:.2}100%{opacity:.85}}
@keyframes fill{0%{transform:scaleX(.04)}80%,90%{transform:scaleX(1)}100%{transform:scaleX(.04)}}
@keyframes eq{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}
@keyframes scroll{to{transform:translateX(-120px)}}
@keyframes roll{from{transform:translateY(-160px)}to{transform:translateY(1160px)}}
@keyframes pip{0%,100%{opacity:.6}50%{opacity:.2}}`,
  defs:
    `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'k1'], [1, 'k2']])}</linearGradient>` +
    `<radialGradient id="vg" r=".75">${stops([[0.55, 'v0'], [1, 'v1']])}</radialGradient>` +
    `<radialGradient id="gw">${stops([[0, 'o1'], [1, 'o0']])}</radialGradient>` +
    `<linearGradient id="bd" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'n0'], [0.5, 'n1'], [1, 'n0']])}</linearGradient>` +
    '<pattern id="scl" width="4" height="4" patternUnits="userSpaceOnUse"><rect class="sl" width="4" height="1.6"/></pattern>' +
    '<pattern id="seg" width="16" height="6" patternUnits="userSpaceOnUse"><rect class="sg" width="16" height="4"/></pattern>' +
    '<pattern id="seg2" width="8" height="10" patternUnits="userSpaceOnUse"><rect class="sg" width="6" height="10"/></pattern>' +
    '<pattern id="dtp" width="20" height="20" patternUnits="userSpaceOnUse"><rect class="dt" x="9" y="9" width="2" height="2"/></pattern>' +
    glyphTile('ga', 6, 'px') + glyphTile('gb', 5, 'px') + glyphTile('gc', 7, 'px2') + waves,
  ground:
    '<rect width="1600" height="1000" fill="url(#bg)"/>' +
    '<ellipse cx="220" cy="330" rx="460" ry="420" fill="url(#gw)"/><ellipse cx="1390" cy="420" rx="440" ry="520" fill="url(#gw)"/>',
  art:
    '<g class="term">' +
    `<g>${header}</g>` +
    `<g class="L">${frame(28, 41, 384, 863)}${typed}${promptLine}<g class="dumpg">${dump}</g></g>` +
    `<g class="R">${frame(1200, 41, 360, 259)}${bars}${frame(1200, 329, 360, 213)}<rect class="dots" x="1210" y="336" width="340" height="196" fill="url(#dtp)"/>` +
    `<g clip-path="url(#wc)"><g transform="translate(1210 0)"><polyline class="wv wv2" points="${wave(34, 120, 434, 30)}"/><polyline class="wv" points="${wave(58, 120, 434, 0)}"/></g></g>` +
    `${frame(1200, 563, 360, 341)}${log}</g>` +
    '</g>' +
    '<rect class="band" x="0" y="0" width="1600" height="160" fill="url(#bd)"/>' +
    '<rect class="scn" width="1600" height="1000" fill="url(#scl)"/>' +
    '<rect width="1600" height="1000" fill="url(#vg)"/>',
}
