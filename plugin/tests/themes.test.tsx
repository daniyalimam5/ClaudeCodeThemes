import { expect, test } from 'claude-code/testing'

import { ENGINE_SVG_LIMIT, checkSvg, validateTheme } from '../hooks/shared/format.js'
import { THEMES as BUILTIN } from '../hooks/shared/themes/index.js'
import { buildLook as build, unpaintedLine } from '../hooks/shared/look.js'
import { encodeShareCode as encode } from '../hooks/shared/sharecode.js'

const PLUGIN = 'claudecodethemes'
// Loose types here: a test builds themes by hand, broken ones included.
const THEMES: any[] = [...BUILTIN]
const buildLook = (theme: any, settings: any): any => build(theme, settings)
const encodeShareCode = (theme: any): string => encode(theme) ?? ''

// Stands for the engine: answers every call the plugin makes, keeps its
// store in memory, and records the themes it sets.
function engine(on: any) {
  const sets: any[] = []
  const clears: number[] = []
  const files: Record<string, string> = {}
  const store: Record<string, any> = {}
  on('store.get', ((_: any, e: any) => ({ value: store[e.key] === undefined ? undefined : JSON.parse(JSON.stringify(store[e.key])) })) as any)
  on('store.set', ((_: any, e: any) => {
    store[e.key] = JSON.parse(JSON.stringify(e.value))
    return { value: undefined }
  }) as any)
  on('command.register', () => ({ value: { command: 'themes' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.toast', () => ({ value: undefined }))
  on('theme.set', ((_: any, e: any) => {
    sets.push(e)
    return { value: { isDrawn: true, requestId: 'backdrop' } }
  }) as any)
  on('theme.clear', (() => {
    clears.push(1)
    return { value: { isDrawn: false, reason: 'cleared' } }
  }) as any)
  on('fs.read', ((_: any, e: any) => {
    // The engine makes a relative path absolute first, so files are found by name.
    // On this machine a Windows path counts as relative, so match a whole path by its end.
    const whole = Object.keys(files).find(f => !f.startsWith('/work/') && String(e.path).endsWith(f))
    const name = whole ?? `/work/${String(e.path).split('/').pop()}`
    if (!(name in files)) throw new Error(`ENOENT: ${e.path}`)
    return { value: files[name] }
  }) as any)
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))

  return { sets, clears, files, store }
}

const start = ($: any) => $.session.start({ cwd: '/work', surface: 'desktop', isInteractive: true })
const themes = ($: any, args: string) => $.command.run({ command: 'themes', args })
const byId = (id: string) => THEMES.find((t: any) => t.id === id)

test('every built-in theme validates, paints on Desktop and fits the engine', async () => {
  expect(THEMES.length).toBeGreaterThanOrEqual(12)
  for (const theme of THEMES) {
    expect(validateTheme(theme).ok).toBe(true)
    for (const settings of [{}, { animate: false }, { strength: 'high' }, { strength: 'low' }]) {
      const look = buildLook(theme, settings)
      expect(unpaintedLine(look.problems)).toBeUndefined()
      expect(look.scene).toBeDefined()
      expect(look.scene.svg.length).toBeLessThan(60000)
      expect(look.scene.svg.length).toBeLessThan(ENGINE_SVG_LIMIT)
      expect(checkSvg(look.scene.svg).ok).toBe(true)
    }
  }
})

test('a first run applies Agent Canvas with readable cards and saves it', async ($, on) => {
  const { sets, store } = engine(on)
  await start($)
  expect(sets.length).toBe(1)
  expect(sets[0].style.AssistantMessage.backgroundColor).toBe('surface-1')
  expect(sets[0].backdrop.glass.blur).toBe(0)
  expect(sets[0].backdrop.scene).toBe(buildLook(THEMES[0], {}).scene.name)
  expect(store.settings.themeId).toBe('agent-canvas')
})

test('a chosen theme persists into the next session', async ($, on) => {
  const { sets, store } = engine(on)
  await start($)
  const out = await themes($, 'aurora')
  expect(out.text).toContain('Aurora is on')
  expect(store.settings.themeId).toBe('aurora')

  await start($)
  expect(sets[sets.length - 1].backdrop.scene).toBe(buildLook(byId('aurora'), {}).scene.name)
})

test('off clears once and is never touched again; on brings the theme back', async ($, on) => {
  const { sets, clears } = engine(on)
  await start($)
  const out = await themes($, 'off')
  expect(out.text).toContain('off')
  expect(clears.length).toBe(1)

  const before = sets.length
  await start($)
  await themes($, 'strength high')
  expect(sets.length).toBe(before)
  expect(clears.length).toBe(1)

  await themes($, 'on')
  expect(sets.length).toBe(before + 1)
})

test('list, random, strength, animation and cards', async ($, on) => {
  const { sets, store } = engine(on)
  await start($)
  const list = await themes($, 'list')
  for (const theme of THEMES) expect(list.text).toContain(theme.name)

  await themes($, 'random')
  const picked = store.settings.themeId
  expect(picked === 'agent-canvas').toBe(false)

  await themes($, 'animation off')
  const look = buildLook(byId(picked), { animate: false })
  expect(sets[sets.length - 1].backdrop.scene).toBe(look.scene.name)
  expect(look.scene.svg.includes('@keyframes')).toBe(false)

  await themes($, 'strength low')
  expect(sets[sets.length - 1].backdrop.glass.opacity).toBeGreaterThan(0.3)

  await themes($, 'cards off')
  expect(sets[sets.length - 1].style).toBeUndefined()

  const bad = await themes($, 'strength loud')
  expect(bad.text).toContain('low, medium or high')
})

test('a share code imports, applies, persists and can be removed', async ($, on) => {
  const { sets, store } = engine(on)
  await start($)
  const code = encodeShareCode({ ...THEMES[1], id: 'my-net', name: 'My Net' })
  const out = await themes($, `import ${code}`)
  expect(out.text).toContain('Imported My Net')
  expect(store.settings.themeId).toBe('my-net')
  expect(store.settings.custom.length).toBe(1)
  expect(sets.length).toBe(2)

  const removed = await themes($, 'remove my net')
  expect(removed.text).toContain('Removed My Net')
  expect(store.settings.custom.length).toBe(0)
  expect(store.settings.themeId).toBe('agent-canvas')
})

test('a theme file imports by path', async ($, on) => {
  const { files, store } = engine(on)
  files['/work/sunset.json'] = JSON.stringify({ ...byId('karachi-sunset'), id: 'sunset-two', name: 'Sunset Two' })
  await start($)
  const out = await themes($, 'import sunset.json')
  expect(out.text).toContain('Imported Sunset Two')
  expect(store.settings.themeId).toBe('sunset-two')
})

test('~ finds the home folder on Mac and on Windows', async ($, on) => {
  const { files } = engine(on)
  let env: Record<string, string | undefined> = { HOME: '/Users/me' }
  on('env.get', ((_: any, e: any) => ({ value: env[e.name ?? e.key ?? e.args?.[0]] })) as any)
  const file = (id: string) => JSON.stringify({ ...byId('aurora'), id, name: id })
  files['/Users/me/Downloads/mac.json'] = file('mac')
  files['C:\\Users\\me/Downloads/win.json'] = file('win')
  files['C:\\Users\\me\\Downloads\\back.json'] = file('back')
  await start($)
  expect((await themes($, 'import ~/Downloads/mac.json')).text).toContain('Imported mac')
  env = { USERPROFILE: 'C:\\Users\\me' }
  expect((await themes($, 'import ~/Downloads/win.json')).text).toContain('Imported win')
  expect((await themes($, 'import "~\\Downloads\\back.json"')).text).toContain('Imported back')
})

test('bad imports are refused in plain words and change nothing', async ($, on) => {
  const { files, sets, store } = engine(on)
  files['/work/broken.json'] = '{ not json'
  files['/work/evil.json'] = JSON.stringify({
    ...THEMES[0],
    id: 'evil',
    scene: { kind: 'svg', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>alert(1)</script></svg>' },
  })
  files['/work/gray.json'] = JSON.stringify({ ...THEMES[0], id: 'gray', roles: { ...THEMES[0].roles, accent: 'red' } })
  await start($)
  const count = sets.length

  expect((await themes($, 'import cct1.@@@')).text).toContain('damaged')
  expect((await themes($, 'import broken.json')).text).toContain("isn't valid JSON")
  expect((await themes($, 'import evil.json')).text).toContain('not allowed')
  expect((await themes($, 'import gray.json')).text).toContain('six-digit hex')
  expect((await themes($, 'import missing.json')).text).toContain("Couldn't read")
  expect((await themes($, 'import notes.txt')).text).toContain("isn't a .json file")
  expect((await themes($, 'import')).text).toContain('share code')
  expect((await themes($, 'remove aurora')).text).toContain('built in')
  expect((await themes($, 'nothing-like-this')).text).toContain('No theme matches')

  expect(store.settings.custom.length).toBe(0)
  expect(sets.length).toBe(count)
})

test('the backdrop draws the applied scene on desktop', async ($, on) => {
  engine(on)
  await start($)
  const scene = buildLook(THEMES[0], {}).scene.name
  const ui = await $.ui.mount({ plugin: PLUGIN, component: 'Backdrop', surface: 'desktop', props: { scene } } as any)
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await ui.unmount()
})

test('the pane lists every theme with an Apply button, and says when a surface draws no themes', async ($, on) => {
  const { store } = engine(on)
  await start($)
  for (const surface of ['desktop', 'terminal'] as const) {
    const ui = await $.ui.mount({
      plugin: PLUGIN,
      component: 'Pane',
      requestId: 'themes',
      surface,
      props: { title: 'Themes', isFocused: true, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
    } as any)
    expect(await ui.find({ type: 'Text', text: /Showing Agent Canvas/ })).toBeDefined()
    expect(await ui.find({ key: 'apply-aurora' })).toBeDefined()
    const notice = await ui.find({ type: 'Text', text: /draws no themes/ })
    if (surface === 'terminal') expect(notice).toBeDefined()
    else expect(notice).toBeUndefined()

    await ui.press({ key: 'apply-aurora' })
    expect(store.settings.themeId).toBe('aurora')
    await ui.press({ key: 'apply-agent-canvas' })
    expect(store.settings.themeId).toBe('agent-canvas')
    await ui.unmount()
  }
})
