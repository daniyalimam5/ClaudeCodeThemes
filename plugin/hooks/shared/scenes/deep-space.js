// Deep Space: stars in several depths, a nebula in the top left corner, a
// ringed planet on the right, a far spiral galaxy and a slow comet.
// By day it turns into a cream star chart with navy dots and orbit lines.
import { seeded, r1, smoothPath, stops } from './kit.js'

const rand = seeded(4242)
const rr = (a, b) => a + rand() * (b - a)
const ri = (a, b) => Math.floor(rr(a, b + 1))
const dot = (x, y) => `M${r1(x)} ${r1(y)}h0`
const quiet = (x, y) => x > 400 && x < 1200 && y > 210

// Stars: far dust, a middle layer, and a few bright sparkles. Stars that land
// where the chat sits go into one dim path.
const far = ['', '', '', '']
const mid = ['', '', '']
let hush = ''
for (let i = 0; i < 300; i++) {
  let x = rr(0, 1600)
  let y = rr(0, 1000)
  if (i < 60) {
    x = rr(0, 620) * rr(0.4, 1)
    y = rr(0, 420) * rr(0.4, 1)
  }
  if (quiet(x, y)) {
    if (rand() < 0.55) hush += dot(x, y)
  } else far[i % 4] += dot(x, y)
}
for (let i = 0; i < 80; i++) {
  const x = rr(0, 1600)
  const y = rr(0, 1000)
  if (quiet(x, y)) continue
  mid[i % 3] += dot(x, y)
}

const sparkle = (x, y, r, i) =>
  `<g transform="translate(${r1(x)} ${r1(y)})"><g class="sp z${i % 4}"><circle class="sh" r="${r1(r * 2.6)}" fill="url(#sh)"/>` +
  `<path class="sk" d="M0 ${-r}L${r1(r * 0.18)} ${r1(-r * 0.18)}L${r} 0L${r1(r * 0.18)} ${r1(r * 0.18)}L0 ${r}L${r1(-r * 0.18)} ${r1(r * 0.18)}L${-r} 0L${r1(-r * 0.18)} ${r1(-r * 0.18)}Z"/></g></g>`
let bright = ''
const BR = [[120, 470, 9], [355, 610, 7], [60, 905, 6], [690, 70, 7], [1120, 180, 6], [1230, 90, 9], [1530, 330, 7], [1260, 905, 6], [1545, 820, 8], [395, 330, 5], [890, 150, 5], [1470, 560, 5]]
BR.forEach(([x, y, r], i) => {
  bright += sparkle(x, y, r, i)
})

