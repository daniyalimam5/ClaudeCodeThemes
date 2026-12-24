// Small DOM helpers. Text always goes in as text, never as HTML, so a name
// or description from an imported theme can't become markup.

export function $(selector, root = document) {
  return root.querySelector(selector)
}

export function $$(selector, root = document) {
  return [...root.querySelectorAll(selector)]
}

/**
 * Makes an element. `attrs` keys: class, text, on<Event> handlers, data-*,
 * aria-* and plain attributes. Children are elements or strings (as text).
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue
    if (key === 'class') el.className = value
    else if (key === 'text') el.textContent = value
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value)
    else if (key === 'style') for (const [prop, v] of Object.entries(value)) el.style.setProperty(prop, v)
    else el.setAttribute(key, value === true ? '' : String(value))
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue
    el.append(typeof child === 'string' ? document.createTextNode(child) : child)
  }

  return el
}

export function svgDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

let toastTimer = 0
export function toast(message) {
  const el = $('#toast')
  if (!el) return
  el.textContent = message
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600)
}

export async function copyText(text, done = 'Copied.') {
  try {
    await navigator.clipboard.writeText(text)
    toast(done)
    return true
  } catch {
    // Clipboard blocked (an old browser or a file:// page): select it in a prompt-free way.
    const area = h('textarea', { 'aria-hidden': 'true', style: { position: 'fixed', opacity: '0' } })
    area.value = text
    document.body.append(area)
    area.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    area.remove()
    toast(ok ? done : 'Copy failed. Select the text and copy it by hand.')
    return ok
  }
}

export function download(filename, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = h('a', { href: url, download: filename })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Wires a role=radiogroup of buttons. Arrow keys move, as a radio group should. */
export function segmented(group, onPick) {
  const buttons = $$('button[role="radio"]', group)
  const set = value => {
    for (const b of buttons) {
      const on = (b.dataset.mode ?? b.dataset.value) === value
      b.setAttribute('aria-checked', String(on))
      b.tabIndex = on ? 0 : -1
    }
  }
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => {
      const value = b.dataset.mode ?? b.dataset.value
      set(value)
      onPick(value)
    })
    b.addEventListener('keydown', e => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
      if (!step) return
      e.preventDefault()
      const next = buttons[(i + step + buttons.length) % buttons.length]
      next.focus()
      next.click()
    })
  })

  return { set }
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function debounce(fn, ms) {
  let timer = 0
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }
}

export const storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key)
      return raw === null ? fallback : JSON.parse(raw)
    } catch {
      return fallback
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
      return true
    } catch {
      return false
    }
  },
}
