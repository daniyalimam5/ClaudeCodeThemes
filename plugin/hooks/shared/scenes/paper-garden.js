// Paper Garden: cut-paper leaves, stems and flowers grow from the left and
// right edges and hang from the top corners, each layer casting a soft paper
// shadow. Leaves sway a little and petals drift down the sides.
import { seeded, r1, smoothPath, stops } from './kit.js'

const rand = seeded(41)
const rr = (a, b) => a + rand() * (b - a)
const int = (a, b) => a + Math.floor(rand() * (b - a + 1))
const deg = r => (r * 180) / Math.PI

// A unit leaf (100 long) with its midrib cut out, as in cut paper.
const LEAF = 'M0 0C36-18 34-72 0-100C-34-72-36-18 0 0ZM0-12C3-40 2-62 0-84C-2-62-3-40 0-12Z'
const LEAF_SH = 'M0 0C36-18 34-72 0-100C-34-72-36-18 0 0Z'

// Each drawn thing goes out twice: a plain shadow copy offset down-right, then itself.
const shadowed = art =>
  `<g class="sh" transform="translate(4 6)">${art.split(LEAF).join(LEAF_SH).replace(/ class="(l\d|f\d|fc|h\d)"/g, '')}</g>${art}`
const R = Math.round
const sc = v => v.toFixed(2).replace(/^0\./, '.').replace(/0$/, '')

function leaf(x, y, ang, L, w, col) {
  return `<path class="${col}" transform="translate(${R(x)} ${R(y)})rotate(${R(ang)})scale(${sc((w * 2.8) / 100)} ${sc(L / 100)})" d="${LEAF}"/>`
}

// A point and heading along a polyline, by length fraction.
function along(pts, f) {
  const seg = []
  let total = 0
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    seg.push(l)
    total += l
  }
  let d = f * total
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const k = Math.min(1, d / seg[i])
      const [ax, ay] = pts[i]
      const [bx, by] = pts[i + 1]
      return [ax + (bx - ax) * k, ay + (by - ay) * k, Math.atan2(by - ay, bx - ax)]
    }
    d -= seg[i]
  }
  return [...pts[pts.length - 1], 0]
}


// Flowers drawn at size 100 and scaled down, so each petal path is short.
const PET_THIN = 'M0 0C34-30 24-100 0-100C-24-100-34-30 0 0Z'
const PET_WIDE = 'M0 0C62-30 43-100 0-100C-43-100-62-30 0 0Z'
const PET_IN = 'M0 0C50-20 35-68 0-68C-35-68-50-20 0 0Z'
const ring = (n, d, cls, off = 0) => Array.from({ length: n }, (_, i) => `<path class="${cls}" transform="rotate(${R(off + (i * 360) / n)})" d="${d}"/>`).join('')

function flower(type, x, y, r, ang = 0) {
  let out = `<g transform="translate(${R(x)} ${R(y)})rotate(${R(ang)})scale(${sc(r / 100)})">`
  if (type === 'daisy') out += ring(9, PET_THIN, 'f4') + '<circle class="f3" r="34"/><circle class="fc" r="16"/>'
  else if (type === 'bloom') out += ring(6, PET_WIDE, 'f2') + ring(6, PET_IN, 'f1', 30) + '<circle class="f3" r="22"/>'
  else if (type === 'tulip') out += '<path class="f1" d="M0 0C-90-10-90-90-50-120L-20-80L0-125L20-80L50-120C90-90 90-10 0 0Z"/><path class="f2" d="M0 0C-45-20-40-80 0-105C40-80 45-20 0 0Z"/>'
  else if (type === 'bell') out += '<path class="f2" d="M0 0C70 0 80 80 90 120L40 100L0 130L-40 100L-90 120C-80 80-70 0 0 0Z"/><circle class="f3" cy="125" r="16"/>'
  else out += ring(5, PET_WIDE, 'f3') + '<circle class="fc" r="20"/>'

  return `${out}</g>`
}

const LEAF_COLS = ['l1', 'l2', 'l3', 'l4']

// A plant: a stem with leaves on alternating sides and a flower on top.
function plant(pts, { leaves = 6, size = 1, bloom, br = 34, cols = LEAF_COLS, cls = 'sw1' }) {
  let art = `<path class="stem" d="${smoothPath(pts)}"/>`
  for (let i = 0; i < leaves; i++) {
    const f = 0.12 + (i / leaves) * 0.8
    const [x, y, a] = along(pts, f)
    const side = i % 2 ? 1 : -1
    const L = rr(44, 70) * size * (1 - f * 0.35)
    art += leaf(x, y, deg(a) + 90 + side * rr(40, 62), L, L * 0.36, cols[int(0, cols.length - 1)])
  }
  if (bloom) {
    const [x, y, a] = along(pts, 1)
    art += flower(bloom, x, y, br, bloom === 'tulip' ? deg(a) + 90 : rr(0, 40))
  }

  return `<g class="sw ${cls}">${shadowed(art)}</g>`
}

