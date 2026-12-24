// Deep Ocean: light rays slanting down from the surface, kelp swaying at both
// edges, bubbles rising along the sides, a small school of fish near the top
// left and jellyfish drifting near the top right. By day: sea-glass blue.
import { seeded, r1, smoothPath, stops } from './kit.js'

const rand = seeded(97)
const rr = (a, b) => a + rand() * (b - a)

// Light rays: tapered beams from the surface, leaning the same way.
let rays = ''
const rayX = [150, 330, 560, 800, 1030, 1260, 1450]
rayX.forEach((x, i) => {
  const top = rr(40, 90)
  const bottom = rr(200, 320)
  const lean = 260
  const len = i === 0 || i === rayX.length - 1 ? 900 : 640
  const mid = i > 1 && i < 5 ? ' rm' : ''
  rays +=
    `<polygon class="ray k${i % 3}${mid}" fill="url(#rg)" points="${r1(x - top / 2)} -20 ${r1(x + top / 2)} -20 ` +
    `${r1(x + lean + bottom / 2)} ${len} ${r1(x + lean - bottom / 2)} ${len}"/>`
})

// Surface ripples along the very top.
let ripples = ''
for (let i = 0; i < 4; i++) {
  const y = 14 + i * 14
  const pts = []
  for (let x = -80; x <= 1680; x += 80) pts.push([x, y + 5 * Math.sin(x / 90 + i * 1.7)])
  ripples += `<path class="rp q${i}" d="${smoothPath(pts)}"/>`
}

// Kelp: a stalk with leaf blades, swaying from its holdfast.
function kelp(x, h, lean, k, back) {
  const pts = []
  const n = 8
  for (let i = 0; i <= n; i++) {
    const u = i / n
    pts.push([x + lean * u * u + 14 * Math.sin(u * 5 + x), 1015 - h * u])
  }
  let blades = ''
  for (let i = 1; i < n; i++) {
    const [px, py] = pts[i]
    for (const side of [-1, 1]) {
      if (rand() < 0.25) continue
      const len = rr(40, 70) * (1 - i / (n + 4))
      const dx = side * len * 0.55
      blades += `M${r1(px)} ${r1(py)}Q${r1(px + dx * 0.9)} ${r1(py - len * 0.25)} ${r1(px + dx)} ${r1(py - len)}Q${r1(px + dx * 0.25)} ${r1(py - len * 0.45)} ${r1(px)} ${r1(py)}Z`
    }
  }
  const tone = back ? 'kb' : 'kf'

  return `<g class="kw v${k}"><path class="st ${tone}s" d="${smoothPath(pts)}"/><path class="${tone}" d="${blades}"/></g>`
}

// Rocks and sea grass at the foot of each side.
function rocks(dir) {
  const px = x => (dir === 1 ? x : 1600 - x)
  const mound = list => `${smoothPath(list.map(([x, y]) => [px(x), y]))}Z`
  let grass = ''
  for (let i = 0; i < 14; i++) {
    const x = rr(-60, 330)
    const y = 1000 - Math.max(0, 70 - Math.abs(x - 60) * 0.25)
    const h = rr(30, 70)
    grass += `M${r1(px(x))} ${r1(y)}Q${r1(px(x + rr(-12, 12)))} ${r1(y - h * 0.6)} ${r1(px(x + rr(-18, 18)))} ${r1(y - h)}`
  }

  return (
    `<path class="rk1" d="${mound([[-460, 1015], [-200, 930], [40, 900], [200, 940], [330, 990], [380, 1015]])}"/>` +
    `<path class="rk2" d="${mound([[-460, 1015], [-100, 975], [90, 950], [180, 980], [240, 1015]])}"/>` +
    `<path class="gr" d="${grass}"/>`
  )
}

// Bubbles rising in the side columns.
function bubbles(dir) {
  let out = ''
  for (let i = 0; i < 14; i++) {
    const x = dir === 1 ? rr(30, 400) : rr(1200, 1570)
    const y = rr(320, 980)
    const r = rr(2.5, 7)
    out += `<g class="bu b${i % 4} d${i % 6}"><circle class="bb" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"/><circle class="bh" cx="${r1(x - r * 0.35)}" cy="${r1(y - r * 0.35)}" r="${r1(r * 0.28)}"/></g>`
  }

  return out
}

// Marine snow: tiny motes sinking slowly.
let snow = ''
for (let i = 0; i < 26; i++) {
  const x = i % 2 ? rr(20, 410) : rr(1190, 1580)
  snow += `<circle class="sn d${i % 6} b${i % 4}" cx="${r1(x)}" cy="${r1(rr(120, 900))}" r="${r1(rr(0.8, 1.8))}"/>`
}