// Faint constellations, one per side.
const constellation = pts => {
  let lines = ''
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i][2] === undefined ? [pts[i - 1], pts[i]] : [pts[pts[i][2]], pts[i]]
    lines += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`
  }
  return `<path class="cn" d="${lines}"/>` + pts.map(([x, y]) => `<circle class="cd" cx="${x}" cy="${y}" r="2.6"/>`).join('')
}
const consts =
  `<g class="L">${constellation([[60, 560], [130, 520], [210, 545], [255, 480], [330, 455], [210, 545, 2], [240, 640], [170, 700], [240, 640, 6], [320, 690]])}</g>` +
  `<g class="R">${constellation([[1250, 250], [1310, 210], [1395, 225], [1440, 170], [1520, 150], [1395, 225, 2], [1450, 280], [1540, 260]])}</g>`

// A star-chart graticule: arcs and meridians around a far center below.
let grid = ''
for (let r = 1150; r <= 2050; r += 150) grid += `M${800 - r} 2000A${r} ${r} 0 0 1 ${800 + r} 2000`
for (let a = -60; a <= 60; a += 12) {
  const rad = ((a - 90) * Math.PI) / 180
  grid += `M${r1(800 + Math.cos(rad) * 1150)} ${r1(2000 + Math.sin(rad) * 1150)}L${r1(800 + Math.cos(rad) * 2300)} ${r1(2000 + Math.sin(rad) * 2300)}`
}

// The spiral galaxy, tilted, turning very slowly.
let arms = ''
let armGlow = ''
for (let k = 0; k < 2; k++) {
  const pts = []
  for (let th = 0.4; th < 11.5; th += 0.16) {
    const r = 12 * Math.exp(0.23 * th)
    const a = th + k * Math.PI
    const j = r * 0.12
    arms += dot(Math.cos(a) * r + rr(-j, j), Math.sin(a) * r + rr(-j, j))
    if (rand() < 0.5) arms += dot(Math.cos(a) * r + rr(-j * 2, j * 2), Math.sin(a) * r + rr(-j * 2, j * 2))
    if (th < 10) pts.push([Math.cos(a) * r, Math.sin(a) * r])
  }
  armGlow += `<path class="ag" d="${smoothPath(pts.filter((_, i) => i % 3 === 0))}"/>`
}
const galaxy =
  `<g class="L"><g transform="translate(225 790) rotate(-24) scale(1 .42)"><g class="gx">` +
  `<circle r="200" fill="url(#gh)"/>${armGlow}<path class="ad" d="${arms}"/><circle r="46" fill="url(#gc)"/>` +
  '</g></g></g>'

// The ringed planet, its orbit lines and a small moon.
const P = [1365, 610]
const PR = 104
const ring = (sweep, cls) =>
  `<g class="${cls}"><path class="ri r1" d="M-240 0A240 50 0 0 ${sweep} 240 0"/><path class="ri r2" d="M-214 0A214 44 0 0 ${sweep} 214 0"/>` +
  `<path class="ri r3" d="M-184 0A184 38 0 0 ${sweep} 184 0"/></g>`
let bands = ''
const bandY = [-96, -70, -52, -30, -8, 14, 34, 58, 80]
bandY.forEach((y, i) => {
  const h = 10 + (i % 3) * 6
  bands += `<path class="bn b${i % 3}" d="${smoothPath([[-160, y], [-80, y - 4], [0, y + 3], [80, y - 3], [160, y + 2], [160, y + h], [80, y + h + 3], [0, y + h - 2], [-80, y + h + 2], [-160, y + h]], true)}"/>`
})
const mA = 0.6
const moon = [Math.cos(mA) * 340, Math.sin(mA) * 96]
const planet =
  `<g class="R"><g transform="translate(${P[0]} ${P[1]}) rotate(-16)">` +
  '<ellipse class="ob o1" rx="340" ry="96"/><ellipse class="ob o2" rx="450" ry="128"/>' +
  ring(1, 'rb') +
  `<circle class="pb" r="${PR}"/><g clip-path="url(#pc)"><g class="bd">${bands}</g></g>` +
  `<circle r="${PR}" fill="url(#ps)"/><circle class="po" r="${PR}"/>` +
  ring(0, 'rf') +
  `<g transform="translate(${r1(moon[0])} ${r1(moon[1])})"><circle class="mn" r="13"/><circle r="13" fill="url(#ps)"/><circle class="po" r="13"/></g>` +
  '</g>' +
  '<circle class="pb2" cx="1505" cy="118" r="22"/><circle cx="1505" cy="118" r="22" fill="url(#ps)"/><circle class="po" cx="1505" cy="118" r="22"/>' +
  '<ellipse class="ob o1" cx="1505" cy="118" rx="44" ry="12" transform="rotate(12 1505 118)"/>' +
  '</g>'

// The nebula: overlapping soft clouds in the top left corner, with a dark lane.
const neb =
  '<g class="L">' +
  '<ellipse class="nb n0" cx="230" cy="150" rx="400" ry="270" fill="url(#n0)"/>' +
  '<ellipse class="nb n1" cx="470" cy="80" rx="330" ry="190" fill="url(#n1)"/>' +
  '<ellipse class="nb n2" cx="110" cy="330" rx="280" ry="230" fill="url(#n2)"/>' +
  '<ellipse class="nb n3" cx="330" cy="235" rx="210" ry="140" fill="url(#n3)"/>' +
  '<ellipse class="ln" cx="300" cy="175" rx="260" ry="34" transform="rotate(-22 300 175)" fill="url(#nl)"/>' +
  '</g>'

// A comet crossing the top band, and a satellite on the right.
const comet =
  '<g class="cm"><g transform="translate(985 118) rotate(12.5)">' +
  '<path d="M0 -3.5L-330 -1L-330 1L0 3.5Z" fill="url(#ct)"/><path d="M0 -7L-210 -14L-200 -9L0 7Z" class="cw" fill="url(#ct)"/>' +
  '<circle r="16" fill="url(#sh)"/><circle class="ch" r="3.4"/></g></g>'
const sat = '<g class="R"><g class="st"><circle class="sa" cx="1250" cy="292" r="1.8"/></g></g>'

export default {
  id: 'deep-space',
  name: 'Deep Space',
  alt: 'A starfield with a soft nebula, a ringed planet, a far spiral galaxy and a slow comet',
  colors: {
    dark: {
      bg0: '#0d0b17', bg1: '#110d1f', bg2: '#0b0a14',
      far: '#8d87bd', mid: '#c4bdf0', star: '#f3f0ff', halo: '#b9a8ff', line: '#6c64a8', grid: '#2a2546',
      nA: '#c04fd0', nB: '#6a4cff', nC: '#2fb7c9', nD: '#ff6f91', lane: '#0d0b17',
      core: '#fff2dc', gHalo: '#9d86ff', arm: '#b7a6ff', armDot: '#d9d0ff',
      pBase: '#c99a6e', b0: '#e8bf8e', b1: '#9b6a48', b2: '#f2d8b0', shade: '#0d0b17', rim: '#f2d8b0',
      ringA: '#d9c4a2', ringB: '#a88b6c', ringC: '#efe0c4', orbit: '#4b4380', moon: '#b9b3d6', p2: '#6fb7c9',
      comet: '#e9f6ff', tail: '#9fd8ff', sat: '#f3f0ff',
    },
    light: {
      bg0: '#f6f1e5', bg1: '#f2ecde', bg2: '#f4eee1',
      far: '#56608c', mid: '#2e3a6b', star: '#1c2754', halo: '#7c8ad0', line: '#55608f', grid: '#bdb6a0',
      nA: '#d16f9e', nB: '#6f7fd8', nC: '#4fb0bb', nD: '#e58c72', lane: '#f6f1e5',
      core: '#2e3a6b', gHalo: '#6f7fd8', arm: '#6f7fd8', armDot: '#2e3a6b',
      pBase: '#efe3c8', b0: '#d9c39a', b1: '#9aa3c7', b2: '#f7efdc', shade: '#c7bea6', rim: '#1c2754',
      ringA: '#2e3a6b', ringB: '#8a93ba', ringC: '#56608c', orbit: '#7d86ad', moon: '#ece4d0', p2: '#bfd8de',
      comet: '#1c2754', tail: '#4a5a9a', sat: '#1c2754',
    },
  },
  base: `
