// The gallery: every built-in theme as a live preview, with a filter, a
// light/dark toggle, Customize and Copy apply command.
import { $, h, copyText, segmented, reducedMotion } from './dom.js'
import { createPreview } from './preview.js'
import { THEMES } from '../../plugin/hooks/shared/themes/index.js'

export function initGallery({ onCustomize }) {
  const grid = $('#gallery-grid')
  const search = $('#gallery-search')
  const tagBox = $('#gallery-tags')
  const count = $('#gallery-count')
  let mode = 'dark'
  let tag = ''
  const cards = []

  // Cards draw their scene only once they come near the screen.
  const io =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          entries => {
            for (const entry of entries) {
              const card = cards.find(c => c.li === entry.target)
              if (card) {
                card.visible = entry.isIntersecting
                if (card.visible) card.draw()
              }
            }
          },
          { rootMargin: '300px' },
        )
      : null

  for (const theme of THEMES) {
    const holder = h('div')
    const preview = createPreview(holder, { label: `${theme.name} preview` })
    const dots = h(
      'div',
      { class: 'card-dots', 'aria-hidden': 'true' },
      ...[theme.dark.surface0, theme.roles.accent, theme.roles.pro, theme.roles.success, theme.light.surface0].map(c =>
        h('span', { class: 'dot', style: { background: c } }),
      ),
    )
    const li = h(
      'li',
      { class: 'card' },
      holder,
      h('div', { class: 'card-meta' }, h('h3', { text: theme.name }), h('p', { text: theme.description }), dots),
      h(
        'div',
        { class: 'card-actions' },
        h('button', { type: 'button', class: 'btn small primary', onClick: () => onCustomize(theme), 'aria-label': `Customize ${theme.name}` }, 'Customize'),
        h(
          'button',
          {
            type: 'button',
            class: 'btn small',
            onClick: () => copyText(`/themes ${theme.id}`, `Copied /themes ${theme.id}. Paste it in the Code tab.`),
            'aria-label': `Copy the command that applies ${theme.name}`,
          },
          'Copy apply command',
        ),
      ),
    )
    const card = {
      theme,
      li,
      visible: !io,
      drawnKey: '',
      draw() {
        const key = `${mode}|${reducedMotion()}`
        if (!card.visible || card.drawnKey === key) return
        preview.update(theme, mode, { still: reducedMotion() })
        card.drawnKey = key
      },
    }
    cards.push(card)
    grid.append(li)
    io?.observe(li)
  }

  // Only tags that group something: one that fits a single theme is what search is for.
  const all = THEMES.flatMap(t => t.tags)
  const tags = [...new Set(all)].filter(name => all.filter(t => t === name).length > 1).sort()
  const chips = ['', ...tags].map(name =>
    h('button', { type: 'button', class: 'chip', 'aria-pressed': String(name === ''), onClick: () => pickTag(name) }, name || 'All'),
  )
  tagBox.replaceChildren(...chips)

  function pickTag(name) {
    tag = name
    chips.forEach((chip, i) => chip.setAttribute('aria-pressed', String(['', ...tags][i] === name)))
    filter()
  }

  function filter() {
    const q = search.value.trim().toLowerCase()
    let shown = 0
    for (const card of cards) {
      const t = card.theme
      const text = `${t.name} ${t.description} ${t.tags.join(' ')}`.toLowerCase()
      const ok = (!q || text.includes(q)) && (!tag || t.tags.includes(tag))
      card.li.hidden = !ok
      if (ok) shown++
    }
    count.textContent = shown === cards.length ? `${shown} themes` : `${shown} of ${cards.length} themes`
  }

  search.addEventListener('input', filter)
  segmented($('#gallery-mode'), value => {
    mode = value
    cards.forEach(c => c.draw())
  })
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => cards.forEach(c => c.draw()))

  filter()
  cards.forEach(c => c.draw())

  // The hero shows one theme, larger.
  const hero = $('#hero-preview')
  const lead = THEMES.find(t => t.id === 'karachi-sunset') ?? THEMES[0]
  if (hero) createPreview(hero, { label: `${lead.name} preview` }).update(lead, 'dark', { still: reducedMotion() })
}
