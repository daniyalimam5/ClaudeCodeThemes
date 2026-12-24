// A theme's colors as the design system's palette, through makeColors.
import { makeColors } from '../make-colors.js'

function anchors(mode, withSurface3) {
  const out = {
    'surface-0': mode.surface0,
    'surface-1': mode.surface1,
    'surface-2': mode.surface2,
    'text-primary': mode.textPrimary,
    'text-secondary': mode.textSecondary,
    'text-muted': mode.textMuted,
  }
  if (withSurface3) out['surface-3'] = mode.surface3

  return out
}

/** The design system's palette for a theme, and its contrast lines. Throws on a color it can't use. */
export function themeColors(theme) {
  return makeColors({
    label: theme.name,
    roles: { ...theme.roles },
    light: { gray: { anchors: anchors(theme.light, false) } },
    dark: { gray: { anchors: anchors(theme.dark, true) } },
  })
}

/** The first line that stops Desktop painting the theme, or undefined. */
export function unpaintedLine(problems) {
  return problems.find(line => line.startsWith("Desktop won't paint"))
}

/** Every line that stops Desktop painting a theme, or a thrown error as one line. */
export function paintProblems(theme) {
  try {
    const { problems } = themeColors(theme)

    return { blocking: problems.filter(line => line.startsWith("Desktop won't paint")), notes: problems.filter(line => !line.startsWith("Desktop won't paint")) }
  } catch (error) {
    return { blocking: [String(error?.message ?? error)], notes: [] }
  }
}
