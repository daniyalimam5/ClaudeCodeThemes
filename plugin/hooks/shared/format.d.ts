export type Hex = string
export type Strength = 'low' | 'medium' | 'high'

export type ThemeScene =
  | { kind: 'builtin'; id: string; strength?: Strength; speed?: number }
  | { kind: 'svg'; svg: string; strength?: Strength }
  | { kind: 'gradient'; stops: Hex[]; angle?: number }
  | { kind: 'none' }

export type Theme = {
  v: 1
  id: string
  name: string
  description: string
  author: string
  tags: string[]
  roles: Record<'accent' | 'danger' | 'success' | 'warning' | 'pro', Hex>
  light: Record<'surface0' | 'surface1' | 'surface2' | 'textPrimary' | 'textSecondary' | 'textMuted', Hex>
  dark: Record<'surface0' | 'surface1' | 'surface2' | 'surface3' | 'textPrimary' | 'textSecondary' | 'textMuted', Hex>
  scene: ThemeScene
  glass: { opacity: number }
  cards: boolean
}

export type Checked = { ok: true; theme: Theme } | { ok: false; errors: string[] }

export const FORMAT_VERSION: 1
export const SCENE_IDS: readonly string[]
export const STRENGTHS: readonly Strength[] & readonly string[]
export const ROLE_KEYS: readonly string[]
export const LIGHT_KEYS: readonly string[]
export const DARK_KEYS: readonly string[]
export const ENGINE_SVG_LIMIT: number
export const SVG_LIMIT: number
export const SPEED_MIN: number
export const SPEED_MAX: number
export const GLASS_MIN: number
export const GLASS_MAX: number

export function validateTheme(input: unknown): Checked
export function parseTheme(text: string): Checked
export function checkSvg(svg: string, options?: { limit?: number }): { ok: boolean; errors: string[]; stats: { tags: number; depth: number; links: number } }
export function groupDigits(n: number): string
export function blankTheme(): Theme
export function slugify(name: string): string