.fs{fill:none;stroke-linecap:round;stroke-width:1.4;opacity:.55}.ms{fill:none;stroke-linecap:round;stroke-width:2.4;opacity:.75}
.hs{fill:none;stroke-linecap:round;stroke-width:1.2;opacity:.3}
.sk{opacity:.95}
.cn{fill:none;stroke-width:1;stroke-dasharray:3 5;opacity:.45}.cd{opacity:.7}
.gr{fill:none;stroke-width:1;opacity:.5}
.h0{stop-opacity:.7}.h1{stop-opacity:0}
.na0{stop-opacity:.42}.na1{stop-opacity:.14}.na2{stop-opacity:0}
.la0{stop-opacity:.75}.la1{stop-opacity:0}
.gc0{stop-opacity:1}.gc1{stop-opacity:.35}.gc2{stop-opacity:0}
.gh0{stop-opacity:.22}.gh1{stop-opacity:0}
.ag{fill:none;stroke-width:22;stroke-linecap:round;opacity:.12}.ad{fill:none;stroke-width:2.2;stroke-linecap:round;opacity:.8}
.ps0{stop-opacity:0}.ps1{stop-opacity:.15}.ps2{stop-opacity:.82}
.bn{opacity:.55}.b1{opacity:.4}
.po{fill:none;stroke-width:1.2;opacity:.6}
.ri{fill:none}.r1{stroke-width:3;opacity:.7}.r2{stroke-width:15;opacity:.62}.r3{stroke-width:8;opacity:.5}
.ob{fill:none;stroke-width:1;stroke-dasharray:2 7;opacity:.7}.o2{opacity:.45}
.ct0{stop-opacity:.85}.ct1{stop-opacity:0}.cw{opacity:.45}`,
  paint: c => `
.bg0{stop-color:${c.bg0}}.bg1{stop-color:${c.bg1}}.bg2{stop-color:${c.bg2}}
.fs,.hs{stroke:${c.far}}.ms{stroke:${c.mid}}.sk{fill:${c.star}}.h0,.h1{stop-color:${c.halo}}
.cn{stroke:${c.line}}.cd{fill:${c.mid}}.gr{stroke:${c.grid}}
.a0 .na0,.a0 .na1,.a0 .na2{stop-color:${c.nA}}.a1 .na0,.a1 .na1,.a1 .na2{stop-color:${c.nB}}
.a2 .na0,.a2 .na1,.a2 .na2{stop-color:${c.nC}}.a3 .na0,.a3 .na1,.a3 .na2{stop-color:${c.nD}}
.la0,.la1{stop-color:${c.lane}}
.gc0{stop-color:${c.core}}.gc1,.gc2{stop-color:${c.gHalo}}.gh0,.gh1{stop-color:${c.gHalo}}
.ag{stroke:${c.arm}}.ad{stroke:${c.armDot}}
.pb{fill:${c.pBase}}.b0{fill:${c.b0}}.b1{fill:${c.b1}}.b2{fill:${c.b2}}
.ps0,.ps1,.ps2{stop-color:${c.shade}}.po{stroke:${c.rim}}
.r1{stroke:${c.ringA}}.r2{stroke:${c.ringB}}.r3{stroke:${c.ringC}}.ob{stroke:${c.orbit}}
.mn{fill:${c.moon}}.pb2{fill:${c.p2}}
.ch{fill:${c.comet}}.ct0,.ct1{stop-color:${c.tail}}.sa{fill:${c.sat}}`,
  motion: t => `
