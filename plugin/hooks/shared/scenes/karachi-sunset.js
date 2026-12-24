// Karachi Sunset: a low Arabian Sea sun beside a coastal city, kites high above.
// Skylines hug both edges, the sea stays calm and quiet in the middle, and
// colorful diamond kites bob in the top band.
import { seeded, r1, smoothPath, stops } from './kit.js'

const rand = seeded(1947)
const rr = (a, b) => a + rand() * (b - a)
const ri = (a, b) => Math.floor(rr(a, b + 1))
const HZ = 728
const SUN = [1330, 622]

const box = (x, y, w, h) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}z`

// A generic skyline along one edge: towers, domes, spires and a crane.
function city(side, far) {
  let body = ''
  let line = ''
  const win = ['', '', '']
  const dir = side === 'L' ? 1 : -1
  const X = (d, w) => (side === 'L' ? d : 1600 - d - w)
  const B = HZ + 4
  const end = far ? 480 : 400
  let d = far ? -90 : -110
  let craned = false

  while (d < end) {
    const t = Math.max(0, (d + 110) / (end + 110))
    const sc = far ? 1.05 - t * 0.5 : 1 - t * 0.68
    const roll = rand()

    if (!far && !craned && d > 150 && roll < 0.3) {
      // A crane: lattice mast, jib reaching inward, a hanging hook.
      craned = true
      const mx = X(d, 10)
      const top = B - 250 * sc - 70
      line += `M${r1(mx)} ${B}V${r1(top)}M${r1(mx + 10)} ${B}V${r1(top)}`
      for (let y = B; y > top + 14; y -= 16) line += `M${r1(mx)} ${r1(y)}L${r1(mx + 10)} ${r1(y - 16)}`
      const jx = mx + 5
      line += `M${r1(jx - 50 * dir)} ${r1(top)}H${r1(jx + 150 * dir)}M${r1(jx)} ${r1(top - 22)}L${r1(jx + 150 * dir)} ${r1(top)}M${r1(jx)} ${r1(top - 22)}L${r1(jx - 50 * dir)} ${r1(top)}`
      line += `M${r1(jx + 112 * dir)} ${r1(top)}V${r1(top + 70)}`
      body += box(jx - 58 * dir - (dir > 0 ? 0 : 14), top - 2, 14, 10) + box(jx + 108 * dir - 4, top + 70, 8, 7) + box(mx - 4, top - 24, 18, 24)
      d += 26
      continue
    }

    if (roll < 0.17) {
      // A domed hall with two slender spires.
      const w = rr(46, 70) * (0.7 + sc * 0.3)
      const bh = rr(32, 54) * sc + 14
      const x = X(d + 8, w)
      const top = B - bh
      const r = w * 0.34
      const cx = x + w / 2
      body += box(x, top, w, bh) + box(cx - r * 0.8, top - 8, r * 1.6, 9)
      body += `M${r1(cx - r)} ${r1(top - 6)}a${r1(r)} ${r1(r * 1.1)} 0 0 1 ${r1(2 * r)} 0z` + box(cx - 1, top - 6 - r * 1.1 - 12, 2, 13)
      for (const sx of [x - 4, x + w - 4]) {
        const sh = bh + r * 1.6 + 30 * sc
        body += box(sx, B - sh, 8, sh) + box(sx - 3, B - sh * 0.78, 14, 4) + `M${r1(sx)} ${r1(B - sh)}L${r1(sx + 4)} ${r1(B - sh - 18)}L${r1(sx + 8)} ${r1(B - sh)}z`
      }
      d += w + 16
    } else if (roll < 0.27) {
      // A lone spire.
      const h = rr(170, 240) * sc + 20
      const x = X(d, 10)
      body += box(x, B - h, 10, h) + box(x - 4, B - h * 0.74, 18, 5) + box(x - 2, B - h * 0.9, 14, 4) + `M${r1(x)} ${r1(B - h)}L${r1(x + 5)} ${r1(B - h - 24)}L${r1(x + 10)} ${r1(B - h)}z`
      d += 14
    } else if (roll < 0.42) {
      const w = rr(30, 66)
      const h = rr(34, 80) * sc + 10
      body += box(X(d, w), B - h, w, h)
      d += w + rr(-6, 2)
    } else {
      // A tower with one of a few tops.
      const w = rr(20, 44)
      const h = rr(110, 290) * sc + 30
      const x = X(d, w)
      const top = B - h
      const kind = ri(0, 4)
      if (kind === 1) {
        body += box(x, top, w, h) + box(x + w * 0.2, top - h * 0.1, w * 0.6, h * 0.1 + 1)
        line += `M${r1(x + w / 2)} ${r1(top - h * 0.1)}v${r1(-30 * sc - 12)}`
      } else if (kind === 2) {
        const s = rr(14, 34)
        body += side === 'L'
          ? `M${r1(x)} ${B}V${r1(top + s)}L${r1(x + w)} ${r1(top)}V${B}z`
          : `M${r1(x)} ${B}V${r1(top)}L${r1(x + w)} ${r1(top + s)}V${B}z`
      } else if (kind === 3) {
        body += box(x, top, w, h) + `M${r1(x)} ${r1(top + 1)}a${r1(w / 2)} ${r1(w / 2.4)} 0 0 1 ${r1(w)} 0z`
      } else {
        body += box(x, top, w, h)
      }
      if (!far && w > 22) {
        for (let wy = top + 12; wy < B - 10; wy += 11) {
          for (let wx = x + 4; wx < x + w - 6; wx += 7) {
            if (rand() < 0.12) win[ri(0, 2)] += box(wx, wy, 3, 4)
          }
        }
      }
      d += w + rr(-5, 3)
    }
  }

  return { body, line, win }
}

// A palm on the near shore.
function palm(px, py, h, lean) {
  const tx = px + lean
  const ty = py - h
  let leaves = ''
  const n = 8
  for (let i = 0; i < n; i++) {
    const a = (-175 + (i * 170) / (n - 1) + rr(-8, 8)) * (Math.PI / 180)
    const L = rr(52, 78) * (h / 240 + 0.3)
    const droop = Math.abs(Math.cos(a)) * L * 0.55
    const ex = tx + Math.cos(a) * L
    const ey = ty + Math.sin(a) * L * 0.75 + droop
    const mx = (tx + ex) / 2
    const my = (ty + ey) / 2 - L * 0.22
    const nx = -(ey - ty) / L
    const ny = (ex - tx) / L
    leaves += `M${r1(tx)} ${r1(ty)}Q${r1(mx + nx * 7)} ${r1(my + ny * 7)} ${r1(ex)} ${r1(ey)}Q${r1(mx - nx * 5)} ${r1(my - ny * 5)} ${r1(tx)} ${r1(ty)}z`
  }
  const trunk = smoothPath([[px, py], [px + lean * 0.15, py - h * 0.5], [tx, ty]])

  return `<path class="tr" d="${trunk}"/><g class="pf"><path class="pl" d="${leaves}"/><circle class="pl" cx="${r1(tx)}" cy="${r1(ty + 2)}" r="5"/></g>`
}

function shore(side) {
  const m = side === 'L' ? x => x : x => 1600 - x
  const pts = side === 'L'
    ? [[40, 846, 250, 22], [150, 852, 205, -14], [250, 866, 160, 18]]
    : [[50, 846, 235, -20], [160, 853, 190, 16], [265, 870, 150, -12]]
  let s = `<path class="fg" d="M${m(-140)} 1000V838C${m(40)} 838 ${m(230)} 856 ${m(400)} 1000Z"/>`
  s += `<path class="rl" d="M${m(-140)} 822C${m(40)} 822 ${m(230)} 840 ${m(392)} 984"/>`
  for (let x = -100; x < 380; x += 34) {
    const yb = 838 + Math.max(0, (x - 40) * 0.12) + (x > 230 ? (x - 230) * 0.6 : 0)
    s += `<line class="rl" x1="${m(x)}" y1="${r1(yb)}" x2="${m(x)}" y2="${r1(yb - 16)}"/>`
  }
  for (const [x, y, h, lean] of pts) s += palm(m(x), y, h, lean)

  return s
}

// The sea: wave lines whose stroke fades in the middle, and the sun's glitter path.
let waves = ''
for (let i = 0; i < 11; i++) {
  const y = HZ + 14 + i * i * 2.1 + i * 6
  const amp = 1.5 + i * 0.35
  const pts = []
  const ph = rr(0, 6)
  for (let x = -60; x <= 1660; x += 130) pts.push([x, y + Math.sin(x / 110 + ph) * amp])
  waves += `<path class="wv w${i % 2}" stroke="url(#wg)" d="${smoothPath(pts)}"/>`
}

const glit = ['', '', '']
for (let y = HZ + 8; y < 990; y += rr(7, 13)) {
  const k = (y - HZ) / (1000 - HZ)
  const half = 30 + k * 150
  const cx = SUN[0] + k * 40
  for (let j = 0; j < 2 + k * 4; j++) {
    const len = rr(8, 26) * (0.6 + k)
    glit[ri(0, 2)] += box(cx + rr(-half, half) * rr(0.3, 1), y, len, 1.6 + k * 1.6)
  }
}
let refl = ''
for (let i = 0; i < 36; i++) {
  const x = rand() < 0.5 ? rr(10, 380) : rr(1220, 1590)
  refl += box(x, HZ + rr(6, 60), 2, rr(6, 20))
}

// Soft cloud streaks at the sides, two thin bands across the sun.
let clouds = ''
const cl = [[180, 470, 230, 9], [330, 560, 170, 6], [90, 610, 260, 8], [1210, 440, 200, 7], [1470, 520, 230, 9], [1180, 330, 150, 5], [260, 330, 160, 5]]
cl.forEach(([x, y, rx, ry], i) => {
  clouds += `<ellipse class="cs c${i % 3}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`
})

