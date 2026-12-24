import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { buildLook, unpaintedLine } from './shared/look.js'
import {
  SETTINGS_KEY,
  addCustom,
  allThemes,
  classifyImport,
  currentTheme,
  defaultSettings,
  findTheme,
  isCustom,
  listLines,
  normalizeSettings,
  randomTheme,
  readImport,
  removeCustom,
} from './shared/library.js'
import { STRENGTHS } from './shared/format.js'

type Settings = ReturnType<typeof defaultSettings>
type Theme = ReturnType<typeof currentTheme>
type Scene = { name: string; svg: string; alt: string }

const PANE = 'themes'
const NOT_DRAWN =
  'This surface draws no themes. Open the Code tab in the Claude desktop app to see them; your choice is saved and shows there.'

// The scene the last apply set, so the Backdrop hook can draw it at once.
let shown: Scene | null = null
// One line of feedback for the pane, after a button or an import.
let note = ''

async function load($: EngineInterface): Promise<{ settings: Settings; isFirstRun: boolean }> {
  const raw = await $.store.get(SETTINGS_KEY)

  return { settings: normalizeSettings(raw) as Settings, isFirstRun: raw === undefined }
}

async function save($: EngineInterface, settings: Settings) {
  await $.store.set(SETTINGS_KEY, settings)
}

function lookFor(settings: Settings) {
  const theme = currentTheme(settings)

  return { theme, look: buildLook(theme, { strength: settings.strength, animate: settings.animate, cards: settings.cards }) }
}

/** Sets the theme the settings name. Never called while themes are off. */
async function apply($: EngineInterface, settings: Settings) {
  let built
  try {
    built = lookFor(settings)
  } catch (error) {
    return { isDrawn: false as const, reason: `That theme's colors can't be used: ${String((error as Error)?.message ?? error)}` }
  }
  const { theme, look } = built
  const unpainted = unpaintedLine(look.problems)
  if (unpainted !== undefined) {
    return { isDrawn: false as const, reason: `${theme.name} wasn't applied, because Desktop would ignore it: ${unpainted}` }
  }

  shown = look.scene ? { name: look.scene.name, svg: look.scene.svg, alt: look.scene.alt } : null

  if (look.readable) {
    try {
      return await $.theme.set(look.readable as ThemeSetArgs)
    } catch (error) {
      // An older build refuses `style`: set the look again without cards.
      $.ui.log(String(error))
    }
  }

  return $.theme.set(look.plain as ThemeSetArgs)
}

function drawnText(set: { isDrawn: boolean; reason?: string }, done: string) {
  return set.isDrawn ? done : `${done} ${set.reason ?? ''} ${NOT_DRAWN}`.replace(/\s+/g, ' ').trim()
}

async function choose($: EngineInterface, settings: Settings, theme: Theme) {
  const next = { ...settings, themeId: theme.id, isOff: false }
  await save($, next)
  const set = await apply($, next)

  return drawnText(set, `${theme.name} is on.`)
}

async function importTheme($: EngineInterface, arg: string): Promise<string> {
  const what = classifyImport(arg)
  if (what.kind === 'empty') return 'Give a share code (it starts with cct1.) or the path of a .json theme file: /themes import <path or code>'

  let text: string
  let kind: 'code' | 'json' = 'json'
  if (what.kind === 'code') {
    text = what.text
    kind = 'code'
  } else if (what.kind === 'json') {
    text = what.text
  } else {
    let path = what.path
    if (/^~[\\/]/.test(path)) {
      // Windows sets USERPROFILE and often no HOME.
      const home = (await $.env.get('HOME').catch(() => undefined)) || (await $.env.get('USERPROFILE').catch(() => undefined))
      if (home) path = `${home}${path.slice(1)}`
    }
    if (!/\.json$/i.test(path)) return `"${path.slice(0, 80)}" isn't a .json file. Export a theme file from the Studio, or paste its share code.`
    try {
      text = String(await $.fs.read(path))
    } catch {
      return `Couldn't read "${path.slice(0, 80)}". Check the path; a path without a leading / is read from this session's folder.`
    }
  }

  const result = readImport(kind, text)
  if (!result.ok) return result.message ?? 'That theme can\'t be used.'

  const { settings } = await load($)
  const added = addCustom(settings, result.theme)
  if (added.error || !added.theme) return added.error ?? 'That theme can\'t be added.'
  const theme = added.theme as Theme
  const out = await choose($, added.settings as Settings, theme)

  return `Imported ${theme.name}${added.replaced ? ' (it replaced the one with the same id)' : ''}. ${out}`
}

