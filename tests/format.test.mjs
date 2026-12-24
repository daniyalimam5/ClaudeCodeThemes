import { test } from 'node:test'
import assert from 'node:assert/strict'

import { blankTheme, checkSvg, parseTheme, slugify, validateTheme, SVG_LIMIT } from '../plugin/hooks/shared/format.js'
import { contrastReport, fixContrast, paletteFromColor, paletteFromColors, contrast } from '../plugin/hooks/shared/color.js'
import { paintProblems } from '../plugin/hooks/shared/paint.js'

const SVG_OK =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
  '<style>.a{fill:#123456;animation:s 9s linear infinite}@keyframes s{to{opacity:.5}}</style>' +
  '<defs><linearGradient id="g"><stop offset="0" stop-color="#000000"/></linearGradient></defs>' +
  '<!-- sky --><rect width="100" height="100" fill="url(#g)"/><path class="a" d="M0 0L10 10Z"/></svg>'

const withSvg = svg => ({ ...blankTheme(), scene: { kind: 'svg', svg } })

test('the blank theme is valid and cleaned', () => {
  const result = validateTheme(blankTheme())
  assert.ok(result.ok, result.errors?.join(' '))
  assert.equal(result.theme.scene.kind, 'none')
})

test('colors must be six-digit hex', () => {
  for (const bad of ['#fff', 'red', '#12345g', '#1234567', 12, null]) {
    const theme = blankTheme()
    theme.roles.accent = bad
    const result = validateTheme(theme)
    assert.equal(result.ok, false)
    assert.match(result.errors.join(' '), /roles\.accent must be a six-digit hex/)
  }
})

test('missing fields, unknown fields and wrong versions are refused', () => {
  const t = blankTheme()
  delete t.dark.surface3
  t.extra = 1
  t.v = 2
  const result = validateTheme(t)
  assert.equal(result.ok, false)
  const text = result.errors.join(' ')
  assert.match(text, /dark\.surface3/)
  assert.match(text, /doesn't know: "extra"/)
  assert.match(text, /v must be 1/)
  assert.equal(validateTheme('nope').ok, false)
  assert.equal(validateTheme([]).ok, false)
})

test('strings are bounded and plain', () => {
  assert.equal(validateTheme({ ...blankTheme(), name: '' }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), name: 'x'.repeat(41) }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), name: '<img src=x onerror=alert(1)>' }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), description: 'bad\u0007bell' }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), id: 'Has Spaces' }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), tags: ['ok', 'NOT OK'] }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), tags: Array(9).fill('a') }).ok, false)
})

test('numbers are bounded', () => {
  assert.equal(validateTheme({ ...blankTheme(), glass: { opacity: 2 } }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), glass: { opacity: Number.NaN } }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), scene: { kind: 'builtin', id: 'aurora', speed: 9 } }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), scene: { kind: 'builtin', id: 'aurora', strength: 'max' } }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), scene: { kind: 'builtin', id: 'not-a-scene' } }).ok, false)
  assert.ok(validateTheme({ ...blankTheme(), scene: { kind: 'builtin', id: 'aurora', speed: 0.5, strength: 'low' } }).ok)
  assert.ok(validateTheme({ ...blankTheme(), scene: { kind: 'gradient', stops: ['#000000', '#ffffff'], angle: 45 } }).ok)
  assert.equal(validateTheme({ ...blankTheme(), scene: { kind: 'gradient', stops: ['#000000'] } }).ok, false)
  assert.equal(validateTheme({ ...blankTheme(), cards: 'yes' }).ok, false)
})

test('surfaces must not get darker', () => {
  const t = blankTheme()
  t.dark.surface2 = '#000000'
  assert.match(validateTheme(t).errors.join(' '), /dark\.surface2 must be as light/)
})

