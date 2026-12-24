// Turns a picture's pixels into vector art for a backdrop. No DOM: it runs
// in a Web Worker in the Studio and in node for the tests.
//
// Claude's engine draws only vector art, so a photo becomes an illustration:
//   poster    color layers, traced to smooth shapes
//   halftone  dots on a grid, sized by how dark each spot is
//   mosaic    a low-poly mesh of flat triangles
//
// traceImage always returns SVG within its budget: when the drawing comes
// out too long, it lowers the detail (then the colors) and tries again.

export const VIEW_W = 1600
export const VIEW_H = 1000
export const STYLES = ['poster', 'halftone', 'mosaic']
/** Budgets that leave room for the desktop app's rewrite (see look.md). */
export const BUDGETS = { poster: 95000, halftone: 95000, mosaic: 90000 }

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function hex2(v) {
  return clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')
}
export function toHex([r, g, b]) {
  return `#${hex2(r)}${hex2(g)}${hex2(b)}`
}

function lum([r, g, b]) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** A seeded random source, so the same picture traces the same way. */
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Crops the picture to the backdrop's 16:10 shape and samples it to w×h
 * RGB floats. `crop` is where the window sits along the axis that has room,
 * 0 to 1 for each of x and y.
 */
export function sample(image, w, h, crop = { x: 0.5, y: 0.5 }) {
  const { width, height, data } = image
  const target = VIEW_W / VIEW_H
  let cw = width
  let ch = height
  if (width / height > target) cw = height * target
  else ch = width / target
  const x0 = (width - cw) * clamp(crop.x ?? 0.5, 0, 1)
  const y0 = (height - ch) * clamp(crop.y ?? 0.5, 0, 1)
  const out = new Float32Array(w * h * 3)
  const sx = cw / w
  const sy = ch / h

  // Box-average every source pixel that falls in each cell.
  for (let y = 0; y < h; y++) {
    const ya = Math.floor(y0 + y * sy)
    const yb = Math.max(ya + 1, Math.floor(y0 + (y + 1) * sy))
    for (let x = 0; x < w; x++) {
      const xa = Math.floor(x0 + x * sx)
      const xb = Math.max(xa + 1, Math.floor(x0 + (x + 1) * sx))
      let r = 0
      let g = 0
      let b = 0
      let n = 0
      for (let yy = ya; yy < yb && yy < height; yy++) {
        for (let xx = xa; xx < xb && xx < width; xx++) {
          const i = (yy * width + xx) * 4
          const a = data[i + 3] / 255
          // Transparent parts read as black.
          r += data[i] * a
          g += data[i + 1] * a
          b += data[i + 2] * a
          n++
        }
      }
      const o = (y * w + x) * 3
      out[o] = n ? r / n : 0
      out[o + 1] = n ? g / n : 0
      out[o + 2] = n ? b / n : 0
    }
  }

  return out
}

/** Softens the sampled picture: `passes` rounds of a 3×3 box blur. */
export function soften(px, w, h, passes) {
  let src = px
  for (let p = 0; p < passes; p++) {
    const dst = new Float32Array(src.length)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0
        let g = 0
        let b = 0
        let n = 0
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy
          if (yy < 0 || yy >= h) continue
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx
            if (xx < 0 || xx >= w) continue
            const i = (yy * w + xx) * 3
            r += src[i]
            g += src[i + 1]
            b += src[i + 2]
            n++
          }
        }
        const o = (y * w + x) * 3
        dst[o] = r / n
        dst[o + 1] = g / n
        dst[o + 2] = b / n
      }
    }
    src = dst
  }

  return src
}

/**
 * k-means color quantization. Returns { palette: [[r,g,b]...] sorted dark to
 * light, labels: Uint8Array } over the n pixels of px.
 */