/** One place for every action, from a command or a pane button. */
async function run($: EngineInterface, args: string): Promise<{ text: string; openPane?: boolean }> {
  const trimmed = args.trim()
  const [word = '', ...rest] = trimmed.split(/\s+/)
  const verb = word.toLowerCase()
  const tail = trimmed.slice(word.length).trim()
  const { settings } = await load($)

  switch (verb) {
    case '':
    case 'pane':
    case 'open':
      return { text: 'Themes pane opened.', openPane: true }
    case 'list':
      return { text: listLines(settings).join('\n') }
    case 'random':
    case 'surprise': {
      const theme = randomTheme(allThemes(settings), settings.isOff ? '' : settings.themeId) as Theme
      return { text: await choose($, settings, theme) }
    }
    case 'off': {
      await save($, { ...settings, isOff: true })
      shown = null
      await $.theme.clear()
      return { text: 'Themes are off, and the app has its own look back. /themes on brings yours back.' }
    }
    case 'on': {
      const next = { ...settings, isOff: false }
      await save($, next)
      const set = await apply($, next)
      return { text: drawnText(set, `${currentTheme(next).name} is on.`) }
    }
    case 'import':
      return { text: await importTheme($, tail) }
    case 'remove':
    case 'delete': {
      if (!tail) return { text: 'Name the imported theme to remove: /themes remove <name>' }
      const removed = removeCustom(settings, tail)
      if (removed.error || !removed.theme) return { text: removed.error ?? 'Nothing removed.' }
      await save($, removed.settings as Settings)
      let text = `Removed ${removed.theme.name}.`
      if (settings.themeId === removed.theme.id && !settings.isOff) {
        const set = await apply($, removed.settings as Settings)
        text += ` ${drawnText(set, `${currentTheme(removed.settings).name} is on instead.`)}`
      }
      return { text }
    }
    case 'strength': {
      const level = (rest[0] ?? '').toLowerCase()
      if (!STRENGTHS.includes(level)) return { text: 'Wallpaper strength is low, medium or high: /themes strength medium' }
      return { text: await change($, settings, { strength: level as Settings['strength'] }, `Wallpaper strength is ${level}.`) }
    }
    case 'animation':
    case 'motion': {
      const value = (rest[0] ?? '').toLowerCase()
      if (value !== 'on' && value !== 'off') return { text: 'Animation is on or off: /themes animation off' }
      return { text: await change($, settings, { animate: value === 'on' }, value === 'on' ? 'Animation is on.' : 'Animation is off: the scene holds still.') }
    }
    case 'cards': {
      const value = (rest[0] ?? '').toLowerCase()
      if (value !== 'on' && value !== 'off') return { text: 'Readable cards are on or off: /themes cards on' }
      return { text: await change($, settings, { cards: value === 'on' }, value === 'on' ? 'Readable cards are on.' : 'Readable cards are off.') }
    }
    case 'use': {
      // Exact id, as the pane's Apply buttons send it.
      const theme = allThemes(settings).find(t => t.id === tail) as Theme | undefined
      if (!theme) return { text: `No theme has the id "${tail.slice(0, 40)}". Try /themes list.` }
      return { text: await choose($, settings, theme) }
    }
    case 'help':
      return { text: HELP }
    default: {
      const theme = findTheme(allThemes(settings), trimmed) as Theme | undefined
      if (!theme) return { text: `No theme matches "${trimmed.slice(0, 40)}". Try /themes list.` }
      return { text: await choose($, settings, theme) }
    }
  }
}

async function change($: EngineInterface, settings: Settings, patch: Partial<Settings>, done: string) {
  const next = { ...settings, ...patch }
  await save($, next)
  if (next.isOff) return `${done} It shows once themes are on again (/themes on).`
  const set = await apply($, next)

  return drawnText(set, done)
}

const HELP = [
  '/themes opens the picker.',
  '/themes <name> applies a theme. /themes list shows them all. /themes random picks one.',
  '/themes off gives the app its own look back; /themes on brings yours back.',
  '/themes import <path or code> adds a theme from a .json file or a cct1. share code.',
  '/themes remove <name> removes a theme you imported.',
  '/themes strength low|medium|high, /themes animation on|off, /themes cards on|off.',
].join('\n')