test('parseTheme gives a plain error for text that is not JSON', () => {
  assert.match(parseTheme('{ nope').errors[0], /isn't valid JSON/)
  assert.ok(parseTheme(JSON.stringify(blankTheme())).ok)
})

test('a clean svg passes', () => {
  const result = checkSvg(SVG_OK)
  assert.ok(result.ok, result.errors.join(' '))
  assert.ok(validateTheme(withSvg(SVG_OK)).ok)
})

test('dangerous svg is refused', () => {
  const root = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${body}</svg>`
  const cases = {
    script: root('<script>alert(1)</script>'),
    handler: root('<rect onload="alert(1)" width="1" height="1"/>'),
    href: root('<a href="https://x"><rect width="1" height="1"/></a>'),
    xlink: root('<rect xlink:href="#a" width="1" height="1"/>'),
    image: root('<image width="1" height="1"/>'),
    foreign: root('<foreignObject><div/></foreignObject>'),
    use: root('<use x="1"/>'),
    externalUrl: root('<rect fill="url(https://evil/x.svg#a)" width="1" height="1"/>'),
    dataUrl: root('<rect fill="url(data:image/png;base64,AAA)" width="1" height="1"/>'),
    styleImport: root('<style>@import "https://evil/x.css";</style>'),
    styleUrl: root('<style>.a{fill:url(https://evil/a)}</style>'),
    styleEscape: root('<style>.a{background:u\\72l(x)}</style>'),
    styleAttr: root('<rect style="fill:url(//evil)" width="1" height="1"/>'),
    unquoted: root('<rect width=1 height="1"/>'),
    cdata: root('<style><![CDATA[.a{}]]></style>'),
    doctype: '<!DOCTYPE svg><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>',
    noViewBox: '<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>',
    noNamespace: '<svg viewBox="0 0 1 1"><rect width="1" height="1"/></svg>',
    unclosed: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><g>',
    mismatched: root('<g></rect>'),
    text: root('hello'),
    comment: root('<!-- href=x -->'),
    js: root('<rect fill="javascript:alert(1)" width="1" height="1"/>'),
    twoRoots: root('') + root(''),
    notSvg: '<html></html>',
  }
  for (const [name, svg] of Object.entries(cases)) {
    const result = checkSvg(svg)
    assert.equal(result.ok, false, `${name} should be refused`)
    assert.ok(result.errors.length > 0)
    assert.equal(validateTheme(withSvg(svg)).ok, false, `${name} theme should be refused`)
  }
})

test('svg size and nesting are capped', () => {
  const big = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="${'M0 0L1 1'.repeat(SVG_LIMIT / 8)}"/></svg>`
  assert.match(checkSvg(big).errors[0], /limit is 100,000/)
  const deep = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${'<g>'.repeat(120)}${'</g>'.repeat(120)}</svg>`
  assert.match(checkSvg(deep).errors.join(' '), /nests too deeply/)
})

test('slugify makes safe ids', () => {
  assert.equal(slugify('Karachi Sunset!'), 'karachi-sunset')
  assert.equal(slugify('   '), 'my-theme')
  assert.ok(validateTheme({ ...blankTheme(), id: slugify('Ünïcode ✨ name') }).ok)
})

test('one color makes a whole palette that reads well and paints', () => {
  for (const seed of ['#ff0000', '#00aa55', '#3355ff', '#ffcc00', '#888888', '#000000', '#ffffff', '#e0115f']) {
    const p = paletteFromColor(seed)
    const theme = { ...blankTheme(), ...p }
    assert.ok(validateTheme(theme).ok, `${seed}: ${validateTheme(theme).errors?.join(' ')}`)
    assert.ok(contrastReport(theme).every(r => r.isOk), `${seed} contrast`)
    assert.deepEqual(paintProblems(theme).blocking, [], `${seed} paints`)
  }
})

test('picked colors make a palette too', () => {
  const p = paletteFromColors(['#1b2a49', '#f4d35e', '#ee964b', '#f95738', '#faf0ca'])
  const theme = { ...blankTheme(), ...p }
  assert.ok(validateTheme(theme).ok)
  assert.deepEqual(paintProblems(theme).blocking, [])
})

test('fix contrast repairs unreadable text', () => {
  const t = blankTheme()
  t.dark.textMuted = '#20232a'
  t.light.textPrimary = '#d0d0d0'
  assert.ok(contrastReport(t).some(r => !r.isOk))
  const fixed = fixContrast(t)
  assert.ok(contrastReport(fixed).every(r => r.isOk))
  assert.ok(contrast(fixed.light.textPrimary, fixed.light.surface0) >= 7)
})
