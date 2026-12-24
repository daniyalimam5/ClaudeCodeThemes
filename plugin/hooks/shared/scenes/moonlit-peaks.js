// Moonlit Peaks: layered mountain ridges framing both sides under a high moon.
// The ridges dip low and faint toward the middle so the chat stays calm; mist
// drifts slowly between the layers and a few stars twinkle. By day the moon
// becomes a soft sun over a pale dawn sky.
import { seeded, r1, stops } from './kit.js'

const rand = seeded(41)
const rr = (a, b) => a + rand() * (b - a)

// Jagged ridge line from key points by midpoint displacement.
function ridgeLine(keys, rough, rounds = 4) {
  let pts = keys.map(p => [...p])
  for (let k = 0; k < rounds; k++) {
    const next = [pts[0]]
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1]
      const [x1, y1] = pts[i]
      const len = Math.abs(x1 - x0)
      next.push([(x0 + x1) / 2 + rr(-0.12, 0.12) * len, (y0 + y1) / 2 + rr(-0.5, 0.5) * len * rough], pts[i])
    }
    pts = next
  }

  return pts
}
const closed = pts => `M${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}L${r1(pts[pts.length - 1][0])} 1015L${r1(pts[0][0])} 1015Z`
const mirror = keys => keys.map(([x, y]) => [1600 - x, y]).reverse()

// Height of a ridge line at x, for planting trees.
function yAt(pts, x) {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    if ((x - x0) * (x - x1) <= 0 && x1 !== x0) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
  }

  return 1000
}
// Sort so yAt works on a line that may fold a little.
const sorted = pts => [...pts].sort((a, b) => a[0] - b[0])

function trees(pts, x0, x1, n) {
  const line = sorted(pts)
  let d = ''
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + rr(0, 0.8))) / n
    const y = yAt(line, x) + 6
    const h = rr(22, 46)
    const w = h * 0.24
    d += `M${r1(x)} ${r1(y - h)}L${r1(x + w * 0.6)} ${r1(y - h * 0.55)}L${r1(x + w * 0.35)} ${r1(y - h * 0.55)}L${r1(x + w)} ${r1(y)}L${r1(x - w)} ${r1(y)}L${r1(x - w * 0.35)} ${r1(y - h * 0.55)}L${r1(x - w * 0.6)} ${r1(y - h * 0.55)}Z`
  }

  return d
}

// Left ridges: far, middle, near. Each runs well past the left edge so the
// side group can slide inward without a gap, and sinks low toward the middle.
const farL = ridgeLine([[-460, 520], [-120, 430], [110, 300], [250, 400], [380, 455], [530, 620], [740, 830], [1000, 1010]], 0.32)
const midL = ridgeLine([[-460, 600], [-80, 540], [150, 450], [300, 540], [440, 650], [640, 860], [1000, 1012]], 0.3)
const nearL = ridgeLine([[-460, 700], [-40, 650], [130, 610], [270, 700], [400, 800], [560, 930], [820, 1012]], 0.26)
const farR = ridgeLine(mirror([[-460, 500], [-60, 450], [140, 350], [300, 430], [420, 480], [560, 650], [760, 850], [1000, 1010]]), 0.32)
const midR = ridgeLine(mirror([[-460, 620], [-120, 560], [100, 490], [250, 560], [420, 680], [640, 870], [1000, 1012]]), 0.3)
const nearR = ridgeLine(mirror([[-460, 720], [0, 660], [170, 640], [320, 730], [430, 820], [600, 940], [820, 1012]]), 0.26)

const treesL = trees(nearL, -80, 330, 26)
const treesR = trees(nearR, 1270, 1680, 26)

// Snow caps on the tallest far peaks: thin bright edge on the top of the line.
function caps(pts, below) {
  let d = ''
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]
    if (y < below && y < pts[i - 1][1] && y < pts[i + 1][1]) {
      const s = rr(14, 26)
      d += `M${r1(x - s)} ${r1(y + s * 0.7)}L${r1(x)} ${r1(y)}L${r1(x + s)} ${r1(y + s * 0.8)}L${r1(x + s * 0.4)} ${r1(y + s * 0.5)}L${r1(x)} ${r1(y + s * 0.75)}L${r1(x - s * 0.45)} ${r1(y + s * 0.45)}Z`
    }
  }

  return d
}
const capsL = caps(farL, 400)
const capsR = caps(farR, 430)

// Stars, mostly high and to the sides; some twinkle slowly.
let stars = ''
for (let i = 0; i < 46; i++) {
  const side = rand()
  const x = side < 0.35 ? rr(20, 420) : side < 0.7 ? rr(1180, 1580) : rr(420, 1180)
  const mid = x > 420 && x < 1180
  const y = mid ? rr(15, 200) : rr(15, 330)
  const r = mid ? rr(0.7, 1.3) : rr(0.8, 2)
  const tw = i % 3 === 0 ? ` tw d${i % 5}` : ''
  stars += `<circle class="st${tw}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"/>`
}

// Mist bands: soft ellipses that drift sideways.
const mist = (x, y, rx, ry, k) => `<ellipse class="ms m${k}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#mi)"/>`

