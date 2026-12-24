// A live sketch of the app with a theme: our own drawing of a chat window,
// with the scene behind it, the veil, cards, a code block and the message box.
import { h, svgDataUrl } from './dom.js'
import { buildScene } from '../../plugin/hooks/shared/scenes/index.js'
import { customScene } from '../../plugin/hooks/shared/look.js'

const SAMPLE_CODE = [
  ['k', 'const '], ['v', 'tide'], ['', ' = '], ['n', 'await '], ['', 'moon.'], ['n', 'pull'], ['', '('], ['s', "'slow'"], ['', ')'],
]

function codeLine() {
  return h('div', { class: 'mock-code', 'aria-hidden': 'true' }, ...SAMPLE_CODE.map(([cls, text]) => (cls ? h('span', { class: cls, text }) : text)))
}

/** Builds a mock window in `container`. Returns { update(theme, mode, { still }) }. */
export function createPreview(container, { label = 'Theme preview' } = {}) {
  const scene = h('img', { class: 'mock-scene', alt: '', decoding: 'async' })
  const win = h(
    'div',
    { class: 'mock-win', role: 'img', 'aria-label': label },
    h('div', { class: 'mock-bar' }, h('i'), h('i'), h('i'), h('b', { text: 'Code' })),
    h(
      'div',
      { class: 'mock-side' },
      h('div', { class: 'mock-logo', text: 'Sessions' }),
      h('div', { class: 'mock-item on' }),
      h('div', { class: 'mock-item', style: { width: '80%' } }),
      h('div', { class: 'mock-item', style: { width: '64%' } }),
      h('div', { class: 'mock-item', style: { width: '72%' } }),
    ),
    h(
      'div',
      { class: 'mock-main' },
      scene,
      h('div', { class: 'mock-veil' }),
      h(
        'div',
        { class: 'mock-chat' },
        h('div', { class: 'mock-user', text: 'Make the tide animation slower.' }),
        h('div', { class: 'mock-tool', text: 'Edited tide.ts' }),
        h('div', { class: 'mock-reply' }, h('p', { text: 'Done. The tide now takes twelve seconds to come in.' }), h('p', { class: 'muted', text: 'One line changed:' }), codeLine()),
      ),
      h('div', { class: 'mock-box' }, h('span', { text: 'Reply…' }), h('span')),
    ),
  )
  container.replaceChildren(h('div', { class: 'mock' }, win))

  let lastSrc = ''

  const main = win.querySelector('.mock-main')
  const fit = () => {
    const scale = Math.max(main.clientWidth / 1400, main.clientHeight / 1060)
    if (scale > 0) scene.style.setProperty('transform', `scale(${scale})`)
  }
  new ResizeObserver(fit).observe(main)
  fit()

  function update(theme, mode, { still = false } = {}) {
    const m = theme[mode]
    const vars = {
      '--s0': m.surface0,
      '--s1': m.surface1,
      '--s2': m.surface2,
      '--s3': m.surface3 ?? m.surface2,
      '--t1': m.textPrimary,
      '--t2': m.textSecondary,
      '--t3': m.textMuted,
      '--accent': theme.roles.accent,
      '--danger': theme.roles.danger,
      '--success': theme.roles.success,
      '--warning': theme.roles.warning,
      '--pro': theme.roles.pro,
      '--glass': String(theme.glass?.opacity ?? 0.45),
    }
    for (const [k, v] of Object.entries(vars)) win.style.setProperty(k, v)
    win.classList.toggle('no-cards', theme.cards === false)

    const s = theme.scene ?? { kind: 'none' }
    let svg = ''
    if (s.kind === 'builtin') svg = buildScene(s.id, { mode, strength: s.strength, speed: s.speed, still })
    else if (s.kind === 'svg' && s.svg) svg = customScene(s.svg, { strength: s.strength, still })

    if (s.kind === 'gradient' && s.stops?.length >= 2) {
      // Colors are checked hex, so they are safe in a CSS value.
      main.style.setProperty('background', `linear-gradient(${s.angle ?? 180}deg, ${s.stops.join(', ')})`)
    } else {
      main.style.removeProperty('background')
    }

    if (svg) {
      const src = svgDataUrl(svg)
      if (src !== lastSrc) {
        scene.src = src
        lastSrc = src
      }
      scene.hidden = false
    } else {
      scene.hidden = true
      scene.removeAttribute('src')
      lastSrc = ''
    }
    win.querySelector('.mock-veil').hidden = !svg
  }

  return { update, element: win }
}