let stars = ''
for (let i = 0; i < 34; i++) stars += `<circle class="st s${i % 3}" cx="${r1(rr(20, 1580))}" cy="${r1(rr(14, 250))}" r="${rand() < 0.2 ? 1.6 : 1}"/>`

// Diamond kites with bowed tails.
const KITES = [
  [210, 150, 1, 0, -12, 1], [470, 96, 0.62, 1, 8, 0], [760, 54, 0.46, 2, -6, 0],
  [1010, 110, 0.58, 3, 10, 0], [1250, 66, 0.82, 4, -8, -1], [1455, 210, 0.95, 0, 14, -1],
  [330, 232, 0.5, 2, 6, 1],
]
let kites = ''
KITES.forEach(([x, y, s, c, tilt, str], i) => {
  const tail = smoothPath([[0, 40], [7, 68], [-6, 98], [6, 128], [-4, 158], [3, 184]])
  let bows = ''
  for (const [bx, by] of [[3, 62], [-2, 98], [2, 130], [-1, 160]]) bows += `M${bx - 7} ${by - 4}L${bx} ${by}L${bx - 7} ${by + 4}zM${bx + 7} ${by - 4}L${bx} ${by}L${bx + 7} ${by + 4}z`
  const string = str ? `<path class="ks" d="M0 6Q${-60 * str} 140 ${-150 * str} 330"/>` : ''
  kites +=
    `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${s})"><g class="kb q${i % 5}">` +
    string +
    `<g class="tl q${(i + 2) % 5}"><path class="tt" d="${tail}"/><path class="kc${c}" d="${bows}"/></g>` +
    `<path class="kc${c}" d="M0 -32L24 -6L0 42L-24 -6Z"/><path class="kh" d="M0 -32L24 -6L0 42Z"/>` +
    `<path class="kp" d="M0 -32V42M-24 -6H24"/><circle class="kc${(c + 2) % 5}" cx="0" cy="-6" r="4"/>` +
    '</g></g>'
})

