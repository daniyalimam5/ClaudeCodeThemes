// Every built-in theme, in gallery order. Agent Canvas comes first: it is
// the theme a first run applies.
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

export const DEFAULT_THEME_ID = 'agent-canvas'

export const THEMES = Object.freeze([
  agentCanvas,
  neuralNet,
  moonlitPeaks,
  aurora,
  deepOcean,
  neonRain,
  blueprint,
  paperGarden,
  retroTerminal,
  karachiSunset,
  deepSpace,
  zenSand,
])

export function findBuiltin(id) {
  return THEMES.find(theme => theme.id === id)
}
