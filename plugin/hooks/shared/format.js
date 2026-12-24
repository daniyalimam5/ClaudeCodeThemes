// The theme format, version 1, and its one strict validator.
// Used by the plugin and the Studio. Plain JS, no DOM.
//
// Imported themes are untrusted: everything is checked against an allowlist,
// and the result is a fresh object built from checked values only.

import { isHex, luminance } from './color.js'

export const FORMAT_VERSION = 1

export const SCENE_IDS = Object.freeze([
  'agent-canvas',
  'neural-net',
  'moonlit-peaks',
  'aurora',
  'deep-ocean',
  'neon-rain',
  'blueprint',
  'paper-garden',
  'retro-terminal',
  'karachi-sunset',
  'deep-space',
  'zen-sand',
])

export const STRENGTHS = Object.freeze(['low', 'medium', 'high'])
export const ROLE_KEYS = Object.freeze(['accent', 'danger', 'success', 'warning', 'pro'])
export const LIGHT_KEYS = Object.freeze(['surface0', 'surface1', 'surface2', 'textPrimary', 'textSecondary', 'textMuted'])
export const DARK_KEYS = Object.freeze(['surface0', 'surface1', 'surface2', 'surface3', 'textPrimary', 'textSecondary', 'textMuted'])

/** The engine draws nothing past 131,072 characters; a traced picture must also leave room for the rewrite. */
export const ENGINE_SVG_LIMIT = 131072
export const SVG_LIMIT = 100000
export const SPEED_MIN = 0.25
export const SPEED_MAX = 3
export const GLASS_MIN = 0
export const GLASS_MAX = 0.9

const TOP_KEYS = ['v', 'id', 'name', 'description', 'author', 'tags', 'roles', 'light', 'dark', 'scene', 'glass', 'cards']
const ID = /^[a-z0-9][a-z0-9-]{0,39}$/
const TAG = /^[a-z0-9][a-z0-9-]{0,19}$/
// No control characters, no angle brackets: names are shown as plain text everywhere.
const PLAIN = /^[^\u0000-\u001f\u007f<>]*$/

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function plainString(errors, value, where, max, { required = true, min = 1 } = {}) {
  if (value === undefined && !required) return ''
  if (typeof value !== 'string') {
    errors.push(`${where} must be text.`)
    return ''
  }
  const text = value.trim()
  if (text.length < min || text.length > max) {
    errors.push(`${where} must be ${min} to ${max} characters long.`)
    return ''
  }
  if (!PLAIN.test(text)) {
    errors.push(`${where} has characters that aren't allowed (no < > or control characters).`)
    return ''
  }

  return text
}

function unknownKeys(errors, obj, allowed, where) {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) errors.push(`${where} has a field this version doesn't know: "${String(key).slice(0, 30)}".`)
  }
}

function colorSet(errors, obj, keys, where) {
  const out = {}
  if (!isObject(obj)) {
    errors.push(`${where} is missing.`)
    return out
  }
  unknownKeys(errors, obj, keys, where)
  for (const key of keys) {
    const value = obj[key]
    if (!isHex(value)) errors.push(`${where}.${key} must be a six-digit hex color like #1a2b3c.`)
    else out[key] = value.toLowerCase()
  }

  return out
}

function number(errors, value, where, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    errors.push(`${where} must be a number from ${min} to ${max}.`)
    return min
  }

  return Math.round(value * 1000) / 1000
}

function checkSurfaceOrder(errors, mode, set, keys) {
  const surfaces = keys.filter(k => k.startsWith('surface') && set[k])
  for (let i = 1; i < surfaces.length; i++) {
    if (luminance(set[surfaces[i]]) + 1e-6 < luminance(set[surfaces[i - 1]])) {
      errors.push(`${mode}.${surfaces[i]} must be as light as or lighter than ${surfaces[i - 1]}.`)
    }
  }
}