// Birds gliding past the glow, and a far flock on the left.
let birds = ''
const flock = (fx, fy, n, sc, cls) => {
  let s = `<g class="bd ${cls}"><g transform="translate(${fx} ${fy}) scale(${sc})">`
  for (let i = 0; i < n; i++) {
    const bx = i * 26 + rr(-6, 6)
    const by = Math.abs(i - (n - 1) / 2) * 12 + rr(-4, 4)
    s += `<path class="bi f${i % 3}" d="M${r1(bx - 10)} ${r1(by)}Q${r1(bx - 5)} ${r1(by - 6)} ${r1(bx)} ${r1(by)}Q${r1(bx + 5)} ${r1(by - 6)} ${r1(bx + 10)} ${r1(by)}"/>`
  }
  return `${s}</g></g>`
}
birds += flock(1180, 400, 5, 1, 'b0') + flock(1400, 470, 3, 0.8, 'b1') + flock(120, 290, 4, 0.7, 'b2')

const left = city('L', false)
const right = city('R', false)
const leftFar = city('L', true)
const rightFar = city('R', true)
const winPaths = (w, side) => w.map((p, i) => (p ? `<path class="wl l${i}" d="${p}"/>` : '')).join('')

export default {
  id: 'karachi-sunset',
  name: 'Karachi Sunset',
  alt: 'A low sun sets over the Arabian Sea beside a coastal city skyline while kites float high above',
  colors: {
    dark: {
      k0: '#1a1119', k1: '#3a1838', k2: '#7a2a4c', k3: '#c2503f', k4: '#f08a47',
      e0: '#3a1d36', e1: '#24152a', e2: '#170f1c',
      sun1: '#fff1c4', sun2: '#ffa24a', glow: '#ff8a4a', ring: '#ffb35c',
      far: '#4a2140', near: '#1d0f1f', fg: '#130a15', palm: '#120914', line: '#2c1530',
      win: '#ffc06a', wave: '#ffb37a', glit: '#ffd08a', cloud: '#e0647a', band: '#5e2347', star: '#ffe6d0', bird: '#2a1226',
      kA: '#ffb02e', kB: '#ff5f57', kC: '#e2449a', kD: '#36c2b0', kE: '#9a7bff', spar: '#2b1424', kstr: '#ffd9c4',
    },
    light: {
      k0: '#f4ebe3', k1: '#f6e9df', k2: '#f8e2cf', k3: '#f8d4b0', k4: '#f6c495',
      e0: '#efdcd0', e1: '#ead7cd', e2: '#e6d4cc',
      sun1: '#fffbea', sun2: '#ffd98a', glow: '#ffbb5c', ring: '#ffd27a',
      far: '#d2b8b6', near: '#9c7c88', fg: '#8a6b78', palm: '#6e5263', line: '#9c7c88',
      win: '#f7e7d2', wave: '#b78f86', glit: '#fff6dc', cloud: '#ffffff', band: '#f3c7a7', star: '#f4ebe3', bird: '#6e5263',
      kA: '#e8901a', kB: '#e2453e', kC: '#c42e80', kD: '#1f9c8c', kE: '#7356e0', spar: '#4a3040', kstr: '#7a5a68',
    },
  },
  base: `
.wg0{stop-opacity:.5}.wg1{stop-opacity:.07}
.sg0{stop-opacity:.55}.sg1{stop-opacity:.16}.sg2{stop-opacity:0}
.ring{opacity:.08}.r2{opacity:.06}.r3{opacity:.045}
.hz{opacity:.35}.far{opacity:.82}
.cr{fill:none;stroke-width:1.6}.an{fill:none;stroke-width:2}
.wl{opacity:.75}
.wv{fill:none;stroke-width:1.4;stroke-linecap:round}
.gx{opacity:.6}.rf{opacity:.22}
.cs{opacity:.2}.cb{opacity:.75}
.st{opacity:.5}
.tr{fill:none;stroke-width:6;stroke-linecap:round}
.rl{fill:none;stroke-width:1.8}
.bi{fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.kh{opacity:.22}.kp{fill:none;stroke-width:1.6}.tt{fill:none;stroke-width:1.6}
.ks{fill:none;stroke-width:1;opacity:.28}
@media (max-width: 1100px){.kt{opacity:.75}}`,
  paint: c => `
.k0{stop-color:${c.k0}}.k1{stop-color:${c.k1}}.k2{stop-color:${c.k2}}.k3{stop-color:${c.k3}}.k4{stop-color:${c.k4}}
.e0{stop-color:${c.e0}}.e1{stop-color:${c.e1}}.e2{stop-color:${c.e2}}
.sd0{stop-color:${c.sun1}}.sd1{stop-color:${c.sun2}}
.sg0,.sg1,.sg2{stop-color:${c.glow}}.wg0,.wg1{stop-color:${c.wave}}
.ring{fill:${c.ring}}.hz{fill:${c.glit}}
.far{fill:${c.far}}.near{fill:${c.near}}.cr{stroke:${c.near}}.an{stroke:${c.near}}
.fg{fill:${c.fg}}.tr{stroke:${c.palm}}.pl{fill:${c.palm}}.rl{stroke:${c.line}}
.wl{fill:${c.win}}.gx{fill:${c.glit}}.rf{fill:${c.win}}
.cs{fill:${c.cloud}}.cb{fill:${c.band}}.st{fill:${c.star}}.bi{stroke:${c.bird}}
.kc0{fill:${c.kA}}.kc1{fill:${c.kB}}.kc2{fill:${c.kC}}.kc3{fill:${c.kD}}.kc4{fill:${c.kE}}
.kh{fill:${c.spar}}.kp{stroke:${c.spar}}.tt{stroke:${c.spar}}.ks{stroke:${c.kstr}}`,
  motion: t => `
.kb{transform-box:fill-box;transform-origin:50% 20%;animation:kb ${t(11)} ease-in-out infinite}
.tl{transform-box:fill-box;transform-origin:50% 0;animation:tl ${t(6)} ease-in-out infinite}
.q1{animation-duration:${t(13)};animation-delay:${t(-4)}}.q2{animation-duration:${t(9.5)};animation-delay:${t(-7)}}
.q3{animation-duration:${t(14)};animation-delay:${t(-2)}}.q4{animation-duration:${t(12)};animation-delay:${t(-9)}}
.tl.q1{animation-duration:${t(7)}}.tl.q2{animation-duration:${t(5.5)}}.tl.q3{animation-duration:${t(8)}}.tl.q4{animation-duration:${t(6.5)}}
.bd{animation:bd ${t(46)} ease-in-out infinite alternate}.b1{animation-duration:${t(38)};animation-delay:${t(-12)}}.b2{animation-duration:${t(54)};animation-delay:${t(-30)}}
.bi{transform-box:fill-box;transform-origin:50% 100%;animation:fl ${t(4)} ease-in-out infinite}.f1{animation-delay:${t(-1.3)}}.f2{animation-delay:${t(-2.6)}}
.ring{transform-box:fill-box;transform-origin:center;animation:rg ${t(12)} ease-in-out infinite}.r2{animation-delay:${t(-4)}}.r3{animation-delay:${t(-8)}}
.gx{animation:gx ${t(5)} ease-in-out infinite}.g1{animation-delay:${t(-1.7)}}.g2{animation-delay:${t(-3.4)}}
.wv{animation:wv ${t(16)} ease-in-out infinite alternate}.w1{animation-duration:${t(21)};animation-delay:${t(-7)}}
.cs{animation:cs ${t(50)} ease-in-out infinite alternate}.c1{animation-duration:${t(64)};animation-delay:${t(-20)}}.c2{animation-duration:${t(42)};animation-delay:${t(-33)}}
.wl{animation:wl ${t(9)} ease-in-out infinite}.l1{animation-delay:${t(-3)}}.l2{animation-delay:${t(-6)}}
.st{animation:st ${t(7)} ease-in-out infinite}.s1{animation-delay:${t(-2.3)}}.s2{animation-delay:${t(-4.6)}}
.pf{transform-box:fill-box;transform-origin:50% 40%;animation:pf ${t(10)} ease-in-out infinite}
@keyframes kb{0%,100%{transform:translate(0,0) rotate(-4deg)}35%{transform:translate(7px,-12px) rotate(3deg)}70%{transform:translate(-5px,-4px) rotate(6deg)}}
@keyframes tl{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(8deg)}}
@keyframes bd{from{transform:translate(0,0)}to{transform:translate(-150px,-26px)}}
@keyframes fl{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.55)}}
@keyframes rg{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@keyframes gx{0%,100%{opacity:.25}50%{opacity:.8}}
@keyframes wv{from{transform:translateX(-18px)}to{transform:translateX(18px)}}
@keyframes cs{from{transform:translateX(-30px)}to{transform:translateX(30px)}}
@keyframes wl{0%,100%{opacity:.75}50%{opacity:.35}}
@keyframes st{0%,100%{opacity:.5}50%{opacity:.15}}
@keyframes pf{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2.5deg)}}`,
  defs:
    `<linearGradient id="ky" x1="0" y1="0" x2="0" y2="1">${stops([[0, 'k0'], [0.3, 'k1'], [0.56, 'k2'], [0.66, 'k3'], [0.73, 'k4'], [0.731, 'e0'], [0.85, 'e1'], [1, 'e2']])}</linearGradient>` +
    `<radialGradient id="sd" cx=".45" cy=".4" r=".6">${stops([[0, 'sd0'], [1, 'sd1']])}</radialGradient>` +
    `<radialGradient id="sg">${stops([[0, 'sg0'], [0.35, 'sg1'], [1, 'sg2']])}</radialGradient>` +
    `<linearGradient id="wg" x1="0" y1="0" x2="1600" y2="0" gradientUnits="userSpaceOnUse">${stops([[0, 'wg0'], [0.28, 'wg1'], [0.72, 'wg1'], [1, 'wg0']])}</linearGradient>`,
  ground:
    '<rect width="1600" height="1000" fill="url(#ky)"/>',
  art:
    stars +
    `<g class="R"><ellipse cx="${SUN[0]}" cy="${SUN[1] + 30}" rx="560" ry="440" fill="url(#sg)"/>` +
    `<circle class="ring" cx="${SUN[0]}" cy="${SUN[1]}" r="128"/><circle class="ring r2" cx="${SUN[0]}" cy="${SUN[1]}" r="168"/><circle class="ring r3" cx="${SUN[0]}" cy="${SUN[1]}" r="218"/>` +
    `<circle cx="${SUN[0]}" cy="${SUN[1]}" r="96" fill="url(#sd)"/>` +
    `<ellipse class="cb" cx="${SUN[0] + 20}" cy="${SUN[1] - 8}" rx="150" ry="5"/><ellipse class="cb" cx="${SUN[0] - 30}" cy="${SUN[1] + 38}" rx="190" ry="7"/></g>` +
    clouds +
    `<rect class="hz" x="0" y="${HZ - 1}" width="1600" height="2"/>` +
    waves +
    `<g class="R">${glit.map((p, i) => `<path class="gx g${i}" d="${p}"/>`).join('')}</g>` +
    `<path class="rf" d="${refl}"/>` +
    `<g class="L"><path class="far" d="${leftFar.body}"/><path class="near" d="${left.body}"/><path class="cr" d="${left.line}"/>${winPaths(left.win)}${shore('L')}</g>` +
    `<g class="R"><path class="far" d="${rightFar.body}"/><path class="near" d="${right.body}"/><path class="cr" d="${right.line}"/>${winPaths(right.win)}${shore('R')}</g>` +
    birds +
    `<g class="kt">${kites}</g>`,
}