// Fish facing right, drawn at the origin.
const FISH = 'M-16 0C-8-8 8-9 16-1C9 7-8 8-16 0ZM-15 0L-25-7L-22 0L-25 7Z'
let school = ''
const fishAt = [[90, 90, 1], [140, 70, 0.8], [150, 118, 0.9], [205, 95, 1.1], [215, 140, 0.75], [262, 116, 0.9], [300, 82, 0.7], [70, 140, 0.7]]
fishAt.forEach(([x, y, s], i) => {
  school += `<g class="fi f${i % 3}"><path class="fs" transform="translate(${x} ${y}) scale(${s})" d="${FISH}"/></g>`
})

// Jellyfish: a scalloped bell with trailing tentacles.
function jelly(x, y, s, k) {
  const bell = 'M-30 0C-31-40 31-40 30 0C24 5 19-3 15 2C10 6 5-2 0 3C-5-2-10 6-15 2C-19-3-24 5-30 0Z'
  let tent = ''
  for (let i = 0; i < 6; i++) {
    const tx = -22 + i * 8.8
    const len = rr(55, 95)
    const pts = []
    for (let j = 0; j <= 4; j++) pts.push([tx + 5 * Math.sin(j * 1.4 + i), 2 + (len * j) / 4])
    tent += smoothPath(pts)
  }

  return (
    `<g class="jb y${k}"><g transform="translate(${x} ${y}) scale(${s})">` +
    '<circle cx="0" cy="-8" r="56" fill="url(#jg)"/>' +
    `<g class="tn"><path class="te" d="${tent}"/></g>` +
    `<path class="be" d="${bell}"/><path class="bi" d="M-20-6C-20-28 20-28 20-6"/></g></g>`
  )
}

