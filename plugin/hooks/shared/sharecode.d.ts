import type { Checked, Theme } from './format.js'

export const SHARE_PREFIX: string
export const SHARE_CODE_LIMIT: number
export function utf8Encode(text: string): Uint8Array
export function utf8Decode(bytes: Uint8Array): string
export function base64urlEncode(bytes: Uint8Array): string
export function base64urlDecode(text: string): Uint8Array | null
export function encodeShareCode(theme: Theme): string | null
export function looksLikeShareCode(text: string): boolean
export function decodeShareCode(text: string): Checked
