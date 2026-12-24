# Contributing

Thanks for helping. The most welcome contribution is a new theme: a scene and its colors.

## How the repository fits together

```
plugin/                    the Claude Code plugin (what people install)
  hooks/register.tsx       commands, the picker pane, applying themes
  hooks/make-colors.js     the design system's color builder, copied unchanged
  hooks/shared/            the ONE source of themes and scenes, used by both parts
    format.js              the theme format and its strict validator
    color.js               contrast, palettes from one color, Fix contrast
    sharecode.js           cct1. share codes
    look.js, paint.js      a theme turned into what the app takes
    library.js             the plugin's saved choices, matching and import rules
    scenes/kit.js          the scene contract and helpers
    scenes/<id>.js         one file per scene
    themes/<id>.js         one file per theme
  tests/                   tests for `claude plugin test plugin`
docs/                      the Studio, a static page with no build step
  js/trace-core.js         turns pictures into vector art; no DOM, tested in node
tests/                     node tests: node --test tests/*.test.mjs
```

The Studio imports the shared files straight from `plugin/hooks/shared/`, so nothing is copied and nothing can drift. GitHub Pages serves the repository root; the root `index.html` sends visitors to `docs/`.

## Add a theme

1. Pick an id: lowercase words joined by dashes, such as `monsoon-window`.
2. Copy `plugin/hooks/shared/scenes/agent-canvas.js` to `scenes/<id>.js` and draw your scene. Read `scenes/kit.js` first. The short version:
   - The picture is 1600 by 1000 and is cropped to fit any window. Wrap art that hugs an edge in `<g class="L">` or `<g class="R">` so it slides inward on narrow windows.
   - Keep the middle (where the chat sits) and the foot (where the message box sits) quiet. Put subjects in the top band and along the sides.
   - Colors go in `paint(c)` only, from `colors.dark` and `colors.light`, which name the same keys. Static styles go in `base`. Every animation goes in `motion(t)`, with each duration written as `${t(seconds)}`.
   - The plain markup is the still frame: with animation off or reduced motion, motion is removed, so every moving part must already rest somewhere good.
   - Slow only: nothing faster than 2 seconds, and no flashing.
   - Allowed tags: svg, g, defs, path, rect, circle, ellipse, line, polyline, polygon, linearGradient, radialGradient, stop, pattern, clipPath, mask, style, title, desc. No text, images, filters, links or `<use>`. Quote every attribute. No CSS comments.
   - Stay under 60,000 characters per mode.
   - Original art only: no company logos, characters, brands or copied artwork.
3. Copy `themes/agent-canvas.js` to `themes/<id>.js` and choose colors. Text must reach 7:1 on every surface and muted text 4.5:1. Danger stays red, success green, warning amber. Keep the dark `surface3` close to `surface0`, or the app ignores the whole theme.
4. Add the id to `SCENE_IDS` in `format.js`, and import the scene in `scenes/index.js` and the theme in `themes/index.js`.
5. Run the tests below until they pass, then look at it in the Studio in both modes, and in the app if you can.

The Studio's maker is the quickest way to tune colors: start from your theme, use the readability panel and **Fix contrast**, then copy the values back.

## Run the tests

```
node --test tests/*.test.mjs
claude plugin validate plugin
claude plugin test plugin
```

No packages to install: the tests use node's own runner (node 20 or newer).

## Run the Studio locally

Serve the repository root with any static server, for example `python3 -m http.server 8000` from the repository folder, then open http://localhost:8000/docs/. Opening the file directly works for most things, but browsers block the tracing worker on `file://`, so tracing then runs on the page itself.

## Update make-colors.js

When Claude Code updates, copy the new `make-colors.js` and `make-colors.d.ts` from the plugin-authoring kit into `plugin/hooks/`, unchanged:

```
node scripts/update-make-colors.mjs <folder that holds make-colors.js>
```

Then run the tests: an update can change which colors pass.

## Pull requests

Keep changes focused, describe what you looked at (light and dark, a narrow window), and never commit secrets. By contributing you agree your work is released under the MIT license.
