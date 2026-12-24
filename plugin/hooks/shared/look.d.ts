import type { Strength, Theme } from './format.js'

export type Look = {
  plain: { colors: unknown; backdrop?: unknown }
  readable: { colors: unknown; backdrop?: unknown; style: unknown } | null
  problems: string[]
  scene: { name: string; svg: string; alt: string } | null
  strength: Strength
  still: boolean
  cards: boolean
}

export const GLASS_BLUR: number
export const CARD_STYLE: Record<string, unknown>
export function glassOpacity(base: number | undefined, strength: string): number
export function shortHash(text: string): string
export function customScene(svg: string, options?: { strength?: string; still?: boolean }): string
export function themeColors(theme: Theme): { theme: unknown; problems: string[] }
export function unpaintedLine(problems: string[]): string | undefined
export function buildLook(theme: Theme, settings?: { strength?: string | null; animate?: boolean; cards?: boolean | null }): Look