export default {
  id: 'deep-ocean',
  name: 'Deep Ocean',
  alt: 'Sunlight slanting into deep water, with swaying kelp, rising bubbles, a school of fish and drifting jellyfish',
  colors: {
    dark: {
      w1: '#0f3a4c', w2: '#0a2436', w3: '#061424', ray: '#7fe6e0', glow: '#2bb5b0', rip: '#7fd8e0',
      kf: '#1f6a5a', kb: '#164a48', ks: '#2a7f68', rk1: '#0e2a36', rk2: '#0a1f2c', grass: '#2a7564',
      bub: '#8fe3ea', fish: '#7fb8c8', jelly: '#c8a6ff', jglow: '#9a7cff', snow: '#a9d8e0',
    },
    light: {
      w1: '#dcf1f0', w2: '#e4f1f2', w3: '#d5e7ec', ray: '#ffffff', glow: '#9fdcd6', rip: '#ffffff',
      kf: '#3f8f73', kb: '#7fb8a4', ks: '#2f7a62', rk1: '#a9c6cc', rk2: '#90b2ba', grass: '#4f9a80',
      bub: '#3f8ea3', fish: '#2f6a80', jelly: '#7a6fc8', jglow: '#b9a8ef', snow: '#6fa5b3',
    },
  },
  base: `
.r1{stop-opacity:.42}.r2{stop-opacity:0}.l1{stop-opacity:.25}.l2{stop-opacity:0}.j1{stop-opacity:.45}.j2{stop-opacity:0}
.ray{opacity:.6}.rm{opacity:.3}
.rp{fill:none;stroke-width:1.2;opacity:.22}
.st{fill:none;stroke-width:4;stroke-linecap:round}
.kbs{stroke-width:3}.kb{opacity:.85}
.gr{fill:none;stroke-width:2.2;stroke-linecap:round;opacity:.8}
.bb{fill:none;stroke-width:1.3}.bh{opacity:.8}.bu{opacity:.75}
.sn{opacity:.45}
.fs{opacity:.75}
.te{fill:none;stroke-width:1.4;stroke-linecap:round;opacity:.55}.be{opacity:.6}.bi{fill:none;stroke-width:1.4;opacity:.55}`,
  paint: c => `
.w1{stop-color:${c.w1}}.w2{stop-color:${c.w2}}.w3{stop-color:${c.w3}}
.r1,.r2{stop-color:${c.ray}}.l1,.l2{stop-color:${c.glow}}.j1,.j2{stop-color:${c.jglow}}
.rp{stroke:${c.rip}}
.kf{fill:${c.kf}}.kb{fill:${c.kb}}.kfs,.kbs{stroke:${c.ks}}.kbs{stroke:${c.kb}}
.rk1{fill:${c.rk1}}.rk2{fill:${c.rk2}}.gr{stroke:${c.grass}}
.bb{stroke:${c.bub}}.bh{fill:${c.bub}}.sn{fill:${c.snow}}
.fs{fill:${c.fish}}.be{fill:${c.jelly}}.te,.bi{stroke:${c.jelly}}`,
  motion: t => `
.ray{transform-box:fill-box;transform-origin:50% 0;animation:ry ${t(22)} ease-in-out infinite}
.k1{animation-duration:${t(28)};animation-delay:${t(-9)}}.k2{animation-duration:${t(18)};animation-delay:${t(-5)}}
.rp{animation:rp ${t(16)} ease-in-out infinite}.q1{animation-delay:${t(-4)}}.q2{animation-delay:${t(-8)}}.q3{animation-delay:${t(-12)}}
.kw{transform-box:fill-box;transform-origin:50% 100%;animation:kw ${t(11)} ease-in-out infinite}
.v1{animation-duration:${t(13)};animation-delay:${t(-3)}}.v2{animation-duration:${t(9)};animation-delay:${t(-6)}}.v3{animation-duration:${t(15)};animation-delay:${t(-8)}}
.bu{animation:bu ${t(18)} linear infinite}
.sn{animation:sn ${t(30)} linear infinite}
.b1{animation-duration:${t(23)}}.b2{animation-duration:${t(15)}}.b3{animation-duration:${t(27)}}
.fi{animation:fi ${t(26)} ease-in-out infinite}.f1{animation-delay:${t(-3)}}.f2{animation-delay:${t(-6)}}
.jb{animation:jb ${t(12)} ease-in-out infinite}.y1{animation-duration:${t(15)};animation-delay:${t(-5)}}.y2{animation-duration:${t(10)};animation-delay:${t(-2)}}
.tn{transform-box:fill-box;transform-origin:50% 0;animation:tn ${t(7)} ease-in-out infinite}
.d1{animation-delay:${t(-3)}}.d2{animation-delay:${t(-6)}}.d3{animation-delay:${t(-9)}}.d4{animation-delay:${t(-12)}}.d5{animation-delay:${t(-15)}}
@keyframes ry{0%,100%{transform:rotate(-1.5deg)}50%{transform:rotate(1.5deg)}}
@keyframes rp{0%,100%{transform:translateX(-30px)}50%{transform:translateX(30px)}}
@keyframes kw{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}
@keyframes bu{0%{transform:translateY(160px);opacity:0}12%,80%{opacity:.8}100%{transform:translateY(-520px);opacity:0}}
@keyframes sn{0%{transform:translateY(-60px);opacity:0}20%,80%{opacity:.5}100%{transform:translateY(120px);opacity:0}}
@keyframes fi{0%,100%{transform:translate(0,0)}50%{transform:translate(46px,-10px)}}
@keyframes jb{0%,100%{transform:translateY(0)}50%{transform:translateY(-22px)}}
@keyframes tn{0%,100%{transform:skewX(4deg)}50%{transform:skewX(-4deg)}}`,
  defs:
    `<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'w1'], [0.5, 'w2'], [1, 'w3']])}</linearGradient>` +
    `<linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'r1'], [1, 'r2']])}</linearGradient>` +
    `<radialGradient id="lg">${stops([[0, 'l1'], [1, 'l2']])}</radialGradient>` +
    `<radialGradient id="jg">${stops([[0, 'j1'], [1, 'j2']])}</radialGradient>`,
  ground:
    '<rect width="1600" height="1000" fill="url(#sea)"/>' +
    '<ellipse cx="700" cy="-40" rx="900" ry="380" fill="url(#lg)"/>',
  art:
    `<g class="sky">${ripples}${rays}</g>` +
    snow +
    `<g class="L">${kelp(40, 560, 30, 1, true)}${kelp(150, 430, -20, 2, true)}${kelp(300, 330, 25, 3, true)}` +
    `${bubbles(1)}${rocks(1)}${kelp(-10, 640, 50, 0, false)}${kelp(90, 520, 10, 2, false)}${kelp(220, 400, 35, 1, false)}${kelp(350, 260, -15, 3, false)}` +
    `${school}</g>` +
    `<g class="R">${kelp(1560, 580, -30, 2, true)}${kelp(1440, 440, 20, 1, true)}${kelp(1300, 320, -25, 3, true)}` +
    `${bubbles(-1)}${rocks(-1)}${kelp(1615, 650, -50, 1, false)}${kelp(1510, 500, -10, 0, false)}${kelp(1380, 390, -35, 3, false)}${kelp(1250, 250, 15, 2, false)}` +
    `${jelly(1300, 110, 0.75, 1)}${jelly(1450, 190, 1, 0)}${jelly(1540, 330, 0.6, 2)}</g>`,
}
