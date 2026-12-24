// The plugin's choices as plain data: defaults, matching, import, remove.
import { test } from 'node:test'
import assert from 'node:assert/strict'

import {
  addCustom,
  allThemes,
  classifyImport,
  currentTheme,
  defaultSettings,
  findTheme,
  listLines,
  normalizeSettings,
  randomTheme,
  readImport,
  removeCustom,
  MAX_CUSTOM,
} from '../plugin/hooks/shared/library.js'
import { THEMES } from '../plugin/hooks/shared/themes/index.js'
import { encodeShareCode } from '../plugin/hooks/shared/sharecode.js'

test('there are at least twelve built-in themes with unique ids', () => {
  assert.ok(THEMES.length >= 12)
  assert.equal(new Set(THEMES.map(t => t.id)).size, THEMES.length)
  assert.equal(new Set(THEMES.map(t => t.name)).size, THEMES.length)
})

test('a first run shows Agent Canvas', () => {
  const s = defaultSettings()
  assert.equal(currentTheme(s).id, 'agent-canvas')
  assert.equal(s.isOff, false)
  assert.deepEqual(normalizeSettings(undefined), s)
})

test('stored settings are cleaned', () => {
  const s = normalizeSettings({ themeId: 'aurora', isOff: 'yes', strength: 'loud', animate: 0, cards: 'no', custom: [{ junk: 1 }, THEMES[0]] })
  assert.equal(s.themeId, 'aurora')
  assert.equal(s.isOff, false)
  assert.equal(s.strength, null)
  assert.equal(s.animate, true)
  assert.equal(s.cards, null)
  assert.equal(s.custom.length, 0, 'junk and copies of built-ins are dropped')
  assert.equal(currentTheme({ ...s, themeId: 'gone' }).id, 'agent-canvas')
})

test('themes are found by id or name, loosely', () => {
  const list = THEMES
  assert.equal(findTheme(list, 'aurora').id, 'aurora')
  assert.equal(findTheme(list, 'Karachi Sunset').id, 'karachi-sunset')
  assert.equal(findTheme(list, 'karachi').id, 'karachi-sunset')
  assert.equal(findTheme(list, 'ZEN-sand').id, 'zen-sand')
  assert.equal(findTheme(list, 'nope nope'), undefined)
  assert.equal(findTheme(list, ''), undefined)
})

test('random never repeats the current theme', () => {
  for (let i = 0; i < 50; i++) assert.notEqual(randomTheme(THEMES, 'aurora').id, 'aurora')
  assert.equal(randomTheme([THEMES[0]], THEMES[0].id).id, THEMES[0].id)
})

test('import: codes, pasted JSON and paths are told apart', () => {
  assert.equal(classifyImport('  ').kind, 'empty')
  assert.equal(classifyImport('cct1.abc').kind, 'code')
  assert.equal(classifyImport('{"v":1}').kind, 'json')
  assert.deepEqual(classifyImport('"~/Downloads/a b.json"'), { kind: 'path', path: '~/Downloads/a b.json' })
})

test('import: good themes are added, a built-in id is renamed, bad ones refused', () => {
  const code = encodeShareCode({ ...THEMES[2], id: 'peaks-two', name: 'Peaks Two' })
  const ok = readImport('code', code)
  assert.ok(ok.ok)
  let s = defaultSettings()
  const added = addCustom(s, ok.theme)
  assert.equal(added.theme.id, 'peaks-two')
  s = added.settings
  assert.equal(allThemes(s).length, THEMES.length + 1)

  const clash = addCustom(s, { ...THEMES[3] })
  assert.equal(clash.theme.id, 'aurora-mine')

  const again = addCustom(s, { ...ok.theme, name: 'Peaks Two again' })
  assert.ok(again.replaced)
  assert.equal(again.settings.custom.length, 1)

  const bad = readImport('json', '{"v":1}')
  assert.equal(bad.ok, false)
  assert.match(bad.message, /can't be used/)

  let full = defaultSettings()
  for (let i = 0; i < MAX_CUSTOM; i++) full = addCustom(full, { ...ok.theme, id: `t-${i}` }).settings
  assert.match(addCustom(full, { ...ok.theme, id: 'one-more' }).error, /Remove one first/)
})

test('remove: only imported themes, and the current one falls back', () => {
  let s = addCustom(defaultSettings(), { ...THEMES[4], id: 'ocean-two', name: 'Ocean Two' }).settings
  s = { ...s, themeId: 'ocean-two' }
  assert.match(removeCustom(s, 'deep ocean').error, /built in/)
  assert.match(removeCustom(s, 'zzz').error, /No theme matches/)
  const r = removeCustom(s, 'ocean two')
  assert.equal(r.settings.custom.length, 0)
  assert.equal(r.settings.themeId, 'agent-canvas')
})

test('the list marks the current theme and says when themes are off', () => {
  const lines = listLines(defaultSettings())
  assert.match(lines[0], /Showing Agent Canvas/)
  assert.ok(lines.some(l => l.startsWith('● Agent Canvas')))
  assert.match(listLines({ ...defaultSettings(), isOff: true })[0], /off/)
})