// A hanging strand from the top band.
function strand(x, y, len, cls) {
  const pts = [[x, y], [x + 8, y + len * 0.35], [x - 5, y + len * 0.7], [x + 3, y + len]]
  let art = `<path class="stem thin" d="${smoothPath(pts)}"/>`
  const n = Math.max(2, Math.round(len / 60))
  for (let i = 0; i < n; i++) {
    const f = 0.15 + (i / n) * 0.75
    const [lx, ly] = along(pts, f)
    const side = i % 2 ? 1 : -1
    art += leaf(lx, ly, 180 + side * rr(38, 58), rr(28, 40), rr(10, 14), LEAF_COLS[int(0, 3)])
  }
  art += flower('bell', x + 3, y + len, 13)

  return `<g class="hg ${cls}">${shadowed(art)}</g>`
}

function vine(pts, drops) {
  let art = `<path class="stem" d="${smoothPath(pts)}"/>`
  for (let i = 0; i < 7; i++) {
    const [x, y, a] = along(pts, 0.05 + i * 0.13)
    art += leaf(x, y, deg(a) + (i % 2 ? 150 : 30), rr(30, 46), rr(11, 16), LEAF_COLS[int(0, 3)])
  }
  let hang = ''
  drops.forEach(([f, len], k) => {
    const [x, y] = along(pts, f)
    hang += strand(r1(x), r1(y), len, `hg${k % 3}`)
  })

  return shadowed(art) + hang
}

// Big corner leaves and paper hills.
function corner(mirror) {
  const X = x => (mirror ? 1600 - x : x)
  const s = mirror ? -1 : 1
  let big = ''
  ;[[6, 1004, 18, 300, 'l1'], [0, 990, 42, 260, 'l2'], [10, 1004, 64, 220, 'l1'], [-6, 900, 74, 180, 'l3']].forEach(([x, y, a, L, c]) => {
    big += leaf(X(x), y, s * a, L, L * 0.34, c)
  })
  const hill1 = `M${X(0)} 1000V836C${X(90)} 800 ${X(200)} 812 ${X(300)} 868C${X(370)} 905 ${X(420)} 948 ${X(470)} 1000Z`
  const hill2 = `M${X(0)} 1000V910C${X(110)} 880 ${X(240)} 900 ${X(340)} 1000Z`

  return `<g class="sw sw3">${shadowed(big)}</g>` + shadowed(`<path class="h1" d="${hill1}"/>`)
    + `<g class="hills2">${shadowed(`<path class="h2" d="${hill2}"/>`)}</g>`
}

function side(mirror) {
  const M = pts => pts.map(([x, y]) => [mirror ? 1600 - x : x, y])
  return (
    corner(mirror) +
    plant(M([[34, 1010], [64, 880], [52, 740], [96, 610], [142, 500]]), { leaves: 7, bloom: mirror ? 'bloom' : 'daisy', br: 38, cls: 'sw1' }) +
    plant(M([[160, 1010], [176, 900], [222, 800], [252, 716]]), { leaves: 4, bloom: 'tulip', br: 30, cls: 'sw2' }) +
    plant(M([[-10, 640], [40, 612], [92, 602], [150, 566], [196, 548]]), { leaves: 6, size: 0.85, bloom: mirror ? 'star' : 'bloom', br: 26, cls: 'sw2' }) +
    plant(M([[300, 1010], [318, 950], [346, 900], [362, 868]]), { leaves: 3, size: 0.7, bloom: 'star', br: 16, cls: 'sw1' }) +
    plant(M([[-10, 420], [36, 400], [70, 370], [86, 330]]), { leaves: 4, size: 0.7, bloom: mirror ? 'daisy' : 'tulip', br: 20, cls: 'sw3' })
  )
}

// Petals drifting down the sides only.
const PETAL = 'M0 0C6 -4 6 -12 0 -17C-6 -12 -6 -4 0 0Z'
let petals = ''
for (let i = 0; i < 18; i++) {
  const x = i % 2 ? rr(40, 390) : rr(1210, 1560)
  const y = rr(280, 820)
  petals += `<g transform="translate(${r1(x)} ${r1(y)})"><g class="pf p${i % 6}"><path class="${['f1', 'f2', 'f4'][i % 3]}" transform="rotate(${int(0, 359)})" d="${PETAL}"/></g></g>`
}

