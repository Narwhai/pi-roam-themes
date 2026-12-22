# Themes

Open **Preferences → Appearance → Color palette**, or press **Ctrl+K** (**Cmd+K** on Mac) and search for **Color palette** to see swatches. Choose **Default** to restore the original colors.

| Palette | Light | Dark | Accent |
| --- | --- | --- | --- |
| Flexoki | Warm paper | Ink black | Teal |
| Iris | Lavender | Midnight indigo | Violet |
| Ember | Porcelain | Espresso | Terracotta |
| Leftovers | Warm white | Charcoal | Teal and magenta |
| Bolis | Cool gray | Near-black | Blue and purple |

Leftovers follows the blog’s active Hugo theme (`themes/leftovers/assets/css/palette.css` and `main.css`), including its surface mixes, focus, selection and syntax colors. Bolis uses `color-palette.json` with the Noctalia UI and Neovim syntax roles. Both are local snapshots; the plugin does not need either source repository at runtime.

The built-in **Theme** setting still selects System, Light or Dark. Pi Roam saves the palette for your account. The browser caches the last palette ID for first paint, then the live preference takes precedence. The plugin overrides shared color tokens, not custom widget contents or app-specific branding. Terminals already open may need a reload to redraw in the new palette.

## Install or remove

With a running Pi Roam (tested on 1.10.0), run from this folder:

```sh
pi-roam plugin install "$PWD"
# To remove it later:
pi-roam plugin remove "$PWD"
```

This folder is the live plugin source; keep it in place. No runtime npm install or patch to Pi is required.

## Add a palette

1. Add a stable, lowercase ID in `palette.ts` and its display name in `messages.ts`.
2. Copy a `[data-roman-palette="…"]` block in `themes.module.css`. Supply light and dark values for canvas, surface, ink, muted text, links and action backgrounds. Action labels are white by default. Leftovers and Bolis pair bright dark-mode buttons with dark labels.
3. Run `pi-roam plugin check .`, then use Apply on the Plugins page. The command's swatches use the same CSS as the page.

`npm run check` runs TypeScript, Biome and the plugin checker. `npm test` uses Playwright Chromium and a temporary Pi on a free port, not the running Pi. Development requires the Pi Roam SDK, the dev dependencies in `package.json`, and Chromium (`npx playwright install chromium`).

Flexoki is adapted from [Steph Ango's Flexoki](https://github.com/kepano/flexoki) under the MIT license (see `LICENSE-Flexoki`).
