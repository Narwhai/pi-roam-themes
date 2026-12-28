# Themes

How Pi Roam looks, in three choices that don't depend on each other. Each is a row under **Preferences → Appearance** and a command (**Ctrl+K**, **Cmd+K** on Mac).

- **Style** changes everything but color: corners, lines, type, how a chosen thing looks. A style brings a palette and fonts of its own.
- **Color palette** changes colors alone, over any style. **Default** is the style's own.
- **Interface font** (including thread titles), **Section and tab font**, **Chat font** and **Code font** (code and terminals) each override the style independently. **Default** restores that part of the style.

Pi Roam's own **Theme** setting still selects System, Light or Dark; every style and palette has both. All choices are saved for your account.

## Styles

| Style | |
| --- | --- |
| Standard | Pi Roam as it comes |
| Frame | Square corners, quiet fills and a line across the current tab. Geist Mono labels sections, tabs and the project above each Active thread. Geist sets thread titles and the rest of the interface. Uses Carbon and Pi’s Niphra Mono for code. |
| Instrument | The front of a piece of lab equipment: square, one-pixel lines, labels cut out of solid blocks, the current thread in the palette’s accent, selected tabs inverted, hatching instead of tints, code set in as dark screens. Terminals are light or dark with the page. Its own palette is Signal; its fonts are Departure Mono for the interface, B612 (drawn for Airbus cockpit screens) for chats and Pi's Niphra Mono for code |

The sidebar controls form a single row (a column when collapsed), flat in Frame and segmented in Instrument. The current thread and active footer buttons take the palette’s action color and matching label. In Frame, a filled square marks unread work, amber asks for attention, and red indicates a failure or destructive action. Foldable sections have chevrons; the + beside Projects is a separate button. The composer + and the invitation icon keep their full hit areas without an outline.

To try Frame as designed, choose **Style → Frame** and leave the palette and fonts on **Default**. A palette or font you picked yourself stays put when switching styles.

## Fonts

The list holds the fonts installed where Pi runs and some common ones, as far as your browser has them, each in its own letters. For code it only offers fonts whose letters are equally wide. Type any other name to use it anyway: on a device without that font, Pi's own shows. Finding installed fonts needs `fc-list`, so on a Mac or Windows type the name.

The plugin serves Departure Mono, B612 and the variable Latin faces of Geist and Geist Mono from your Pi, so phones need no font installation. The Geist files are from `@fontsource-variable/geist` and `@fontsource-variable/geist-mono` 6.0.1, the B612 files from `@fontsource/b612` 6.0.0: Latin, and an extra file per style (arrows, mathematics, Greek) fetched only when a page needs it. Other scripts fall back to the next font in the stack; for chats that is Pi's sans-serif. See `fonts/LICENSE-DepartureMono`, `fonts/LICENSE-B612` and `fonts/LICENSE-Geist` for the SIL Open Font Licenses.

## Palettes

| Palette | Light | Dark | Accent |
| --- | --- | --- | --- |
| Carbon | Soft white | Graphite | Blue |
| Signal | Cool gray and navy ink | Near-black and white | Indigo, green in the dark |
| Flexoki | Warm paper | Ink black | Teal |
| Iris | Lavender | Midnight indigo | Violet |
| Ember | Porcelain | Espresso | Terracotta |
| Leftovers | Warm white | Charcoal | Teal and magenta |
| Bolis | Cool gray | Near-black | Blue and purple |

Leftovers follows the blog’s active Hugo theme (`themes/leftovers/assets/css/palette.css` and `main.css`), including its surface mixes, focus, selection and syntax colors. Bolis uses `color-palette.json` with the Noctalia UI and Neovim syntax roles. Both are local snapshots; the plugin does not need either source repository at runtime.

The browser keeps the last look for the next page's first paint; your saved choices then take over. Styles and palettes change Pi Roam's shared tokens and parts. What a widget draws itself, or a plugin with fixed fonts or colors, stays as it is.

## Install or remove

With a running Pi Roam (tested on 1.12.0), run from this folder:

```sh
pi-roam plugin install "$PWD"
# To remove it later:
pi-roam plugin remove "$PWD"
```

This folder is the live plugin source; keep it in place. No runtime npm install or patch to Pi is required.

## Add a palette

1. Add a stable, lowercase ID to `PALETTES` in `look.ts` and its name in `messages.ts`.
2. Copy a `[data-roman-palette="…"]` block in `palettes.module.css`. Supply light and dark values for canvas, surface, ink, muted text, links and action backgrounds. Action labels are white by default; Signal, Leftovers and Bolis pair bright dark-mode buttons with dark labels.
3. Run `pi-roam plugin check .`, then use Apply on the Plugins page.

Write every color with `light-dark()`: a style may show a part of the page in the other scheme.

## Add a style

1. Add its ID to `STYLES` in `look.ts`, what it brings to `OWN`, and its name in `messages.ts`.
2. Write a stylesheet under `:root[data-roman-style="…"]`, imported in `web.tsx`. Take colors from the `--semantic-color-…` tokens only, so any palette fits. Prefer roles, states and `data-` attributes in selectors. `square.module.css` holds the footer and current thread shared by Frame and Instrument. A few selectors use class names from Pi and other plugins; check them after updates if a part falls back to its standard look.

`npm run check` runs TypeScript, Biome and the plugin checker. `npm test` uses Playwright Chromium and a temporary Pi on a free port, not the running Pi. Development requires Node 26, the Pi Roam SDK, the dev dependencies in `package.json`, and Chromium (`npx playwright install chromium`).

## Licenses

Flexoki is adapted from [Steph Ango's Flexoki](https://github.com/kepano/flexoki) under the MIT license (see `LICENSE-Flexoki`). [Departure Mono](https://departuremono.com) by Helena Zhang is under the SIL Open Font License 1.1 (see `fonts/LICENSE-DepartureMono`).
