import { test } from 'node:test'
import assert from 'node:assert/strict'

import { blankTheme } from '../plugin/hooks/shared/format.js'
import {
  base64urlDecode,
  base64urlEncode,
  decodeShareCode,
  encodeShareCode,
  utf8Decode,
  utf8Encode,
} from '../plugin/hooks/shared/sharecode.js'
import agentCanvas from '../plugin/hooks/shared/themes/agent-canvas.js'

test('base64url matches node for every length and byte', () => {
  for (let n = 0; n < 70; n++) {
    const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + n * 11) & 255)
    const ours = base64urlEncode(bytes)
    assert.equal(ours, Buffer.from(bytes).toString('base64url'))
    assert.deepEqual([...base64urlDecode(ours)], [...bytes])
  }
  assert.equal(base64urlDecode('ab+c'), null)
  assert.equal(base64urlDecode('a'), null)
})

test('utf8 round trips any text', () => {
  const text = 'Karachi کراچی ✨ 𝄞 café'
  assert.deepEqual([...utf8Encode(text)], [...Buffer.from(text, 'utf8')])
  assert.equal(utf8Decode(utf8Encode(text)), text)
})

test('a theme round trips through a share code', () => {
  const theme = { ...agentCanvas, name: 'Mine ✨', description: 'Café colors', tags: ['mine'] }
  const code = encodeShareCode(theme)
  assert.ok(code.startsWith('cct1.'))
  assert.ok(code.length < 2000, `code is ${code.length} long`)
  const back = decodeShareCode(`  ${code}\n`)
  assert.ok(back.ok, back.errors?.join(' '))
  assert.equal(back.theme.name, 'Mine ✨')
  assert.deepEqual(back.theme.roles, theme.roles)
  assert.deepEqual(back.theme.scene, theme.scene)
})

test('a gradient theme travels too', () => {
  const theme = { ...blankTheme(), scene: { kind: 'gradient', stops: ['#101020', '#302050', '#103040'], angle: 135 } }
  assert.ok(decodeShareCode(encodeShareCode(theme)).ok)
})

test('a traced-image theme gets no code', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>'
  assert.equal(encodeShareCode({ ...blankTheme(), scene: { kind: 'svg', svg } }), null)
  const sneaky = 'cct1.' + Buffer.from(JSON.stringify({ ...blankTheme(), scene: { kind: 'svg', svg } })).toString('base64url')
  assert.match(decodeShareCode(sneaky).errors[0], /\.json file/)
})

test('bad codes are refused in plain words', () => {
  assert.match(decodeShareCode('hello').errors[0], /starts with "cct1."/)
  assert.match(decodeShareCode('cct1.%%%').errors[0], /damaged/)
  const code = encodeShareCode(agentCanvas)
  assert.match(decodeShareCode(code.slice(0, code.length - 30)).errors[0], /damaged or cut short/)
  const bad = 'cct1.' + Buffer.from(JSON.stringify({ ...agentCanvas, roles: { accent: 'red' } })).toString('base64url')
  const result = decodeShareCode(bad)
  assert.equal(result.ok, false)
  assert.match(result.errors.join(' '), /six-digit hex/)
  assert.match(decodeShareCode('cct1.' + 'A'.repeat(5000)).errors[0], /too long/)
})
