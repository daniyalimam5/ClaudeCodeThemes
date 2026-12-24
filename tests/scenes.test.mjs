// Every built-in scene: passes the strict SVG check in every mode, stays
// under the size budget, has a light and a dark palette, slow motion, and a
// still frame with no motion at all.
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { SCENE_IDS, checkSvg } from '../plugin/hooks/shared/format.js'
import { renderScene } from '../plugin/hooks/shared/scenes/kit.js'

const BUDGET = 60000

for (const id of SCENE_IDS) {
  test(`scene ${id}`, async () => {
    const def = (await import(`../plugin/hooks/shared/scenes/${id}.js`)).default

    assert.equal(def.id, id, 'its id matches its file name')
    assert.ok(def.name && def.alt, 'it has a name and alt text')
    assert.ok(def.colors.dark && def.colors.light, 'it has dark and light colors')
    assert.deepEqual(Object.keys(def.colors.light).sort(), Object.keys(def.colors.dark).sort(), 'both modes name the same colors')

    for (const mode of ['auto', 'light', 'dark']) {
      for (const still of [false, true]) {
        for (const strength of ['low', 'high']) {
          const svg = renderScene(def, { mode, still, strength, speed: 1 })
          const result = checkSvg(svg)
          assert.ok(result.ok, `${mode}${still ? ' still' : ''}: ${result.errors.join(' ')}`)
          assert.ok(svg.length < BUDGET, `${mode}: ${svg.length} characters is over ${BUDGET}`)
          assert.ok(result.stats.depth < 40, 'shallow nesting')
          assert.ok(!/undefined|NaN/.test(svg), 'no undefined or NaN in the markup')
          if (still) assert.ok(!/@keyframes|animation\s*:/.test(svg), 'a still scene has no motion')
        }
      }
    }

    const auto = renderScene(def, { mode: 'auto' })
    assert.match(auto, /@media \(prefers-color-scheme: light\)/)
    assert.match(auto, /@keyframes/, 'it moves')
    assert.match(auto, /preserveAspectRatio="xMidYMid slice"/)
    assert.notEqual(renderScene(def, { mode: 'light' }), renderScene(def, { mode: 'dark' }))

    // Slow motion only: no animation shorter than two seconds at normal speed.
    for (const m of auto.matchAll(/animation(?:-duration)?\s*:\s*(?:[a-z][\w-]*\s+)?(-?[\d.]+)s/g)) {
      assert.ok(Number(m[1]) >= 2, `an animation of ${m[1]}s is too fast`)
    }
    // Speed changes durations.
    assert.notEqual(renderScene(def, { speed: 2 }), auto)
  })
}
