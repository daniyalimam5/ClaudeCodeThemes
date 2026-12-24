import type { Theme } from '../format.js'

export const DEFAULT_THEME_ID: string
export const THEMES: readonly Theme[]
export function findBuiltin(id: string): Theme | undefined