function checkScene(errors, scene) {
  if (!isObject(scene)) {
    errors.push('scene is missing.')
    return { kind: 'none' }
  }
  switch (scene.kind) {
    case 'builtin': {
      unknownKeys(errors, scene, ['kind', 'id', 'strength', 'speed'], 'scene')
      if (!SCENE_IDS.includes(scene.id)) errors.push(`scene.id must be one of: ${SCENE_IDS.join(', ')}.`)
      const strength = scene.strength === undefined ? 'medium' : scene.strength
      if (!STRENGTHS.includes(strength)) errors.push('scene.strength must be low, medium or high.')
      const speed = scene.speed === undefined ? 1 : number(errors, scene.speed, 'scene.speed', SPEED_MIN, SPEED_MAX)
      return { kind: 'builtin', id: scene.id, strength, speed }
    }
    case 'svg': {
      unknownKeys(errors, scene, ['kind', 'svg', 'strength'], 'scene')
      const strength = scene.strength === undefined ? 'medium' : scene.strength
      if (!STRENGTHS.includes(strength)) errors.push('scene.strength must be low, medium or high.')
      const result = checkSvg(scene.svg)
      for (const problem of result.errors) errors.push(`scene.svg: ${problem}`)
      return { kind: 'svg', svg: result.ok ? scene.svg : '', strength }
    }
    case 'gradient': {
      unknownKeys(errors, scene, ['kind', 'stops', 'angle'], 'scene')
      const stops = []
      if (!Array.isArray(scene.stops) || scene.stops.length < 2 || scene.stops.length > 8) {
        errors.push('scene.stops must be a list of 2 to 8 colors.')
      } else {
        scene.stops.forEach((stop, i) => {
          if (!isHex(stop)) errors.push(`scene.stops[${i}] must be a six-digit hex color.`)
          else stops.push(stop.toLowerCase())
        })
      }
      const angle = scene.angle === undefined ? 180 : number(errors, scene.angle, 'scene.angle', -360, 360)
      return { kind: 'gradient', stops, angle }
    }
    case 'none':
      unknownKeys(errors, scene, ['kind'], 'scene')
      return { kind: 'none' }
    default:
      errors.push('scene.kind must be builtin, svg, gradient or none.')
      return { kind: 'none' }
  }
}

/**
 * Checks a theme and returns `{ ok: true, theme }` with a clean copy, or
 * `{ ok: false, errors }` with every problem in plain words.
 */
export function validateTheme(input) {
  const errors = []

  if (!isObject(input)) return { ok: false, errors: ['A theme must be a JSON object.'] }

  unknownKeys(errors, input, TOP_KEYS, 'The theme')
  if (input.v !== FORMAT_VERSION) errors.push(`v must be ${FORMAT_VERSION}.`)

  const id = typeof input.id === 'string' && ID.test(input.id) ? input.id : ''
  if (!id) errors.push('id must be 1 to 40 lowercase letters, digits or dashes, starting with a letter or digit.')

  const name = plainString(errors, input.name, 'name', 40)
  const description = plainString(errors, input.description, 'description', 200, { required: false, min: 0 })
  const author = plainString(errors, input.author, 'author', 60, { required: false, min: 0 })

  const tags = []
  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags) || input.tags.length > 8) errors.push('tags must be a list of up to 8 words.')
    else
      input.tags.forEach((tag, i) => {
        if (typeof tag !== 'string' || !TAG.test(tag)) errors.push(`tags[${i}] must be 1 to 20 lowercase letters, digits or dashes.`)
        else if (!tags.includes(tag)) tags.push(tag)
      })
  }

  const roles = colorSet(errors, input.roles, ROLE_KEYS, 'roles')
  const light = colorSet(errors, input.light, LIGHT_KEYS, 'light')
  const dark = colorSet(errors, input.dark, DARK_KEYS, 'dark')
  checkSurfaceOrder(errors, 'light', light, LIGHT_KEYS)
  checkSurfaceOrder(errors, 'dark', dark, DARK_KEYS)

  const scene = checkScene(errors, input.scene)

  let glass = { opacity: 0.45 }
  if (input.glass !== undefined) {
    if (!isObject(input.glass)) errors.push('glass must be an object like { "opacity": 0.45 }.')
    else {
      unknownKeys(errors, input.glass, ['opacity'], 'glass')
      glass = { opacity: number(errors, input.glass.opacity, 'glass.opacity', GLASS_MIN, GLASS_MAX) }
    }
  }

  let cards = true
  if (input.cards !== undefined) {
    if (typeof input.cards !== 'boolean') errors.push('cards must be true or false.')
    else cards = input.cards
  }

  if (errors.length > 0) return { ok: false, errors: [...new Set(errors)].slice(0, 40) }

  return {
    ok: true,
    theme: { v: FORMAT_VERSION, id, name, description, author, tags, roles, light, dark, scene, glass, cards },
  }
}

/** Parses JSON text and validates it, with a plain error for text that isn't JSON. */
export function parseTheme(text) {
  if (typeof text !== 'string') return { ok: false, errors: ['Expected the text of a theme file.'] }
  if (text.length > SVG_LIMIT + 20000) return { ok: false, errors: ['That file is too large to be a theme.'] }
  let data
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, errors: ["That isn't a theme file: it isn't valid JSON."] }
  }

  return validateTheme(data)
}

// ---------------------------------------------------------------------------
// SVG: a small strict parser and an allowlist.