async function act($: EngineInterface, args: string) {
  const { text } = await run($, args)
  note = text
  $.ui.invalidate('ui.render')
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'themes',
      description: 'Pick a theme for the Code tab: /themes, /themes <name>, list, random, off, on, import, remove',
    })
    const { settings, isFirstRun } = await load($)
    if (isFirstRun) await save($, settings)
    if (!settings.isOff) {
      const set = await apply($, settings)
      if (!set.isDrawn && set.reason?.includes("Desktop would ignore it")) $.ui.toast(set.reason)
    }

    return next(e)
  })

  on('command.run', { command: 'themes' }, async ($, e) => {
    const { text, openPane } = await run($, e.args)
    if (openPane) {
      note = ''
      await $.ui.open({ id: PANE, title: 'Themes', focus: true, closeOnEscape: true })
    }

    return { text, isTextDisplayOnly: true }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    const name = (e.props as { scene?: string }).scene
    if (typeof name !== 'string' || !name.startsWith('cct-')) return next(e)

    if (!shown || shown.name !== name) {
      // A fresh environment (a reload): rebuild the scene from the saved choice.
      const { settings } = await load($)
      if (settings.isOff) return next(e)
      try {
        const { look } = lookFor(settings)
        if (look.scene && look.scene.name === name) shown = { name, svg: look.scene.svg, alt: look.scene.alt }
      } catch {
        return next(e)
      }
    }
    if (!shown || shown.name !== name) return next(e)
    const { Svg } = $.ui.resolve(e)

    return <Svg source={shown.svg} alt={shown.alt} isInteractive />
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Input, Link } = $.ui.resolve(e)
    const { settings } = await load($)
    const current = currentTheme(settings)
    const draws = e.surface === 'desktop' || e.surface === 'mobile'
    const sceneStrength = 'strength' in current.scene ? current.scene.strength : undefined
    const strength = settings.strength ?? sceneStrength ?? 'medium'
    const cards = settings.cards ?? current.cards !== false

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column">
          <Text bold>{settings.isOff ? 'Themes are off' : `Showing ${current.name}`}</Text>
          <Text dimColor>{settings.isOff ? 'The app has its own look. Apply any theme to turn themes back on.' : current.description || ' '}</Text>
          {!draws && <Text color="warning">{NOT_DRAWN}</Text>}
          {note !== '' && <Text key="note">{note}</Text>}
        </Box>

        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          <Button key="surprise" variant="primary" onPress={() => act($, 'random')}>Surprise me</Button>
          {settings.isOff ? (
            <Button key="power" onPress={() => act($, 'on')}>Turn on</Button>
          ) : (
            <Button key="power" onPress={() => act($, 'off')}>Turn off</Button>
          )}
        </Box>

        <Box flexDirection="column">
          <Text bold>Wallpaper strength</Text>
          <Box flexDirection="row" gap={1}>
            {STRENGTHS.map(level => (
              <Button key={`strength-${level}`} variant={level === strength ? 'primary' : 'secondary'} onPress={() => act($, `strength ${level}`)}>
                {level === strength ? `${cap(level)} ✓` : cap(level)}
              </Button>
            ))}
          </Box>
        </Box>

        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          <Button key="animation" onPress={() => act($, `animation ${settings.animate ? 'off' : 'on'}`)}>
            {settings.animate ? 'Animation: on' : 'Animation: off'}
          </Button>
          <Button key="cards" onPress={() => act($, `cards ${cards ? 'off' : 'on'}`)}>
            {cards ? 'Readable cards: on' : 'Readable cards: off'}
          </Button>
        </Box>

        <Box flexDirection="column">
          <Text bold>Themes</Text>
          {allThemes(settings).map(theme => {
            const isShown = !settings.isOff && theme.id === current.id
            return (
              <Box key={`row-${theme.id}`} flexDirection="row" gap={1} alignItems="center">
                <Text color={theme.dark.surface0}>■</Text>
                <Text color={theme.roles.accent}>■</Text>
                <Text color={theme.roles.pro}>■</Text>
                <Text color={theme.light.surface0}>■</Text>
                <Box flexDirection="column" flexGrow={1}>
                  <Text bold={isShown}>
                    {theme.name}
                    {isCustom(settings, theme.id) ? ' (imported)' : ''}
                  </Text>
                </Box>
                {isShown ? (
                  <Text dimColor>Showing</Text>
                ) : (
                  <Button key={`apply-${theme.id}`} label={`Apply ${theme.name}`} onPress={() => act($, `use ${theme.id}`)}>Apply</Button>
                )}
              </Box>
            )
          })}
        </Box>

        <Box flexDirection="column">
          <Text bold>Import</Text>
          <Text dimColor>A share code from the Studio (starts with cct1.) or the path of a .json theme file.</Text>
          <Input key="import" placeholder="cct1.… or ~/Downloads/my-theme.json" submitLabel="import" onSubmit={value => act($, `import ${value}`)} />
        </Box>
        <Box gap={1}>
          <Text dimColor>ClaudeCodeThemes by Daniyal Imam</Text>
          <Link href="https://www.linkedin.com/in/daniyalimam" label="LinkedIn" />
        </Box>
      </Box>
    )
  })
}

function cap(word: string) {
  return word.charAt(0).toUpperCase() + word.slice(1)
}
