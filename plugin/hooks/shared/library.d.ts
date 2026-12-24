import type { Checked, Strength, Theme } from './format.js'

export type Settings = {
  v: number
  themeId: string
  isOff: boolean
  strength: Strength | null
  animate: boolean
  cards: boolean | null
  custom: Theme[]
}

export const SETTINGS_KEY: string
export const SETTINGS_VERSION: number
export const MAX_CUSTOM: number

export function defaultSettings(): Settings
export function normalizeSettings(raw: unknown): Settings
export function allThemes(settings: Settings): Theme[]
export function isCustom(settings: Settings, id: string): boolean
export function currentTheme(settings: Settings): Theme
export function findTheme(list: readonly Theme[], query: string): Theme | undefined
export function randomTheme(list: readonly Theme[], currentId: string, random?: () => number): Theme
export function addCustom(settings: Settings, theme: Theme): { settings: Settings; theme?: Theme; replaced?: boolean; error?: string }
export function removeCustom(settings: Settings, query: string): { settings: Settings; theme?: Theme; error?: string }
export function classifyImport(arg: string): { kind: 'empty' } | { kind: 'code'; text: string } | { kind: 'json'; text: string } | { kind: 'path'; path: string }
export function readImport(kind: 'code' | 'json', text: string): (Checked & { message?: undefined }) | { ok: false; errors: string[]; message: string }
export function listLines(settings: Settings): string[]
