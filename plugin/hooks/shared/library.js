// The plugin's choices and theme library, as plain data. No engine calls
// here, so node can test every rule.
import { STRENGTHS, parseTheme, validateTheme } from './format.js'
import { decodeShareCode, looksLikeShareCode } from './sharecode.js'
import { DEFAULT_THEME_ID, THEMES, findBuiltin } from './themes/index.js'

export const SETTINGS_KEY = 'settings'
export const SETTINGS_VERSION = 1
export const MAX_CUSTOM = 20

/** What a first run starts with: Agent Canvas, on. */
export function defaultSettings() {
  return { v: SETTINGS_VERSION, themeId: DEFAULT_THEME_ID, isOff: false, strength: null, animate: true, cards: null, custom: [] }
}

/** Reads whatever the store held and keeps only what checks out. */
export function normalizeSettings(raw) {
  const base = defaultSettings()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base

  const custom = []
  if (Array.isArray(raw.custom)) {
    for (const item of raw.custom.slice(0, MAX_CUSTOM)) {
      const result = validateTheme(item)
      if (result.ok && !findBuiltin(result.theme.id) && !custom.some(t => t.id === result.theme.id)) custom.push(result.theme)
    }
  }

  return {
    v: SETTINGS_VERSION,
    themeId: typeof raw.themeId === 'string' ? raw.themeId : base.themeId,
    isOff: raw.isOff === true,
    strength: STRENGTHS.includes(raw.strength) ? raw.strength : null,
    animate: raw.animate !== false,
    cards: typeof raw.cards === 'boolean' ? raw.cards : null,
    custom,
  }
}

export function allThemes(settings) {
  return [...THEMES, ...(settings?.custom ?? [])]
}

export function isCustom(settings, id) {
  return (settings?.custom ?? []).some(t => t.id === id)
}

/** The theme the settings name, or Agent Canvas when it is gone. */
export function currentTheme(settings) {
  return allThemes(settings).find(t => t.id === settings.themeId) ?? findBuiltin(DEFAULT_THEME_ID)
}

function squash(text) {
  return String(text ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '')
}

/** Finds a theme by id or name: exact first, then the start of a name, then any part. */
export function findTheme(list, query) {
  const q = squash(query)
  if (!q) return undefined

  return (
    list.find(t => squash(t.id) === q || squash(t.name) === q) ??
    list.find(t => squash(t.name).startsWith(q) || squash(t.id).startsWith(q)) ??
    list.find(t => squash(t.name).includes(q))
  )
}

/** A theme picked at random, never the one showing when there is a choice. */
export function randomTheme(list, currentId, random = Math.random) {
  const choices = list.filter(t => t.id !== currentId)
  const pool = choices.length > 0 ? choices : list

  return pool[Math.floor(random() * pool.length) % pool.length]
}

/** Gives an imported theme an id no built-in uses, and replaces a custom of the same id. */
export function addCustom(settings, theme) {
  let id = theme.id
  // No built-in id ends in "-mine", so this never meets one.
  if (findBuiltin(id)) id = `${id.slice(0, 35)}-mine`
  const added = { ...theme, id }
  const others = settings.custom.filter(t => t.id !== id)
  if (others.length >= MAX_CUSTOM) return { settings, error: `You already have ${MAX_CUSTOM} imported themes. Remove one first with /themes remove <name>.` }

  return { settings: { ...settings, custom: [...others, added] }, theme: added, replaced: others.length < settings.custom.length }
}

export function removeCustom(settings, query) {
  const target = findTheme(allThemes(settings), query)
  if (!target) return { settings, error: `No theme matches "${String(query).slice(0, 40)}".` }
  if (!isCustom(settings, target.id)) return { settings, error: `${target.name} is built in, so it can't be removed. You can only remove themes you imported.` }
  const next = { ...settings, custom: settings.custom.filter(t => t.id !== target.id) }
  if (next.themeId === target.id) next.themeId = DEFAULT_THEME_ID

  return { settings: next, theme: target }
}

/**
 * What an import argument is: a share code, a theme's JSON pasted whole, or a
 * file path for the caller to read.
 */
export function classifyImport(arg) {
  const text = String(arg ?? '').trim()
  if (!text) return { kind: 'empty' }
  if (looksLikeShareCode(text)) return { kind: 'code', text }
  if (text.startsWith('{')) return { kind: 'json', text }
  const path = text.replace(/^["']|["']$/g, '')

  return { kind: 'path', path }
}

/** Checks what was imported, from a code or a file's text, in plain words. */
export function readImport(kind, text) {
  const result = kind === 'code' ? decodeShareCode(text) : parseTheme(text)
  if (result.ok) return result
  const shown = result.errors.slice(0, 4)
  const more = result.errors.length > shown.length ? ` (and ${result.errors.length - shown.length} more)` : ''

  return { ok: false, errors: result.errors, message: `That theme can't be used: ${shown.join(' ')}${more}` }
}

/** The /themes list as plain lines. */
export function listLines(settings) {
  const lines = allThemes(settings).map(t => {
    const mark = !settings.isOff && t.id === currentTheme(settings).id ? '●' : '○'
    const own = isCustom(settings, t.id) ? ' (imported)' : ''

    return `${mark} ${t.name}${own}: ${t.description || 'no description'}`
  })

  return [settings.isOff ? 'Themes are off. /themes on brings yours back.' : `Showing ${currentTheme(settings).name}.`, ...lines, 'Apply one with /themes <name>.']
}
