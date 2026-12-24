// The tracing core on synthetic pixels: every style gives a safe drawing
// within its budget, noise forces the detail down instead of overflowing,
// and the palette finds the colors that are there.
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { BUDGETS, extractPalette, simplify, traceImage, traceMask } from '../docs/js/trace-core.js'
import { checkSvg, validateTheme, blankTheme } from '../plugin/hooks/shared/format.js'
import { buildLook } from '../plugin/hooks/shared/look.js'

function makeImage(width, height, paint) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a = 255] = paint(x, y)
      const i = (y * width + x) * 4
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
      data[i + 3] = a
    }
  }
  return { width, height, data }
}

// A sunset: sky bands, a sun, a dark hill.
const scene = makeImage(480, 300, (x, y) => {
  if ((x - 330) ** 2 + (y - 110) ** 2 < 45 ** 2) return [255, 210, 90]
  if (y > 220 - Math.sin(x / 60) * 25) return [30, 40, 60]
  if (y < 90) return [70, 40, 120]
  if (y < 160) return [220, 90, 110]
  return [250, 150, 90]
})

let seed = 1
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const noise = makeImage(400, 260, () => [rand() * 255, rand() * 255, rand() * 255])

test('every style traces to a safe drawing within budget', () => {
  for (const style of ['poster', 'halftone', 'mosaic']) {
    const result = traceImage(scene, { style, detail: 6, colors: 6 })
    const check = checkSvg(result.svg)
    assert.ok(check.ok, `${style}: ${check.errors.join(' ')}`)
    assert.ok(result.length <= BUDGETS[style], `${style}: ${result.length}`)
    assert.ok(result.fits)
    assert.ok(result.palette.length >= 2)
    assert.ok(!/<image|href|script/i.test(result.svg))
  }
})

test('noise at full detail is lowered until it fits, never overflowing', () => {
  for (const style of ['poster', 'halftone', 'mosaic']) {
    const result = traceImage(noise, { style, detail: 10, colors: 16 })
    assert.ok(result.length <= BUDGETS[style], `${style}: ${result.length} over ${BUDGETS[style]}`)
    assert.ok(checkSvg(result.svg).ok)
    if (style !== 'halftone') assert.ok(result.lowered, `${style} lowered its detail`)
  }
})

test('a smaller budget is honored', () => {
  const result = traceImage(scene, { style: 'poster', detail: 10, colors: 12, budget: 15000 })
  assert.ok(result.length <= 15000)
  assert.ok(result.lowered)
})

test('a traced drawing becomes a valid theme the plugin can apply', () => {
  const result = traceImage(scene, { style: 'poster', detail: 7, colors: 8, dim: 0.3 })
  const theme = { ...blankTheme(), id: 'traced', name: 'Traced', scene: { kind: 'svg', svg: result.svg, strength: 'medium' } }
  const checked = validateTheme(theme)
  assert.ok(checked.ok, checked.errors?.join(' '))
  const look = buildLook(checked.theme, { animate: false })
  assert.ok(look.scene.svg.length < 131072)
  assert.ok(checkSvg(look.scene.svg, { limit: 131072 }).ok)
})

test('dim darkens the colors', () => {
  const light = traceImage(scene, { style: 'poster', colors: 4, dim: 0 })
  const dark = traceImage(scene, { style: 'poster', colors: 4, dim: 0.5 })
  const sum = hex => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16)
  assert.ok(sum(dark.palette.at(-1)) < sum(light.palette.at(-1)))
})

test('crop moves the window', () => {
  const tall = makeImage(200, 400, (x, y) => (y < 200 ? [255, 0, 0] : [0, 0, 255]))
  const top = extractPalette({ ...tall }, 2)
  const a = traceImage(tall, { style: 'mosaic', colors: 2, crop: { x: 0.5, y: 0 } })
  const b = traceImage(tall, { style: 'mosaic', colors: 2, crop: { x: 0.5, y: 1 } })
  assert.notEqual(a.svg, b.svg)
  assert.ok(top.length >= 1)
})

test('the palette finds the colors that are there', () => {
  const flag = makeImage(300, 200, x => (x < 100 ? [200, 20, 30] : x < 200 ? [250, 250, 245] : [20, 90, 40]))
  const colors = extractPalette(flag, 3)
  const near = (hex, rgb) => {
    const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
    return v.every((c, i) => Math.abs(c - rgb[i]) < 30)
  }
  for (const rgb of [[200, 20, 30], [250, 250, 245], [20, 90, 40]]) {
    assert.ok(colors.some(hex => near(hex, rgb)), `found ${rgb}`)
  }
})

test('outlines: a square gives one loop, a ring gives an outer loop and a hole', () => {
  const w = 8
  const h = 8
  const square = new Uint8Array(w * h)
  for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) square[y * w + x] = 1
  const one = traceMask(square, w, h)
  assert.equal(one.length, 1)
  assert.equal(simplify(one[0], 0.5).length, 4)

  const ring = new Uint8Array(w * h)
  for (let y = 1; y < 7; y++) for (let x = 1; x < 7; x++) ring[y * w + x] = x > 2 && x < 5 && y > 2 && y < 5 ? 0 : 1
  assert.equal(traceMask(ring, w, h).length, 2)
})