export default {
  id: 'moonlit-peaks',
  name: 'Moonlit Peaks',
  alt: 'Layered mountain ridges under a high moon, with drifting mist and a few faint stars',
  colors: {
    dark: {
      s1: '#090d1a', s2: '#0f1526', s3: '#18203a', moon: '#f1ecd8', glow: '#c9d4ff', crater: '#d6d0b8',
      star: '#e6ebff', far1: '#2a3556', far2: '#1b2440', mid1: '#1c2440', mid2: '#121a30', near1: '#11172a', near2: '#0b1020',
      rim: '#9fb0e0', snow: '#c3cdec', mist: '#7f8fc0', tree: '#080c18',
    },
    light: {
      s1: '#dfe6f0', s2: '#eaeef4', s3: '#f5ece6', moon: '#fff4dc', glow: '#ffd9a8', crater: '#fff4dc',
      star: '#e8edf4', far1: '#b4c1d6', far2: '#c7d1e0', mid1: '#8d9db8', mid2: '#a7b4c9', near1: '#5f7090', near2: '#7787a3',
      rim: '#eef2f8', snow: '#f6f8fb', mist: '#ffffff', tree: '#43536f',
    },
  },
  base: `
.g1{stop-opacity:.55}.g2{stop-opacity:0}.q1{stop-opacity:.5}.q2{stop-opacity:0}
.cr{opacity:.55}.st{opacity:.75}
.rg{stroke-width:1.2;stroke-linejoin:round}.rf{stroke-opacity:.45}.rm{stroke-opacity:.3}.rn{stroke-opacity:.18}
.cap{opacity:.55}.ms{opacity:.5}.tr{opacity:.95}
.far{opacity:.85}`,
  paint: c => `
.k1{stop-color:${c.s1}}.k2{stop-color:${c.s2}}.k3{stop-color:${c.s3}}
.g1,.g2{stop-color:${c.glow}}.q1,.q2{stop-color:${c.mist}}
.f1{stop-color:${c.far1}}.f2{stop-color:${c.far2}}.i1{stop-color:${c.mid1}}.i2{stop-color:${c.mid2}}.n1{stop-color:${c.near1}}.n2{stop-color:${c.near2}}
.mn{fill:${c.moon}}.cr{fill:${c.crater}}.st{fill:${c.star}}
.rg{stroke:${c.rim}}.cap{fill:${c.snow}}.tr{fill:${c.tree}}`,
  motion: t => `
.tw{animation:tw ${t(9)} ease-in-out infinite}
.mg{transform-box:fill-box;transform-origin:center;animation:mg ${t(16)} ease-in-out infinite}
.ms{animation:ms ${t(46)} ease-in-out infinite}
.m1{animation-duration:${t(58)};animation-direction:reverse}.m2{animation-duration:${t(38)}}.m3{animation-duration:${t(52)};animation-direction:reverse}
.d1{animation-delay:${t(-2)}}.d2{animation-delay:${t(-4)}}.d3{animation-delay:${t(-6)}}.d4{animation-delay:${t(-7.5)}}
@keyframes tw{0%,100%{opacity:.75}50%{opacity:.25}}
@keyframes mg{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.06);opacity:1}}
@keyframes ms{0%,100%{transform:translateX(-50px);opacity:.42}50%{transform:translateX(50px);opacity:.6}}`,
  defs:
    `<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'k1'], [0.55, 'k2'], [1, 'k3']])}</linearGradient>` +
    `<radialGradient id="mo">${stops([[0, 'g1'], [1, 'g2']])}</radialGradient>` +
    `<radialGradient id="mi">${stops([[0, 'q1'], [1, 'q2']])}</radialGradient>` +
    `<linearGradient id="rf" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'f1'], [1, 'f2']])}</linearGradient>` +
    `<linearGradient id="ri" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'i1'], [1, 'i2']])}</linearGradient>` +
    `<linearGradient id="rn" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'n1'], [1, 'n2']])}</linearGradient>`,
  ground: '<rect width="1600" height="1000" fill="url(#sk)"/>',
  art:
    stars +
    `<g class="R"><g class="mg"><circle cx="1330" cy="150" r="300" fill="url(#mo)"/><circle cx="1330" cy="150" r="110" fill="url(#mo)"/></g>` +
    '<circle class="mn" cx="1330" cy="150" r="46"/>' +
    '<circle class="cr" cx="1316" cy="138" r="9"/><circle class="cr" cx="1345" cy="166" r="6"/><circle class="cr" cx="1342" cy="132" r="4"/><circle class="cr" cx="1314" cy="168" r="3.5"/></g>' +
    `<g class="L"><path class="far rg rf" fill="url(#rf)" d="${closed(farL)}"/><path class="cap" d="${capsL}"/>` +
    mist(160, 600, 380, 46, 1) +
    `<path class="rg rm" fill="url(#ri)" d="${closed(midL)}"/>` +
    mist(60, 760, 330, 40, 2) +
    `<path class="rg rn" fill="url(#rn)" d="${closed(nearL)}"/><path class="tr" d="${treesL}"/></g>` +
    `<g class="R"><path class="far rg rf" fill="url(#rf)" d="${closed(farR)}"/><path class="cap" d="${capsR}"/>` +
    mist(1450, 620, 380, 46, 3) +
    `<path class="rg rm" fill="url(#ri)" d="${closed(midR)}"/>` +
    mist(1540, 780, 330, 40, 0) +
    `<path class="rg rn" fill="url(#rn)" d="${closed(nearR)}"/><path class="tr" d="${treesR}"/></g>`,
}