export function quantize(px, k, iterations = 8) {
  const n = px.length / 3
  k = clamp(Math.round(k), 1, 16)
  // Start from luminance quantiles: stable and spread out.
  const order = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => lum([px[a * 3], px[a * 3 + 1], px[a * 3 + 2]]) - lum([px[b * 3], px[b * 3 + 1], px[b * 3 + 2]]),
  )
  let centers = []
  for (let c = 0; c < k; c++) {
    const i = order[Math.min(n - 1, Math.floor(((c + 0.5) / k) * n))]
    centers.push([px[i * 3], px[i * 3 + 1], px[i * 3 + 2]])
  }
  const labels = new Uint8Array(n)

  for (let it = 0; it < iterations; it++) {
    const sums = centers.map(() => [0, 0, 0, 0])
    for (let i = 0; i < n; i++) {
      const r = px[i * 3]
      const g = px[i * 3 + 1]
      const b = px[i * 3 + 2]
      let best = 0
      let bestD = Infinity
      for (let c = 0; c < centers.length; c++) {
        const cc = centers[c]
        const d = (r - cc[0]) ** 2 * 0.3 + (g - cc[1]) ** 2 * 0.59 + (b - cc[2]) ** 2 * 0.11
        if (d < bestD) {
          bestD = d
          best = c
        }
      }
      labels[i] = best
      const s = sums[best]
      s[0] += r
      s[1] += g
      s[2] += b
      s[3]++
    }
    centers = centers.map((c, i) => (sums[i][3] ? [sums[i][0] / sums[i][3], sums[i][1] / sums[i][3], sums[i][2] / sums[i][3]] : c))
  }

  // Drop empty or duplicate centers, sort dark to light, relabel.
  const counts = new Array(centers.length).fill(0)
  for (let i = 0; i < n; i++) counts[labels[i]]++
  const keep = []
  centers.forEach((c, i) => {
    if (counts[i] === 0) return
    if (keep.some(j => toHex(centers[j]) === toHex(c))) return
    keep.push(i)
  })
  keep.sort((a, b) => lum(centers[a]) - lum(centers[b]))
  const palette = keep.map(i => centers[i].map(Math.round))
  const remap = new Uint8Array(centers.length)
  centers.forEach((c, i) => {
    let best = 0
    let bestD = Infinity
    palette.forEach((p, j) => {
      const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2
      if (d < bestD) {
        bestD = d
        best = j
      }
    })
    remap[i] = best
  })
  for (let i = 0; i < n; i++) labels[i] = remap[labels[i]]

  return { palette, labels }
}

/** The main colors of a picture, as hex, for "pull colors from my image". */
export function extractPalette(image, count = 6) {
  const w = 64
  const h = 40
  const px = sample(image, w, h)
  const { palette, labels } = quantize(px, count, 10)
  const counts = new Array(palette.length).fill(0)
  for (const l of labels) counts[l]++

  return palette
    .map((c, i) => ({ hex: toHex(c), n: counts[i] }))
    .sort((a, b) => b.n - a.n)
    .map(c => c.hex)
}

function dimColor(c, dim) {
  const k = 1 - clamp(dim, 0, 0.9)
  return [c[0] * k, c[1] * k, c[2] * k]
}

/** Removes isolated specks: each label becomes the most common in its 3×3. */
function majority(labels, w, h, k) {
  const out = new Uint8Array(labels.length)
  const counts = new Uint16Array(k)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      counts.fill(0)
      for (let dy = -1; dy <= 1; dy++) {
        const yy = clamp(y + dy, 0, h - 1)
        for (let dx = -1; dx <= 1; dx++) counts[labels[yy * w + clamp(x + dx, 0, w - 1)]]++
      }
      const own = labels[y * w + x]
      let best = own
      for (let c = 0; c < k; c++) if (counts[c] > counts[best]) best = c
      out[y * w + x] = counts[own] >= 3 ? own : best
    }
  }

  return out
}

/**
 * Traces the outlines of a binary mask along pixel edges. Returns loops of
 * [x, y] corner points: outer edges run clockwise, holes the other way.
 */
