# ClaudeCodeThemes

**Turn your photo into a Claude theme.** Animated wallpapers and matching colors for the **Code tab of the Claude desktop app**. Twelve original, slowly moving scenes, each with a light and a dark version, an in-app picker, and a free web Studio where you can change any theme or make your own from one color or your own picture.

**[Open the Studio](https://daniyalimam5.github.io/ClaudeCodeThemes/)** to try it, nothing to install.

![The ClaudeCodeThemes Studio with the Karachi Sunset theme](docs/images/studio.png)

> Unofficial. ClaudeCodeThemes is not affiliated with or endorsed by Anthropic.

## Install

In the **desktop app**: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `daniyalimam5/ClaudeCodeThemes`, then **Add plugin**.

At the prompt of a **terminal** session:

```
/plugin install claudecodethemes --marketplace daniyalimam5/ClaudeCodeThemes
```

Answer `y` to add the marketplace, then pick a scope (user is the usual choice). From a shell, the same is `claude plugin install claudecodethemes --marketplace daniyalimam5/ClaudeCodeThemes`.

Built with Claude Code 2.1.355. If nothing shows, update the desktop app first.

The first session after installing shows **Agent Canvas**. Type `/themes` to pick another.

## Commands

| Command | What it does |
| --- | --- |
| `/themes` | Opens the picker: the current theme, every theme with its colors and an Apply button, Surprise me, wallpaper strength, animation, readable cards, Turn off, and import. |
| `/themes <name>` | Applies a theme by name, such as `/themes aurora` or `/themes karachi`. |
| `/themes list` | Lists every theme and marks the one showing. |
| `/themes random` | Picks a theme you aren't using. |
| `/themes off` | Gives the app its own look back. The plugin then leaves the theme alone until you turn it on. |
| `/themes on` | Brings your theme back. |
| `/themes import <path or code>` | Adds a theme from a `.json` file or a share code that starts with `cct1.`. |
| `/themes remove <name>` | Removes a theme you imported. Built-in themes stay. |
| `/themes strength low\|medium\|high` | How strongly the wallpaper shows through. |
| `/themes animation on\|off` | Off holds the scene still, as a finished picture. |
| `/themes cards on\|off` | Solid backgrounds behind messages, for easy reading. On by default. |

Your choices are saved and come back in every new session.

## Themes

![Gallery of the twelve themes](docs/images/gallery.png)

| Theme | The scene |
| --- | --- |
| Agent Canvas | An AI agent workflow runs beside lines of code that type themselves in. |
| Neural Net | Layered network nodes with soft signals moving along weighted links. |
| Moonlit Peaks | Mountain ridges, drifting mist and a high moon; a pale dawn by day. |
| Aurora | Curtains of northern light sway over a snowy treeline. |
| Deep Ocean | Light rays, rising bubbles, swaying kelp, fish and jellyfish. |
| Neon Rain | A rainy city night with abstract neon signs and slow rain. |
| Blueprint | A technical drawing: turning gears, a compass rose and lines that draw themselves. |
| Paper Garden | Cut-paper leaves and flowers grow in from the edges; petals drift. |
| Retro Terminal | A CRT phosphor screen with scanlines and a softly blinking cursor. |
| Karachi Sunset | The Arabian Sea at sunset, a coastal skyline and kites in the sky. |
| Deep Space | Stars at several depths, a nebula, a ringed planet and a passing comet. |
| Zen Sand | A raked sand garden with stones, moss, a branch and slow ripples. |

Every scene keeps the middle and the foot of the window quiet, where the chat and the message box sit. Danger stays red, success green and warning amber in every theme. With animation off, or with reduced motion turned on in your system, each scene shows a finished still frame.

## Make your own

Open the [Studio](https://daniyalimam5.github.io/ClaudeCodeThemes/), press **Customize** on any theme or start from blank, then:

1. Change the colors for each mode, generate a palette from one color, or pull colors from a picture. The readability panel shows contrast figures, and **Fix contrast** repairs text that would be hard to read.
2. Pick a wallpaper: a built-in scene with its strength and speed, a gradient, your own image, or colors only.
3. Press **Download theme file**, then in the Code tab type `/themes import ~/Downloads/<name>.json`. Themes without a picture also have a short **share code**: copy it and type `/themes import cct1.…`.

**Share link** copies a Studio address with the theme inside it, so whoever opens it gets your theme ready to change.

### Using your own image

Drop, paste or choose a picture in step 2 of the Studio. Everything happens in your browser, and nothing is uploaded.

Claude's app draws only vector art behind the chat, never photos. So the Studio redraws your picture as an illustration, in one of three styles:

- **Poster**: flat color layers traced into smooth shapes. Best for most pictures.
- **Halftone**: a grid of dots that grow with the light.
- **Low-poly**: a mosaic of flat triangles.

Use **Detail** and **Colors** for how much it keeps, **Dim** to calm it down behind text, **Softness** to smooth out noise, and the two crop sliders to choose which part of the picture shows. The size meter shows how much of the app's limit the drawing uses. If it would be too large, the Studio lowers the detail by itself so it always fits.

Pictures with big, clear shapes (a skyline, a landscape, a pet on a plain background) trace best. Busy photos become abstract.

## Troubleshooting

- **Nothing changes.** Themes show in the Code tab of the desktop app. The terminal and editors draw none; the picker says so. Your choice is still saved and shows in the desktop app.
- **`/plugin` isn't available.** In the desktop app, use **+**, then **Plugins**, as above.
- **The wallpaper is too busy.** Set `/themes strength low`, or turn readable cards on with `/themes cards on`.
- **It moves too much.** `/themes animation off` holds the scene still. Reduced motion in your system settings does the same.
- **An import is refused.** The message says why in plain words. Themes made in the Studio always import; files edited by hand must keep six-digit hex colors and the fields the Studio writes.
- **Another plugin's theme took over.** One theme shows at a time, so the latest one set wins. Type `/themes on` to show yours again.

## Privacy

The plugin reads only the theme file you name and saves your choices on your computer. It sends nothing anywhere. The Studio is a static page with no analytics, no cookies and no outside requests; your pictures and drafts stay in your browser.

## Uninstall

In the desktop app, open **+**, then **Plugins**, and remove claudecodethemes. In a terminal session, use `/plugin` and uninstall it, or run `claude plugin uninstall claudecodethemes` from a shell. The app's own look comes back right away.

## Contributing

New scenes and color themes are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how a theme is built and tested, or open a theme submission issue with a share code.

## Author

Made by **Daniyal Imam**. [Connect on LinkedIn](https://www.linkedin.com/in/daniyalimam).

## License and disclaimer

MIT, © Daniyal Imam and ClaudeCodeThemes contributors. All scene art is original: no company logos, characters or copied artwork. ClaudeCodeThemes is an unofficial community project and is not affiliated with or endorsed by Anthropic.
