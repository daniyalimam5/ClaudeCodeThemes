// Every built-in theme: valid, paints on Desktop, readable, and keeps the
// meaning of danger (red), success (green) and warning (amber).
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { SCENE_IDS, validateTheme } from '../plugin/hooks/shared/format.js'
import { contrast, hexToHsl } from '../plugin/hooks/shared/color.js'
import { themeColors } from '../plugin/hooks/shared/paint.js'

function hueIn(hex, from, to) {
  const [h, s] = hexToHsl(hex)
  if (s < 0.2) return false

  return from <= to ? h >= from && h <= to : h >= from || h <= to
}

for (const id of SCENE_IDS) {
  test(`theme ${id}`, async () => {
    const theme = (await import(`../plugin/hooks/shared/themes/${id}.js`)).default
    const result = validateTheme(theme)

    assert.ok(result.ok, result.errors?.join(' '))
    assert.equal(theme.id, id)
    assert.equal(theme.scene.kind, 'builtin')
    assert.equal(theme.scene.id, id)

    const { problems } = themeColors(result.theme)
    const unpainted = problems.filter(line => line.startsWith("Desktop won't paint"))
    assert.deepEqual(unpainted, [], 'Desktop paints it')

    for (const mode of ['light', 'dark']) {
      const m = theme[mode]
      const surfaces = Object.keys(m).filter(k => k.startsWith('surface'))
      for (const s of surfaces) {
        assert.ok(contrast(m.textPrimary, m[s]) >= 7, `${mode} textPrimary on ${s} is ${contrast(m.textPrimary, m[s]).toFixed(2)}:1, under 7:1`)
      }
      for (const s of ['surface0', 'surface2']) {
        assert.ok(contrast(m.textMuted, m[s]) >= 4.5, `${mode} textMuted on ${s} is ${contrast(m.textMuted, m[s]).toFixed(2)}:1, under 4.5:1`)
      }
    }

    assert.ok(hueIn(theme.roles.danger, 335, 22), `danger ${theme.roles.danger} stays red`)
    assert.ok(hueIn(theme.roles.success, 85, 170), `success ${theme.roles.success} stays green`)
    assert.ok(hueIn(theme.roles.warning, 25, 55), `warning ${theme.roles.warning} stays amber`)
  })
}