export default {
  id: 'paper-garden',
  name: 'Paper Garden',
  alt: 'Cut-paper leaves and flowers growing in from the edges and hanging from the top corners',
  colors: {
    dark: {
      bg1: '#13211a', bg2: '#16261e', bg3: '#111c16', lamp: '#f2c178', sp: '#9fbf92', sh: '#040906',
      l1: '#244430', l2: '#2f5b3d', l3: '#3f744a', l4: '#5b8f56', stem: '#3d6844',
      f1: '#e8a07e', f2: '#d06d79', f3: '#efcd84', f4: '#f2dfca', fc: '#8b4b2f', h1: '#1b3224', h2: '#223d2c',
    },
    light: {
      bg1: '#f6efe0', bg2: '#f2e9d7', bg3: '#f4ecdc', lamp: '#ffd98f', sp: '#b9a983', sh: '#6e5d3f',
      l1: '#8fbb88', l2: '#6aa06d', l3: '#4c875a', l4: '#aacc8d', stem: '#5c8d5b',
      f1: '#ec9b7c', f2: '#d66e7c', f3: '#eec25c', f4: '#fbeadb', fc: '#9b5b35', h1: '#e3d8bd', h2: '#d5e0bd',
    },
  },
  base: `
.lp1{stop-opacity:.26}.lp0{stop-opacity:0}
.sh{opacity:.34}
.stem{fill:none;stroke-width:5;stroke-linecap:round}.thin{stroke-width:3}
.l1,.l2,.l3,.l4{fill-rule:evenodd}
.tx{opacity:.3}.pf{opacity:.85}
@media (max-width: 1050px){.hills2{opacity:.8}}`,
  paint: c => `
.g1{stop-color:${c.bg1}}.g2{stop-color:${c.bg2}}.g3{stop-color:${c.bg3}}
.lp1,.lp0{stop-color:${c.lamp}}.spk{fill:${c.sp}}
.l1{fill:${c.l1}}.l2{fill:${c.l2}}.l3{fill:${c.l3}}.l4{fill:${c.l4}}
.stem{stroke:${c.stem}}
.f1{fill:${c.f1}}.f2{fill:${c.f2}}.f3{fill:${c.f3}}.f4{fill:${c.f4}}.fc{fill:${c.fc}}
.h1{fill:${c.h1}}.h2{fill:${c.h2}}
.sh path,.sh circle{fill:${c.sh}}.sh .stem{fill:none;stroke:${c.sh}}`,
  motion: t => `
.sw{transform-box:fill-box;transform-origin:50% 100%}
.sw1{animation:sway ${t(11)} ease-in-out infinite}
.sw2{animation:sway ${t(13)} ease-in-out infinite;animation-delay:${t(-4)}}
.sw3{animation:sway2 ${t(17)} ease-in-out infinite;animation-delay:${t(-7)}}
.hg{transform-box:fill-box;transform-origin:50% 0}
.hg0{animation:hang ${t(9)} ease-in-out infinite}
.hg1{animation:hang ${t(12)} ease-in-out infinite;animation-delay:${t(-5)}}
.hg2{animation:hang ${t(10)} ease-in-out infinite;animation-delay:${t(-2)}}
.pf{transform-box:fill-box;transform-origin:center;animation:fall ${t(18)} linear infinite}
.p1{animation-duration:${t(22)};animation-delay:${t(-7)}}.p2{animation-duration:${t(16)};animation-delay:${t(-12)}}
.p3{animation-duration:${t(20)};animation-delay:${t(-3)}}.p4{animation-duration:${t(24)};animation-delay:${t(-17)}}
.p5{animation-duration:${t(19)};animation-delay:${t(-10)}}
@keyframes sway{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.2deg)}}
@keyframes sway2{0%,100%{transform:rotate(-.6deg)}50%{transform:rotate(.6deg)}}
@keyframes hang{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}
@keyframes fall{0%{transform:translate(-20px,-240px) rotate(-60deg);opacity:0}12%,85%{opacity:.85}50%{transform:translate(24px,0) rotate(40deg)}100%{transform:translate(-10px,240px) rotate(140deg);opacity:0}}`,
  defs:
    `<linearGradient id="pg" x1="0" y1="0" x2="1" y2="1">${stops([[0, 'g1'], [0.55, 'g2'], [1, 'g3']])}</linearGradient>` +
    `<radialGradient id="lamp">${stops([[0, 'lp1'], [1, 'lp0']])}</radialGradient>` +
    '<pattern id="tex" width="90" height="90" patternUnits="userSpaceOnUse"><circle class="spk" cx="12" cy="18" r=".9"/><circle class="spk" cx="57" cy="9" r=".6"/><circle class="spk" cx="34" cy="61" r=".8"/><circle class="spk" cx="78" cy="47" r=".7"/><circle class="spk" cx="66" cy="82" r=".9"/><path class="spk" d="M20 40l7 2l-1 1z"/></pattern>',
  ground:
    '<rect width="1600" height="1000" fill="url(#pg)"/>' +
    '<ellipse cx="800" cy="-60" rx="760" ry="520" fill="url(#lamp)"/>' +
    '<rect class="tx" width="1600" height="1000" fill="url(#tex)"/>',
  art:
    `<g class="L">${vine([[-12, 22], [110, 44], [250, 30], [400, 62], [540, 46]], [[0.16, 290], [0.5, 210], [0.88, 130]])}${side(false)}</g>` +
    `<g class="R">${vine([[1612, 26], [1490, 46], [1350, 30], [1200, 60], [1060, 44]], [[0.12, 310], [0.48, 220], [0.86, 120]])}${side(true)}</g>` +
    petals,
}
