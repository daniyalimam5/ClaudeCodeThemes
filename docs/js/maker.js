// The theme maker: start from a theme, change colors, pick a wallpaper or
// trace your own image, check readability, and export.
import { $, $$, h, copyText, debounce, download, segmented, storage, toast, reducedMotion } from './dom.js'
import { createPreview } from './preview.js'
import { traceImage, extractPalette } from './trace-core.js'
import { THEMES } from '../../plugin/hooks/shared/themes/index.js'
import { SCENES } from '../../plugin/hooks/shared/scenes/index.js'
import { SCENE_IDS, blankTheme, groupDigits, slugify, validateTheme } from '../../plugin/hooks/shared/format.js'
import { contrastReport, fixContrast, paletteFromColor, paletteFromColors } from '../../plugin/hooks/shared/color.js'
import { paintProblems } from '../../plugin/hooks/shared/paint.js'
import { encodeShareCode, decodeShareCode, base64urlEncode, base64urlDecode, utf8Encode, utf8Decode } from '../../plugin/hooks/shared/sharecode.js'

const DRAFT_KEY = 'cct.draft'
const DRAFTS_KEY = 'cct.drafts'
const MAX_DRAFTS = 12
const MAX_HISTORY = 100
const MAX_FILE = 30 * 1024 * 1024
const WORK_SIDE = 480

const MODE_FIELDS = {
  dark: [
    ['surface0', 'Background'],
    ['surface1', 'Cards'],
    ['surface2', 'Panels'],
    ['surface3', 'Menus, your messages'],
    ['textPrimary', 'Text'],
    ['textSecondary', 'Secondary text'],
    ['textMuted', 'Muted text'],
  ],
  light: [
    ['surface0', 'Background'],
    ['surface1', 'Cards'],
    ['surface2', 'Panels, your messages'],
    ['textPrimary', 'Text'],
    ['textSecondary', 'Secondary text'],
    ['textMuted', 'Muted text'],
  ],
}
const ROLE_FIELDS = [
  ['accent', 'Accent'],
  ['pro', 'Highlight'],
  ['danger', 'Danger, a red'],
  ['success', 'Success, a green'],
  ['warning', 'Warning, an amber'],
]
const TEXT_NAMES = { textPrimary: 'Text', textSecondary: 'Secondary', textMuted: 'Muted' }
const SURFACE_NAMES = { surface0: 'background', surface1: 'cards', surface2: 'panels', surface3: 'menus' }

const clone = value => JSON.parse(JSON.stringify(value))