export function traceMask(mask, w, h) {
  const W = w + 1
  const out = new Map() // vertex -> outgoing edge targets
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1
  const add = (x1, y1, x2, y2) => {
    const key = y1 * W + x1
    const list = out.get(key)
    const edge = y2 * W + x2
    if (list) list.push(edge)
    else out.set(key, [edge])
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue
      if (!inside(x, y - 1)) add(x, y, x + 1, y)
      if (!inside(x + 1, y)) add(x + 1, y, x + 1, y + 1)
      if (!inside(x, y + 1)) add(x + 1, y + 1, x, y + 1)
      if (!inside(x - 1, y)) add(x, y + 1, x, y)
    }
  }

  const loops = []
  for (const [startKey, list] of out) {
    while (list.length > 0) {
      const loop = []
      let from = startKey
      let to = list.pop()
      let dir = [(to % W) - (from % W), Math.floor(to / W) - Math.floor(from / W)]
      loop.push([from % W, Math.floor(from / W)])
      let guard = 0
      while (to !== startKey && guard++ < 1e6) {
        loop.push([to % W, Math.floor(to / W)])
        const next = out.get(to)
        if (!next || next.length === 0) break
        let pickIndex = 0
        if (next.length > 1) {
          // At a pinch point, turn right, which keeps diagonal pixels apart.
          const right = [-dir[1], dir[0]]
          const found = next.findIndex(e => (e % W) - (to % W) === right[0] && Math.floor(e / W) - Math.floor(to / W) === right[1])
          if (found >= 0) pickIndex = found
        }
        const nxt = next.splice(pickIndex, 1)[0]
        dir = [(nxt % W) - (to % W), Math.floor(nxt / W) - Math.floor(to / W)]
        from = to
        to = nxt
      }
      if (loop.length >= 4) loops.push(loop)
    }
  }

  return loops
}

function polygonArea(points) {
  let a = 0
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) a += points[j][0] * points[i][1] - points[i][0] * points[j][1]
  return a / 2
}

/** Ramer–Douglas–Peucker on a closed loop. */
export function simplify(points, epsilon) {
  if (points.length < 5) return points
  const rdp = (pts, first, last, keep) => {
    let maxD = 0
    let index = -1
    const [ax, ay] = pts[first]
    const [bx, by] = pts[last]
    const dx = bx - ax
    const dy = by - ay
    const len = Math.hypot(dx, dy) || 1
    for (let i = first + 1; i < last; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len
      if (d > maxD) {
        maxD = d
        index = i
      }
    }
    if (maxD > epsilon && index > 0) {
      rdp(pts, first, index, keep)
      keep[index] = true
      rdp(pts, index, last, keep)
    }
  }
  // Split the loop at its farthest point from the start, then simplify both halves.
  let far = 0
  let farD = -1
  for (let i = 1; i < points.length; i++) {
    const d = (points[i][0] - points[0][0]) ** 2 + (points[i][1] - points[0][1]) ** 2
    if (d > farD) {
      farD = d
      far = i
    }
  }
  const pts = [...points, points[0]]
  const keep = new Array(pts.length).fill(false)
  keep[0] = true
  keep[far] = true
  keep[pts.length - 1] = true
  rdp(pts, 0, far, keep)
  rdp(pts, far, pts.length - 1, keep)
  const out = pts.filter((_, i) => keep[i])
  out.pop()

  return out.length >= 3 ? out : points
}

/** A closed loop as a smooth path: quadratic curves through edge midpoints, relative and rounded. */
export function smoothLoop(points, scale) {
  const n = points.length
  const P = points.map(([x, y]) => [Math.round(x * scale), Math.round(y * scale)])
  const mid = i => {
    const a = P[(i + n) % n]
    const b = P[(i + 1) % n]
    return [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)]
  }
  let [cx, cy] = mid(n - 1)
  let d = `M${cx} ${cy}`
  for (let i = 0; i < n; i++) {
    const [px, py] = P[i]
    const [mx, my] = mid(i)
    d += `q${px - cx} ${py - cy} ${mx - cx} ${my - cy}`
    cx = mx
    cy = my
  }

  return `${d}z`
}

