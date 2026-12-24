// Share codes: "cct1." followed by the theme's JSON in base64url.
// Written by hand (no atob, no Buffer) so it runs in the plugin's
// environment, the browser and node alike.

import { validateTheme } from './format.js'

export const SHARE_PREFIX = 'cct1.'
/** A code longer than this is not "short": share the file instead. */
export const SHARE_CODE_LIMIT = 4000

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const LOOKUP = (() => {
  const table = new Int16Array(128).fill(-1)
  for (let i = 0; i < ALPHABET.length; i++) table[ALPHABET.charCodeAt(i)] = i
  return table
})()

export function utf8Encode(text) {
  const out = []
  for (let i = 0; i < text.length; i++) {
    let c = text.charCodeAt(i)
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length) {
      const d = text.charCodeAt(i + 1)
      if (d >= 0xdc00 && d <= 0xdfff) {
        c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00)
        i++
      }
    }
    if (c < 0x80) out.push(c)
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63))
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
  }

  return Uint8Array.from(out)
}

export function utf8Decode(bytes) {
  let out = ''
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i++]
    let c
    if (b < 0x80) c = b
    else if (b >= 0xc0 && b < 0xe0) c = ((b & 31) << 6) | (bytes[i++] & 63)
    else if (b >= 0xe0 && b < 0xf0) c = ((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63)
    else if (b >= 0xf0) c = ((b & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63)
    else c = 0xfffd
    out += String.fromCodePoint(c)
  }

  return out
}

export function base64urlEncode(bytes) {
  let out = ''
  let i = 0
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2]
    out += ALPHABET[n >> 18] + ALPHABET[(n >> 12) & 63] + ALPHABET[(n >> 6) & 63] + ALPHABET[n & 63]
  }
  const rest = bytes.length - i
  if (rest === 1) {
    const n = bytes[i] << 16
    out += ALPHABET[n >> 18] + ALPHABET[(n >> 12) & 63]
  } else if (rest === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8)
    out += ALPHABET[n >> 18] + ALPHABET[(n >> 12) & 63] + ALPHABET[(n >> 6) & 63]
  }

  return out
}

/** Returns the bytes, or null for text that isn't base64url. */
export function base64urlDecode(text) {
  const clean = text.replace(/=+$/, '')
  if (clean.length % 4 === 1) return null
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4))
  let o = 0
  let buffer = 0
  let bits = 0
  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i)
    const v = code < 128 ? LOOKUP[code] : -1
    if (v < 0) return null
    buffer = (buffer << 6) | v
    bits += 6
    if (bits >= 8) {
      bits -= 8
      out[o++] = (buffer >> bits) & 255
    }
  }

  return out.subarray(0, o)
}

/** The share code for a theme, or null when it holds a traced image or is too long. */
export function encodeShareCode(theme) {
  if (!theme || theme.scene?.kind === 'svg') return null
  const code = SHARE_PREFIX + base64urlEncode(utf8Encode(JSON.stringify(theme)))

  return code.length <= SHARE_CODE_LIMIT ? code : null
}

export function looksLikeShareCode(text) {
  return typeof text === 'string' && text.trim().startsWith(SHARE_PREFIX)
}

/** Decodes and validates a share code: `{ ok, theme }` or `{ ok: false, errors }`. */
export function decodeShareCode(text) {
  const code = String(text ?? '').trim().replace(/\s+/g, '')
  if (!code.startsWith(SHARE_PREFIX)) return { ok: false, errors: ['A share code starts with "cct1.".'] }
  if (code.length > SHARE_CODE_LIMIT + 100) return { ok: false, errors: ['That share code is too long.'] }
  const bytes = base64urlDecode(code.slice(SHARE_PREFIX.length))
  if (!bytes) return { ok: false, errors: ['That share code is damaged: it has characters a code never holds.'] }
  let data
  try {
    data = JSON.parse(utf8Decode(bytes))
  } catch {
    return { ok: false, errors: ['That share code is damaged or cut short. Copy the whole code and try again.'] }
  }
  if (data?.scene?.kind === 'svg') return { ok: false, errors: ['Themes with your own image travel as a .json file, not a share code.'] }

  return validateTheme(data)
}