.fs{animation:tw ${t(9)} ease-in-out infinite}.f1{animation-delay:${t(-2.2)};animation-duration:${t(11)}}.f2{animation-delay:${t(-5)};animation-duration:${t(8)}}.f3{animation-delay:${t(-7)};animation-duration:${t(13)}}
.ms{animation:tm ${t(12)} ease-in-out infinite}.m1{animation-delay:${t(-4)}}.m2{animation-delay:${t(-8)}}
.sp{transform-box:fill-box;transform-origin:center;animation:sp ${t(7)} ease-in-out infinite}
.z1{animation-duration:${t(9)};animation-delay:${t(-3)}}.z2{animation-duration:${t(6)};animation-delay:${t(-5)}}.z3{animation-duration:${t(10)};animation-delay:${t(-1)}}
.nb{transform-box:fill-box;transform-origin:center;animation:nb ${t(38)} ease-in-out infinite alternate}
.n1{animation-duration:${t(46)};animation-delay:${t(-12)}}.n2{animation-duration:${t(52)};animation-delay:${t(-30)}}.n3{animation-duration:${t(33)};animation-delay:${t(-20)}}
.gx{transform-origin:0 0;animation:sw ${t(240)} linear infinite}
.bd{animation:bd ${t(40)} ease-in-out infinite alternate}
.ob{animation:ob ${t(30)} linear infinite}.o2{animation-duration:${t(44)}}
.cm{animation:cm ${t(56)} linear infinite}
.st{animation:st ${t(70)} linear infinite}
@keyframes tw{0%,100%{opacity:.55}50%{opacity:.22}}
@keyframes tm{0%,100%{opacity:.75}50%{opacity:.4}}
@keyframes sp{0%,100%{transform:scale(1) rotate(0deg);opacity:.95}50%{transform:scale(.72) rotate(20deg);opacity:.6}}
@keyframes nb{from{transform:translate(-14px,-6px) scale(1)}to{transform:translate(16px,10px) scale(1.07)}}
@keyframes sw{to{transform:rotate(360deg)}}
@keyframes bd{from{transform:translateX(-22px)}to{transform:translateX(22px)}}
@keyframes ob{to{stroke-dashoffset:-90}}
@keyframes cm{0%{transform:translate(-760px,-170px);opacity:0}12%{opacity:1}80%{opacity:1}100%{transform:translate(620px,138px);opacity:0}}
@keyframes st{0%{transform:translate(-120px,40px);opacity:0}15%,85%{opacity:1}100%{transform:translate(360px,-120px);opacity:0}}`,
  defs:
    `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">${stops([[0, 'bg1'], [0.55, 'bg0'], [1, 'bg2']])}</linearGradient>` +
    `<radialGradient id="sh">${stops([[0, 'h0'], [1, 'h1']])}</radialGradient>` +
    [0, 1, 2, 3].map(i => `<radialGradient id="n${i}" class="a${i}">${stops([[0, 'na0'], [0.45, 'na1'], [1, 'na2']])}</radialGradient>`).join('') +
    `<radialGradient id="nl">${stops([[0, 'la0'], [1, 'la1']])}</radialGradient>` +
    `<radialGradient id="gc">${stops([[0, 'gc0'], [0.35, 'gc1'], [1, 'gc2']])}</radialGradient>` +
    `<radialGradient id="gh">${stops([[0, 'gh0'], [1, 'gh1']])}</radialGradient>` +
    `<radialGradient id="ps" cx=".3" cy=".28" r=".85">${stops([[0, 'ps0'], [0.45, 'ps1'], [1, 'ps2']])}</radialGradient>` +
    `<clipPath id="pc"><circle r="${PR}"/></clipPath>` +
    `<linearGradient id="ct" x1="0" y1="0" x2="-330" y2="0" gradientUnits="userSpaceOnUse">${stops([[0, 'ct0'], [1, 'ct1']])}</linearGradient>`,
  ground:
    '<rect width="1600" height="1000" fill="url(#bg)"/>' +
    `<path class="gr" d="${grid}"/>`,
  art:
    neb +
    `<path class="hs" d="${hush}"/>` +
    far.map((p, i) => `<path class="fs f${i}" d="${p}"/>`).join('') +
    mid.map((p, i) => `<path class="ms m${i}" d="${p}"/>`).join('') +
    consts +
    galaxy +
    planet +
    bright +
    sat +
    comet,
}