function svgOpen() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" preserveAspectRatio="xMidYMid slice">`
}

function gridFor(detail, base, step) {
  const w = Math.round(base + clamp(detail, 1, 10) * step)
  return { w, h: Math.max(4, Math.round((w * VIEW_H) / VIEW_W)) }
}

function poster(px, w, h, k, dim, detail) {
  const { palette, labels: raw } = quantize(px, k)
  const labels = majority(raw, w, h, palette.length)
  const scale = VIEW_W / w
  const epsilon = 0.55 + (10 - detail) * 0.12
  const minArea = 1.5 + (10 - detail) * 0.5
  const colors = palette.map(c => toHex(dimColor(c, dim)))
  let body = `<rect width="${VIEW_W}" height="${VIEW_H}" fill="${colors[0]}"/>`
  const mask = new Uint8Array(w * h)

  // Stacked layers, dark to light: each layer holds its color and every lighter one, so no seams show.
  for (let c = 1; c < palette.length; c++) {
    for (let i = 0; i < labels.length; i++) mask[i] = labels[i] >= c ? 1 : 0
    const loops = traceMask(mask, w, h)
    let d = ''
    for (const loop of loops) {
      if (Math.abs(polygonArea(loop)) < minArea) continue
      const simple = simplify(loop, epsilon)
      if (simple.length >= 3) d += smoothLoop(simple, scale)
    }
    if (d) body += `<path fill="${colors[c]}" fill-rule="evenodd" d="${d}"/>`
  }

  return { body, palette: colors }
}

function halftone(px, w, h, k, dim) {
  const { palette, labels } = quantize(px, Math.max(2, k))
  const colors = palette.map(c => toHex(dimColor(c, dim)))
  const cell = VIEW_W / w
  const maxR = cell * 0.62
  // Dots on the darkest color: brighter spots draw larger dots. A dot is a
  // round-capped stroke of almost no length, so one path holds a whole size of
  // one color, far shorter than a circle each.
  const SIZES = 6
  const groups = colors.map(() => Array.from({ length: SIZES }, () => ({ d: '', x: 0, y: 0 })))
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const l = lum([px[i * 3], px[i * 3 + 1], px[i * 3 + 2]]) / 255
      const size = Math.min(SIZES - 1, Math.floor(Math.sqrt(clamp(l, 0, 1)) * SIZES))
      if (labels[i] === 0) continue
      const cx = Math.round((x + 0.5 + (y % 2 ? 0.5 : 0)) * cell)
      const cy = Math.round((y + 0.5) * cell)
      const g = groups[labels[i]][size]
      g.d += `m${cx - g.x} ${cy - g.y}h1`
      g.x = cx + 1
      g.y = cy
    }
  }
  let body = `<rect width="${VIEW_W}" height="${VIEW_H}" fill="${colors[0]}"/>`
  groups.forEach((sizes, c) => {
    sizes.forEach((g, s) => {
      if (!g.d) return
      const width = Math.round(((maxR * 2 * (s + 1)) / SIZES) * 10) / 10
      body += `<path fill="none" stroke="${colors[c]}" stroke-width="${width}" stroke-linecap="round" d="${g.d}"/>`
    })
  })

  return { body, palette: colors }
}