const TAGS = new Set([
  'svg', 'g', 'defs', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'linearGradient', 'radialGradient', 'stop', 'pattern', 'clipPath', 'mask', 'style', 'title', 'desc',
])
const TEXT_TAGS = new Set(['style', 'title', 'desc'])
const LINK_TAGS = new Set(['pattern', 'clipPath', 'mask'])

const ATTRS = new Set([
  'xmlns', 'viewBox', 'preserveAspectRatio', 'width', 'height', 'x', 'y', 'x1', 'y1', 'x2', 'y2',
  'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy', 'd', 'points', 'transform', 'id', 'class', 'style',
  'fill', 'fill-opacity', 'fill-rule', 'clip-rule', 'stroke', 'stroke-width', 'stroke-opacity',
  'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-miterlimit',
  'opacity', 'offset', 'stop-color', 'stop-opacity', 'gradientUnits', 'gradientTransform',
  'spreadMethod', 'patternUnits', 'patternContentUnits', 'patternTransform', 'clipPathUnits',
  'maskUnits', 'maskContentUnits', 'clip-path', 'mask', 'pathLength', 'vector-effect', 'shape-rendering',
  'paint-order', 'visibility', 'display', 'role', 'aria-label', 'aria-hidden', 'version',
])

const BAD_CSS = [
  /@import/i,
  /expression\s*\(/i,
  /javascript:/i,
  /behavior\s*:/i,
  /-moz-binding/i,
  /<\//,
  /\\/, // escapes can hide any of the above
]

function checkUrls(text, where, errors) {
  const re = /url\s*\(\s*(['"]?)([^)'"]*)\1\s*\)/gi
  let m
  while ((m = re.exec(text))) {
    if (!/^#[A-Za-z][\w-]{0,63}$/.test(m[2])) errors.push(`${where} links to "${m[2].slice(0, 40)}": only url(#id) inside the drawing is allowed.`)
  }
  if (/url\s*\(/i.test(text.replace(re, ''))) errors.push(`${where} has a url( that isn't url(#id).`)
}

function checkCss(css, errors) {
  for (const re of BAD_CSS) {
    if (re.test(css)) {
      errors.push(`its <style> holds something not allowed (${re.source.replace(/\\/g, '')}).`)
      return
    }
  }
  if (/&/.test(css)) errors.push('its <style> holds a bare &.')
  checkUrls(css, 'its <style>', errors)
}

/**
 * Checks an SVG scene. Returns `{ ok, errors, stats }`. Pure vector only:
 * no script, events, links, external URLs, <image>, <foreignObject>, or
 * <style> with @import or url() other than url(#id).
 */
export function checkSvg(svg, { limit = SVG_LIMIT } = {}) {
  const errors = []
  const stats = { tags: 0, depth: 0, links: 0 }

  if (typeof svg !== 'string' || svg.length === 0) return { ok: false, errors: ['the drawing is empty.'], stats }
  if (svg.length > limit) return { ok: false, errors: [`the drawing is ${groupDigits(svg.length)} characters; the limit is ${groupDigits(limit)}.`], stats }
  if (/<!\[CDATA\[|<!DOCTYPE|<!ENTITY|<\?/i.test(svg)) errors.push('CDATA, DOCTYPE, ENTITY and processing instructions are not allowed.')

  const stack = []
  let i = 0
  let sawRoot = false
  const n = svg.length

  while (i < n && errors.length < 12) {
    const lt = svg.indexOf('<', i)
    const text = svg.slice(i, lt === -1 ? n : lt)

    if (text.trim() !== '') {
      const parent = stack[stack.length - 1]
      if (!parent || !TEXT_TAGS.has(parent)) errors.push('text outside <style>, <title> or <desc> is not allowed.')
      else if (parent === 'style') checkCss(text, errors)
      else if (/[<&]/.test(text)) errors.push('a title or description holds < or &.')
    }
    if (lt === -1) break

    if (svg.startsWith('<!--', lt)) {
      const end = svg.indexOf('-->', lt + 4)
      if (end === -1) {
        errors.push('a comment is never closed.')
        break
      }
      const body = svg.slice(lt + 4, end)
      if (/--|</.test(body) || /href|script|url\(|@/i.test(body)) errors.push('comments must be plain words.')
      i = end + 3
      continue
    }

    if (svg[lt + 1] === '/') {
      const m = /^<\/([A-Za-z][\w-]*)\s*>/.exec(svg.slice(lt, lt + 80))
      if (!m) {
        errors.push('a closing tag is malformed.')
        break
      }
      const open = stack.pop()
      if (open !== m[1]) {
        errors.push(`</${m[1]}> closes <${open ?? 'nothing'}>.`)
        break
      }
      i = lt + m[0].length
      continue
    }

    const nameMatch = /^<([A-Za-z][\w:-]*)/.exec(svg.slice(lt, lt + 80))
    if (!nameMatch) {
      errors.push('a tag is malformed.')
      break
    }
    const tag = nameMatch[1]
    if (!TAGS.has(tag)) {
      errors.push(`<${tag}> is not allowed.`)
      break
    }
    if (!sawRoot) {
      if (tag !== 'svg' || stack.length > 0) {
        errors.push('the drawing must start with <svg>.')
        break
      }
      sawRoot = true
    } else if (stack.length === 0) {
      errors.push('only one <svg> root is allowed.')
      break
    }

    // Attributes, every value quoted.
    let j = lt + nameMatch[0].length
    const attrs = {}
    let selfClosing = false
    for (;;) {
      while (j < n && /\s/.test(svg[j])) j++
      if (svg[j] === '>') {
        j++
        break
      }
      if (svg[j] === '/' && svg[j + 1] === '>') {
        selfClosing = true
        j += 2
        break
      }
      const am = /^([A-Za-z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/.exec(svg.slice(j, j + 20000))
      if (!am) {
        errors.push(`<${tag}> has an attribute that is unquoted or malformed.`)
        j = n
        break
      }
      const name = am[1]
      const value = am[3] ?? am[4] ?? ''
      if (/^on/i.test(name)) errors.push(`event handlers such as ${name} are not allowed.`)
      else if (/href$/i.test(name)) errors.push('links (href) are not allowed.')
      else if (!ATTRS.has(name)) errors.push(`the attribute ${name} is not allowed.`)
      if (Object.prototype.hasOwnProperty.call(attrs, name)) errors.push(`<${tag}> repeats ${name}.`)
      attrs[name] = value
      if (/[<]/.test(value) || /javascript:|data:/i.test(value)) errors.push(`${name} holds something not allowed.`)
      if (name === 'style') checkCss(value, errors)
      else checkUrls(value, name, errors)
      j += am[0].length
    }
    if (errors.length > 0) break

    stats.tags++
    if (LINK_TAGS.has(tag)) stats.links++
    if (tag === 'svg' && stack.length === 0) {
      if (!attrs.viewBox || !/^\s*-?[\d.]+[\s,]+-?[\d.]+[\s,]+[\d.]+[\s,]+[\d.]+\s*$/.test(attrs.viewBox)) errors.push('the root <svg> needs a viewBox such as "0 0 1600 1000".')
      if (attrs.xmlns !== 'http://www.w3.org/2000/svg') errors.push('the root <svg> needs xmlns="http://www.w3.org/2000/svg".')
    }
    if (!selfClosing) {
      stack.push(tag)
      stats.depth = Math.max(stats.depth, stack.length)
    } else if (stack.length === 0) {
      errors.push('the root <svg> is empty.')
    }
    i = j
  }

  if (errors.length === 0) {
    if (!sawRoot) errors.push('there is no <svg> root.')
    else if (stack.length > 0) errors.push(`<${stack[stack.length - 1]}> is never closed.`)
    if (stats.depth > 100) errors.push('the drawing nests too deeply (over 100 levels).')
    if (stats.links > 256) errors.push('the drawing has over 256 patterns, masks and clip paths.')
    if (stats.depth * stats.links > 4096) errors.push('the drawing nests too deeply for its number of masks and patterns.')
  }

  return { ok: errors.length === 0, errors: [...new Set(errors)], stats }
}

/** 123456 as "123,456", without Intl. */
export function groupDigits(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/** A blank theme to start from in the Studio. */
export function blankTheme() {
  return {
    v: 1,
    id: 'my-theme',
    name: 'My theme',
    description: '',
    author: '',
    tags: [],
    roles: { accent: '#5b6cf0', danger: '#cc3f4c', success: '#3f9a5a', warning: '#b57a1c', pro: '#b0569b' },
    light: {
      surface0: '#eef0f4', surface1: '#f5f6f9', surface2: '#fcfcfd',
      textPrimary: '#191c24', textSecondary: '#3c4252', textMuted: '#555c6e',
    },
    dark: {
      surface0: '#111318', surface1: '#171a20', surface2: '#1d2028', surface3: '#252933',
      textPrimary: '#eef0f5', textSecondary: '#c6cad6', textMuted: '#a0a6b6',
    },
    scene: { kind: 'none' },
    glass: { opacity: 0.45 },
    cards: true,
  }
}

/** A safe id from any name. */
export function slugify(name) {
  const slug = String(name ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '')

  return slug || 'my-theme'
}