export function initMaker() {
  const preview = createPreview($('#maker-preview'), { label: 'Your theme, previewed' })
  let draft = clone(THEMES[0])
  let origin = clone(THEMES[0])
  let past = []
  let future = []
  let lastKey = ''
  let lastTime = 0
  let editMode = 'dark'
  let previewMode = 'dark'
  const memory = { builtin: { id: 'agent-canvas', speed: 1 }, gradient: { stops: ['#1b1440', '#5b2a6e', '#e0765a'], angle: 160 } }
  let image = null
  let traced = null
  let imagePalette = []
  let applyAfterTrace = false
  let wantColorsAfterLoad = false

  // ---------------------------------------------------------------- history

  function commit(next, key = '') {
    const now = Date.now()
    if (!(key && key === lastKey && now - lastTime < 900)) {
      past.push(JSON.stringify(draft))
      if (past.length > MAX_HISTORY) past.shift()
    }
    lastKey = key
    lastTime = now
    future = []
    draft = next
    render()
  }

  function change(mutate, key) {
    const next = clone(draft)
    mutate(next)
    commit(next, key)
  }

  function undo() {
    if (!past.length) return
    future.push(JSON.stringify(draft))
    draft = JSON.parse(past.pop())
    lastKey = ''
    render()
    say('Undone.')
  }

  function redo() {
    if (!future.length) return
    past.push(JSON.stringify(draft))
    draft = JSON.parse(future.pop())
    lastKey = ''
    render()
    say('Redone.')
  }

  function load(theme, note) {
    past = []
    future = []
    lastKey = ''
    draft = clone(theme)
    origin = clone(theme)
    if (draft.scene.kind === 'builtin') memory.builtin = { id: draft.scene.id, speed: draft.scene.speed ?? 1 }
    if (draft.scene.kind === 'gradient') memory.gradient = { stops: [...draft.scene.stops], angle: draft.scene.angle ?? 180 }
    render()
    if (note) say(note)
  }

  // ---------------------------------------------------------------- status

  const status = $('#status')
  function say(text) {
    status.textContent = text
  }

  // ---------------------------------------------------------------- start

  const startFrom = $('#start-from')
  startFrom.replaceChildren(h('option', { value: '' }, 'Blank'), ...THEMES.map(t => h('option', { value: t.id }, t.name)))
  startFrom.value = 'agent-canvas'
  $('#start-apply').addEventListener('click', () => {
    const base = THEMES.find(t => t.id === startFrom.value)
    if (base) {
      const copy = clone(base)
      copy.id = `${base.id}-mine`
      copy.name = `${base.name} (mine)`.slice(0, 40)
      copy.author = ''
      load(copy, `Started from ${base.name}.`)
    } else {
      load(blankTheme(), 'Started from blank.')
    }
  })

  const nameInput = $('#f-name')
  const descInput = $('#f-description')
  const authorInput = $('#f-author')
  nameInput.addEventListener('input', () =>
    change(d => {
      d.name = nameInput.value.slice(0, 40)
      d.id = slugify(d.name)
    }, 'name'),
  )
  descInput.addEventListener('input', () => change(d => (d.description = descInput.value.slice(0, 200)), 'desc'))
  authorInput.addEventListener('input', () => change(d => (d.author = authorInput.value.slice(0, 60)), 'author'))

  // ---------------------------------------------------------------- colors

  function swatch(label, get, set, key) {
    const color = h('input', { type: 'color', 'aria-label': `${label} color picker` })
    const text = h('input', { type: 'text', inputmode: 'text', spellcheck: 'false', maxlength: '7', 'aria-label': `${label} hex value` })
    color.addEventListener('input', () => {
      text.value = color.value
      text.removeAttribute('aria-invalid')
      change(d => set(d, color.value.toLowerCase()), key)
    })
    text.addEventListener('input', () => {
      const v = text.value.trim()
      const hex = /^#?[0-9a-f]{6}$/i.test(v) ? `#${v.replace('#', '').toLowerCase()}` : ''
      if (!hex) {
        text.setAttribute('aria-invalid', 'true')
        return
      }
      text.removeAttribute('aria-invalid')
      color.value = hex
      change(d => set(d, hex), key)
    })
    const el = h('div', { class: 'swatch' }, color, h('label', { class: 'swatch-text' }, h('span', { text: label }), text))
    el.sync = () => {
      const v = get(draft)
      if (document.activeElement !== text) text.value = v
      if (document.activeElement !== color) color.value = v
    }
    return el
  }

  const modeBox = $('#mode-colors')
  const roleBox = $('#role-colors')
  let modeSwatches = []
  const roleSwatches = ROLE_FIELDS.map(([k, label]) => swatch(label, d => d.roles[k], (d, v) => (d.roles[k] = v), `role-${k}`))
  roleBox.append(...roleSwatches)

  function buildModeSwatches() {
    modeSwatches = MODE_FIELDS[editMode].map(([k, label]) => swatch(label, d => d[editMode][k], (d, v) => (d[editMode][k] = v), `${editMode}-${k}`))
    modeBox.replaceChildren(h('legend', { class: 'sr-only', text: `${editMode === 'dark' ? 'Dark' : 'Light'} mode colors` }), ...modeSwatches)
  }
  buildModeSwatches()

  segmented($('#edit-mode'), value => {
    editMode = value
    buildModeSwatches()
    previewMode = value
    previewSeg.set(value)
    render()
  })

  $('#seed-apply').addEventListener('click', () => {
    const seed = $('#seed-color').value
    const p = paletteFromColor(seed)
    change(d => Object.assign(d, { roles: p.roles, light: p.light, dark: p.dark }))
    say('Colors made from one color.')
  })

  function useImageColors() {
    if (!imagePalette.length) return false
    const p = paletteFromColors(imagePalette)
    change(d => Object.assign(d, { roles: p.roles, light: p.light, dark: p.dark }))
    say('Colors taken from your picture.')
    return true
  }
  $('#image-colors').addEventListener('click', () => {
    if (!useImageColors()) {
      wantColorsAfterLoad = true
      $('#image-panel').open = true
      $('#file').click()
    }
  })

  $('#fix-contrast').addEventListener('click', () => {
    const fixed = fixContrast(draft)
    change(d => Object.assign(d, { light: fixed.light, dark: fixed.dark }))
    say('Text colors adjusted so they read well.')
  })

  // ---------------------------------------------------------------- scene

  const sceneSelect = $('#scene-id')
  sceneSelect.replaceChildren(...SCENE_IDS.map(id => h('option', { value: id }, SCENES[id].name)))
  sceneSelect.addEventListener('change', () => {
    memory.builtin.id = sceneSelect.value
    change(d => (d.scene = { kind: 'builtin', id: sceneSelect.value, strength: d.scene.strength ?? 'medium', speed: d.scene.speed ?? memory.builtin.speed }))
  })
  const speed = $('#scene-speed')
  speed.addEventListener('input', () => {
    memory.builtin.speed = Number(speed.value)
    change(d => {
      if (d.scene.kind === 'builtin') d.scene.speed = Number(speed.value)
    }, 'speed')
  })

  $$('input[name="scene-kind"]').forEach(radio =>
    radio.addEventListener('change', () => {
      if (!radio.checked) return
      const kind = radio.value
      change(d => {
        const strength = d.scene.strength ?? 'medium'
        if (kind === 'builtin') d.scene = { kind, id: memory.builtin.id, strength, speed: memory.builtin.speed }
        else if (kind === 'gradient') d.scene = { kind, stops: [...memory.gradient.stops], angle: memory.gradient.angle }
        else if (kind === 'svg') d.scene = { kind, svg: traced?.svg ?? d.scene.svg ?? '', strength }
        else d.scene = { kind: 'none' }
      })
    }),
  )

  const stopBox = $('#gradient-stops')
  let stopEls = []
  function buildStops() {
    const stops = draft.scene.kind === 'gradient' ? draft.scene.stops : memory.gradient.stops
    // Rebuild only when the number of stops changes, so an open color picker stays open.
    if (stopEls.length === stops.length) {
      stopEls.forEach(e => e.sync())
      return
    }
    const els = stops.map((_, i) =>
      swatch(`Color ${i + 1}`, d => (d.scene.kind === 'gradient' ? d.scene.stops[i] : '#000000'), (d, v) => {
        if (d.scene.kind === 'gradient') d.scene.stops[i] = v
        memory.gradient.stops[i] = v
      }, `stop-${i}`),
    )
    stopBox.replaceChildren(...els)
    stopEls = els
    els.forEach(e => e.sync())
  }
  $('#stop-add').addEventListener('click', () =>
    change(d => {
      if (d.scene.kind !== 'gradient' || d.scene.stops.length >= 8) return
      d.scene.stops.push(d.scene.stops[d.scene.stops.length - 1])
      memory.gradient.stops = [...d.scene.stops]
    }),
  )
  $('#stop-remove').addEventListener('click', () =>
    change(d => {
      if (d.scene.kind !== 'gradient' || d.scene.stops.length <= 2) return
      d.scene.stops.pop()
      memory.gradient.stops = [...d.scene.stops]
    }),
  )
  const angle = $('#gradient-angle')
  angle.addEventListener('input', () =>
    change(d => {
      if (d.scene.kind === 'gradient') d.scene.angle = Number(angle.value)
      memory.gradient.angle = Number(angle.value)
    }, 'angle'),
  )

  const strengthSeg = segmented($('#strength'), value =>
    change(d => {
      if (d.scene.kind === 'builtin' || d.scene.kind === 'svg') d.scene.strength = value
    }),
  )
  const glass = $('#glass')
  glass.addEventListener('input', () => change(d => (d.glass = { opacity: Number(glass.value) }), 'glass'))
  const cards = $('#cards')
  cards.addEventListener('change', () => change(d => (d.cards = cards.checked)))

  const previewSeg = segmented($('#preview-mode'), value => {
    previewMode = value
    renderPreview()
  })

  // ---------------------------------------------------------------- own image

  const drop = $('#drop')
  const fileInput = $('#file')
  const tools = $('#image-tools')
  let worker = null
  let jobId = 0
  try {
    worker = new Worker(new URL('./trace-worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = event => onTraced(event.data)
    worker.onerror = () => {
      worker = null
    }
  } catch {
    worker = null
  }

  drop.addEventListener('click', () => fileInput.click())
  drop.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      fileInput.click()
    }
  })
  fileInput.addEventListener('change', () => {
    if (fileInput.files?.[0]) readFile(fileInput.files[0])
    fileInput.value = ''
  })
  for (const type of ['dragenter', 'dragover']) {
    drop.addEventListener(type, e => {
      e.preventDefault()
      drop.classList.add('over')
    })
  }
  for (const type of ['dragleave', 'drop']) drop.addEventListener(type, () => drop.classList.remove('over'))
  drop.addEventListener('drop', e => {
    e.preventDefault()
    const file = [...(e.dataTransfer?.files ?? [])].find(f => f.type.startsWith('image/'))
    if (file) readFile(file)
    else toast('That is not a picture. Try a PNG, JPEG, WebP or GIF.')
  })
  // Keep a picture dropped anywhere else from opening in the tab.
  window.addEventListener('dragover', e => e.preventDefault())
  window.addEventListener('drop', e => e.preventDefault())
  document.addEventListener('paste', e => {
    const target = e.target
    if (target instanceof HTMLInputElement && target.type === 'text') return
    const file = [...(e.clipboardData?.files ?? [])].find(f => f.type.startsWith('image/'))
    if (file) {
      e.preventDefault()
      $('#image-panel').open = true
      readFile(file)
    }
  })

  async function readFile(file) {
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
      toast('Use a PNG, JPEG, WebP or GIF picture.')
      return
    }
    if (file.size > MAX_FILE) {
      toast('That picture is over 30 MB. Try a smaller one.')
      return
    }
    say('Reading your picture…')
    try {
      const url = URL.createObjectURL(file)
      const img = await loadImage(url)
      const scale = Math.min(1, WORK_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(1, Math.round(img.naturalWidth * scale))
      const hgt = Math.max(1, Math.round(img.naturalHeight * scale))
      const canvas = h('canvas', { width: w, height: hgt })
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0, w, hgt)
      const data = ctx.getImageData(0, 0, w, hgt)
      image = { width: w, height: hgt, data: data.data }
      const thumb = $('#thumb')
      if (thumb.src.startsWith('blob:')) URL.revokeObjectURL(thumb.src)
      thumb.src = url
      $('#image-meta').textContent = `${img.naturalWidth} × ${img.naturalHeight} pixels, read on this device.`
      tools.hidden = false
      imagePalette = extractPalette(image, 6)
      showPalette()
      // A new picture goes straight onto the preview, colors and all; Undo takes it back.
      wantColorsAfterLoad = false
      useImageColors()
      applyAfterTrace = true
      trace()
    } catch {
      toast("Couldn't read that picture.")
      say('')
    }
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = url
    })
  }

  function showPalette() {
    $('#image-palette').replaceChildren(...imagePalette.map(c => h('span', { title: c, style: { background: c } })))
  }

  const sliders = {
    detail: $('#t-detail'),
    colors: $('#t-colors'),
    dim: $('#t-dim'),
    softness: $('#t-soft'),
    cx: $('#t-cx'),
    cy: $('#t-cy'),
  }
  const outputs = {
    detail: [$('#t-detail-out'), v => v],
    colors: [$('#t-colors-out'), v => v],
    dim: [$('#t-dim-out'), v => `${Math.round(v * 100)}%`],
    softness: [$('#t-soft-out'), v => `${Math.round(v * 100)}%`],
    cx: [$('#t-cx-out'), v => `${Math.round(v * 100)}%`],
    cy: [$('#t-cy-out'), v => `${Math.round(v * 100)}%`],
  }
  function showSliders() {
    for (const [k, [out, fmt]] of Object.entries(outputs)) out.textContent = fmt(Number(sliders[k].value))
  }
  const traceSoon = debounce(trace, 220)
  for (const el of Object.values(sliders)) el.addEventListener('input', () => {
    showSliders()
    traceSoon()
  })
  $$('input[name="trace-style"]').forEach(r => r.addEventListener('change', trace))
  showSliders()

  function traceOptions() {
    return {
      style: $('input[name="trace-style"]:checked')?.value ?? 'poster',
      detail: Number(sliders.detail.value),
      colors: Number(sliders.colors.value),
      dim: Number(sliders.dim.value),
      softness: Number(sliders.softness.value),
      crop: { x: Number(sliders.cx.value), y: Number(sliders.cy.value) },
    }
  }

  function trace() {
    if (!image) return
    const id = ++jobId
    const options = traceOptions()
    say('Tracing…')
    $('#budget-text').textContent = 'Tracing your picture…'
    if (worker) {
      worker.postMessage({ id, image, options })
    } else {
      // No worker (an old browser, or the page opened from a file): trace here.
      setTimeout(() => {
        try {
          onTraced({ id, ok: true, result: traceImage(image, options), palette: imagePalette })
        } catch (error) {
          onTraced({ id, ok: false, error: String(error) })
        }
      }, 0)
    }
  }

  function onTraced(message) {
    if (message.id !== jobId) return
    if (!message.ok) {
      say('')
      $('#budget-text').textContent = `Tracing failed: ${message.error}`
      return
    }
    traced = message.result
    const pct = Math.min(100, Math.round((traced.length / traced.budget) * 100))
    const meter = $('#budget-meter')
    meter.setAttribute('aria-valuenow', String(pct))
    meter.classList.toggle('near', pct > 85)
    $('#budget-fill').style.setProperty('width', `${pct}%`)
    let text = `${groupDigits(traced.length)} of ${groupDigits(traced.budget)} characters, so it fits.`
    if (traced.lowered) {
      text += ` To fit, the detail went down to ${traced.detail}${traced.colors !== Number(sliders.colors.value) ? ` and the colors to ${traced.colors}` : ''}.`
    }
    $('#budget-text').textContent = text
    say('')
    if (applyAfterTrace) {
      applyAfterTrace = false
      useImage()
    } else if (draft.scene.kind === 'svg') change(d => (d.scene.svg = traced.svg), 'trace')
    else render()
  }

  function useImage() {
    if (!traced) return
    change(d => {
      if (d.scene.kind !== 'svg') {
        d.name = 'My picture'
        d.description = 'A theme made from my own picture.'
        d.author = ''
        d.glass = { ...d.glass, opacity: 0.3 }
      }
      d.scene = { kind: 'svg', svg: traced.svg, strength: 'high' }
    })
    say('Your picture is the wallpaper.')
  }
  $('#use-image').addEventListener('click', useImage)
  $('#hero-photo')?.addEventListener('click', () => {
    $('#image-panel').open = true
    $('#maker').scrollIntoView()
    fileInput.click()
  })
  $('#use-image-colors').addEventListener('click', useImageColors)
  $('#clear-image').addEventListener('click', () => {
    image = null
    traced = null
    imagePalette = []
    tools.hidden = true
    const thumb = $('#thumb')
    if (thumb.src.startsWith('blob:')) URL.revokeObjectURL(thumb.src)
    thumb.removeAttribute('src')
    render()
    say('Picture removed from the Studio.')
  })

  // ---------------------------------------------------------------- export

  function checked() {
    const result = validateTheme(draft)
    if (!result.ok) return { ok: false, lines: result.errors }
    const paint = paintProblems(result.theme)
    if (paint.blocking.length) return { ok: false, lines: [...paint.blocking, 'Press Fix contrast in step 3 to repair it.'] }
    return { ok: true, theme: result.theme }
  }

  function showProblems(lines) {
    const box = $('#export-problems')
    box.hidden = !lines
    box.textContent = lines ? `Not ready yet: ${lines.slice(0, 4).join(' ')}` : ''
  }

  $('#download').addEventListener('click', () => {
    const c = checked()
    if (!c.ok) return showProblems(c.lines)
    showProblems(null)
    download(`${c.theme.id}.json`, `${JSON.stringify(c.theme, null, 2)}\n`)
    toast(`Saved ${c.theme.id}.json`)
  })
  $('#copy-code').addEventListener('click', () => {
    const c = checked()
    if (!c.ok) return showProblems(c.lines)
    showProblems(null)
    const code = encodeShareCode(c.theme)
    if (!code) return toast('Themes with your own image travel as a file. Use Download theme file.')
    copyText(code, 'Share code copied. Paste it after /themes import in the Code tab.')
  })
  $('#copy-link').addEventListener('click', () => {
    const c = checked()
    if (!c.ok) return showProblems(c.lines)
    showProblems(null)
    const link = `${location.origin}${location.pathname}#t=${base64urlEncode(utf8Encode(JSON.stringify(c.theme)))}`
    copyText(link, link.length > 8000 ? 'Link copied. It is long because it holds your picture.' : 'Share link copied. Whoever opens it gets this theme in the Studio.')
  })

  function renderExport() {
    const c = checked()
    const code = c.ok ? encodeShareCode(c.theme) : null
    const isImage = draft.scene.kind === 'svg'
    $('#copy-code').setAttribute('aria-disabled', String(!code))
    $('#export-note').textContent = isImage
      ? 'Themes with your own image are too big for a share code: download the file and import it.'
      : code
        ? `The share code is ${groupDigits(code.length)} characters.`
        : ''
    const id = slugify(draft.name)
    const steps = $('#export-steps')
    steps.replaceChildren(
      h('li', {}, 'Install the plugin once (see Install below).'),
      h('li', {}, 'Download the theme file, then type in the Code tab: ', h('code', { text: `/themes import ~/Downloads/${id}.json` })),
      ...(isImage ? [] : [h('li', {}, 'Or copy the share code and type ', h('code', { text: '/themes import ' }), ' followed by the code.')]),
      h('li', {}, 'Switch any time with ', h('code', { text: `/themes ${id}` }), ' or the picker: ', h('code', { text: '/themes' }), '.'),
    )
  }

  // ---------------------------------------------------------------- drafts

  function saveCurrent() {
    const ok = storage.set(DRAFT_KEY, { draft, origin })
    $('#saved-state').textContent = ok ? 'Draft saved in this browser' : 'Draft not saved: storage is full or off'
  }
  const saveSoon = debounce(saveCurrent, 400)

  function drafts() {
    const list = storage.get(DRAFTS_KEY, [])
    return Array.isArray(list) ? list : []
  }
  function renderDrafts() {
    const list = drafts()
    $('#draft-list').replaceChildren(
      ...list.map((item, i) => {
        const result = validateTheme(item.theme)
        return h(
          'li',
          {},
          h('span', { text: `${result.ok ? result.theme.name : 'Damaged draft'} · ${new Date(item.savedAt).toLocaleDateString()}` }),
          h('button', { type: 'button', class: 'btn small', disabled: !result.ok, onClick: () => result.ok && load(result.theme, `Opened ${result.theme.name}.`), 'aria-label': `Open draft ${result.ok ? result.theme.name : i + 1}` }, 'Open'),
          h('button', { type: 'button', class: 'btn small', onClick: () => removeDraft(i), 'aria-label': `Delete draft ${result.ok ? result.theme.name : i + 1}` }, 'Delete'),
        )
      }),
    )
  }
  function removeDraft(i) {
    const list = drafts()
    list.splice(i, 1)
    storage.set(DRAFTS_KEY, list)
    renderDrafts()
  }
  $('#draft-save').addEventListener('click', () => {
    const list = [{ savedAt: Date.now(), theme: clone(draft) }, ...drafts()].slice(0, MAX_DRAFTS)
    if (storage.set(DRAFTS_KEY, list)) toast('Draft saved in this browser.')
    else toast('Not saved: this browser has no room left. Delete an old draft.')
    renderDrafts()
  })

  // ---------------------------------------------------------------- render

  const renderChecks = debounce(() => {
    const rows = contrastReport(draft)
    const list = $('#ratios')
    list.replaceChildren(
      ...rows
        .filter(r => r.mode === previewMode)
        .map(r =>
          h(
            'li',
            { class: r.isOk ? 'pass' : 'fail' },
            h('span', { text: `${TEXT_NAMES[r.text]} on ${SURFACE_NAMES[r.on]}` }),
            h('b', { text: `${r.ratio.toFixed(1)}:1 ${r.isOk ? '✓' : `needs ${r.target}`}` }),
          ),
        ),
    )
    const paint = paintProblems(draft)
    const state = $('#paint-state')
    const failing = rows.filter(r => !r.isOk).length
    if (paint.blocking.length) {
      state.className = 'paint-state bad'
      state.textContent = `The app would ignore this theme: ${paint.blocking[0]} Press Fix contrast.`
    } else if (failing) {
      state.className = 'paint-state'
      state.textContent = `The app will paint it, but ${failing} text pairing${failing > 1 ? 's are' : ' is'} hard to read. Showing ${previewMode} mode.`
    } else {
      state.className = 'paint-state ok'
      state.textContent = `Reads well in both modes. Showing ${previewMode} mode figures.`
    }
    renderExport()
  }, 120)

  function renderPreview() {
    preview.update(draft, previewMode, { still: reducedMotion() })
  }

  function setRadio(name, value) {
    $$(`input[name="${name}"]`).forEach(r => (r.checked = r.value === value))
  }

  function render() {
    if (document.activeElement !== nameInput) nameInput.value = draft.name
    if (document.activeElement !== descInput) descInput.value = draft.description ?? ''
    if (document.activeElement !== authorInput) authorInput.value = draft.author ?? ''
    modeSwatches.forEach(s => s.sync())
    roleSwatches.forEach(s => s.sync())

    const s = draft.scene
    setRadio('scene-kind', s.kind)
    const svgRadio = $('input[name="scene-kind"][value="svg"]')
    svgRadio.disabled = !traced && !(s.kind === 'svg' && s.svg)
    $('#svg-hint').textContent = traced || s.kind === 'svg' ? 'Your traced picture is the wallpaper. Change it in step 2.' : 'Load a picture in step 2 to use it here.'
    $('#scene-builtin').hidden = s.kind !== 'builtin'
    $('#scene-svg').hidden = s.kind !== 'svg'
    $('#scene-gradient').hidden = s.kind !== 'gradient'
    $('#strength-wrap').hidden = !(s.kind === 'builtin' || s.kind === 'svg')
    if (s.kind === 'builtin') {
      sceneSelect.value = s.id
      speed.value = String(s.speed ?? 1)
      $('#speed-out').textContent = `${s.speed ?? 1}×`
    }
    if (s.kind === 'gradient') {
      buildStops()
      angle.value = String(s.angle ?? 180)
      $('#angle-out').textContent = `${s.angle ?? 180}°`
    }
    strengthSeg.set(s.strength ?? 'medium')
    glass.value = String(draft.glass?.opacity ?? 0.45)
    $('#glass-out').textContent = `${Math.round((draft.glass?.opacity ?? 0.45) * 100)}%`
    cards.checked = draft.cards !== false

    $('#undo').disabled = past.length === 0
    $('#redo').disabled = future.length === 0
    renderPreview()
    renderChecks()
    saveSoon()
  }

  $('#undo').addEventListener('click', undo)
  $('#redo').addEventListener('click', redo)
  $('#reset').addEventListener('click', () => {
    commit(clone(origin))
    say('Back to where this draft started.')
  })
  document.addEventListener('keydown', e => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return
    const t = e.target
    if (t instanceof HTMLInputElement && (t.type === 'text' || t.type === 'search')) return
    if (t instanceof HTMLTextAreaElement) return
    e.preventDefault()
    if (e.shiftKey) redo()
    else undo()
  })

  // ---------------------------------------------------------------- boot

  const saved = storage.get(DRAFT_KEY, null)
  const fromSaved = saved && validateTheme(saved.draft)
  if (fromSaved?.ok) {
    const back = validateTheme(saved.origin)
    load(fromSaved.theme)
    if (back.ok) origin = back.theme
  } else {
    render()
  }
  renderDrafts()

  return {
    customize(theme) {
      const copy = clone(theme)
      copy.id = `${theme.id}-mine`
      copy.name = `${theme.name} (mine)`.slice(0, 40)
      copy.author = ''
      startFrom.value = theme.id
      load(copy, `Customizing ${theme.name}.`)
      document.getElementById('maker').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' })
      nameInput.focus({ preventScroll: true })
    },
    /** Opens a theme from a share link's hash, if there is one. */
    openFromHash(hash) {
      let result = null
      if (hash.startsWith('#t=')) {
        const bytes = base64urlDecode(hash.slice(3))
        if (bytes) {
          try {
            result = validateTheme(JSON.parse(utf8Decode(bytes)))
          } catch {
            result = { ok: false, errors: ['The link is damaged.'] }
          }
        } else result = { ok: false, errors: ['The link is damaged.'] }
      } else if (hash.startsWith('#theme=')) {
        result = decodeShareCode(decodeURIComponent(hash.slice(7)))
      }
      if (!result) return false
      if (result.ok) {
        load(result.theme, `Opened the shared theme ${result.theme.name}.`)
        toast(`Opened ${result.theme.name} from the link.`)
        document.getElementById('maker').scrollIntoView()
      } else {
        toast(`That link's theme can't be used: ${result.errors[0]}`)
      }
      return true
    },
  }
}