function mosaic(px, w, h, k, dim, detail) {
  // A jittered grid split into triangles; each takes the color at its middle.
  const cols = Math.max(6, Math.round(w / 2))
  const rows = Math.max(4, Math.round(h / 2))
  const rand = seeded(7 + detail)
  const pts = []
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= cols; x++) {
      const edgeX = x === 0 || x === cols
      const edgeY = y === 0 || y === rows
      const jx = edgeX ? 0 : (rand() - 0.5) * 0.8
      const jy = edgeY ? 0 : (rand() - 0.5) * 0.8
      pts.push([((x + jx) / cols) * VIEW_W, ((y + jy) / rows) * VIEW_H])
    }
  }
  const P = (x, y) => pts[y * (cols + 1) + x]
  const tris = []
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const a = P(x, y)
      const b = P(x + 1, y)
      const c = P(x + 1, y + 1)
      const d = P(x, y + 1)
      if ((x + y) % 2) tris.push([a, b, c], [a, c, d])
      else tris.push([a, b, d], [b, c, d])
    }
  }
  const colorAt = (vx, vy) => {
    const x = clamp(Math.floor((vx / VIEW_W) * w), 0, w - 1)
    const y = clamp(Math.floor((vy / VIEW_H) * h), 0, h - 1)
    const i = (y * w + x) * 3
    return [px[i], px[i + 1], px[i + 2]]
  }
  const samples = new Float32Array(tris.length * 3)
  tris.forEach((t, i) => {
    const c = colorAt((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3)
    samples[i * 3] = c[0]
    samples[i * 3 + 1] = c[1]
    samples[i * 3 + 2] = c[2]
  })
  const { palette, labels } = quantize(samples, k)
  const colors = palette.map(c => toHex(dimColor(c, dim)))
  const paths = colors.map(() => '')
  const R = v => Math.round(v)
  tris.forEach((t, i) => {
    paths[labels[i]] += `M${R(t[0][0])} ${R(t[0][1])}L${R(t[1][0])} ${R(t[1][1])}L${R(t[2][0])} ${R(t[2][1])}Z`
  })
  let body = ''
  paths.forEach((d, c) => {
    // A thin stroke of the same color hides hairline seams between triangles.
    if (d) body += `<path fill="${colors[c]}" stroke="${colors[c]}" stroke-width="1" stroke-linejoin="round" d="${d}"/>`
  })

  return { body, palette: colors }
}

/**
 * Traces an image.
 * @param image { width, height, data } with RGBA bytes, as ImageData holds them
 * @param options style, detail (1 to 10), colors (2 to 24), dim (0 to 0.9),
 *   softness (0 to 1), crop { x, y } (0 to 1), budget (characters)
 * @returns { svg, length, palette, detail, colors, lowered, style }
 */
export function traceImage(image, options = {}) {
  const style = STYLES.includes(options.style) ? options.style : 'poster'
  const budget = clamp(options.budget ?? BUDGETS[style], 5000, 120000)
  let detail = clamp(Math.round(options.detail ?? 6), 1, 10)
  let k = clamp(Math.round(options.colors ?? 12), 2, 24)
  const dim = clamp(options.dim ?? 0, 0, 0.9)
  const passes = Math.round(clamp(options.softness ?? 0.3, 0, 1) * 4)
  const crop = options.crop ?? { x: 0.5, y: 0.5 }
  const requested = { detail, colors: k }

  for (let attempt = 0; attempt < 40; attempt++) {
    let grid
    if (style === 'poster') grid = gridFor(detail, 60, 28)
    else if (style === 'halftone') grid = gridFor(detail, 40, 14)
    else grid = gridFor(detail, 40, 14)
    const px = soften(sample(image, grid.w, grid.h, crop), grid.w, grid.h, passes)
    let made
    if (style === 'poster') made = poster(px, grid.w, grid.h, k, dim, detail)
    else if (style === 'halftone') made = halftone(px, grid.w, grid.h, k, dim)
    else made = mosaic(px, grid.w, grid.h, k, dim, detail)
    const svg = `${svgOpen()}${made.body}</svg>`

    if (svg.length <= budget || (detail === 1 && k === 2)) {
      return {
        svg,
        length: svg.length,
        palette: made.palette,
        style,
        detail,
        colors: k,
        lowered: detail !== requested.detail || k !== requested.colors,
        fits: svg.length <= budget,
        budget,
      }
    }
    if (detail > 1) detail--
    else k--
  }

  throw new Error('Could not fit the drawing in the size budget.')
}
