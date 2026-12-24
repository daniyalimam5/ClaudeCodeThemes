// Every built-in scene, by id, and one cached way to build them.
import { renderScene } from './kit.js'
import agentCanvas from './agent-canvas.js'
import neuralNet from './neural-net.js'
import moonlitPeaks from './moonlit-peaks.js'
import aurora from './aurora.js'
import deepOcean from './deep-ocean.js'
import neonRain from './neon-rain.js'
import blueprint from './blueprint.js'
import paperGarden from './paper-garden.js'
import retroTerminal from './retro-terminal.js'
import karachiSunset from './karachi-sunset.js'
import deepSpace from './deep-space.js'
import zenSand from './zen-sand.js'

export const SCENES = Object.freeze({
  'agent-canvas': agentCanvas,
  'neural-net': neuralNet,
  'moonlit-peaks': moonlitPeaks,
  aurora,
  'deep-ocean': deepOcean,
  'neon-rain': neonRain,
  blueprint,
  'paper-garden': paperGarden,
  'retro-terminal': retroTerminal,
  'karachi-sunset': karachiSunset,
  'deep-space': deepSpace,
  'zen-sand': zenSand,
})

const cache = new Map()

/**
 * The SVG of a built-in scene, built once per set of options.
 * @param id a scene id
 * @param options mode, strength, speed, still (see renderScene)
 */
export function buildScene(id, options = {}) {
  const def = SCENES[id]
  if (!def) return ''
  const key = `${id}|${options.mode ?? 'auto'}|${options.strength ?? 'medium'}|${options.speed ?? 1}|${options.still ? 1 : 0}`
  let svg = cache.get(key)
  if (svg === undefined) {
    svg = renderScene(def, options)
    if (cache.size > 64) cache.clear()
    cache.set(key, svg)
  }

  return svg
}

export function sceneAlt(id) {
  return SCENES[id]?.alt ?? 'A theme backdrop'
}

export function sceneName(id) {
  return SCENES[id]?.name ?? id
}
