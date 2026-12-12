---
name: tobiglass
description: Add liquid glass UI (refracting cards, buttons, switches, sliders, segmented controls, checkboxes, dialogs, toasts) or a ready-made glass page (hero, sign-in, pricing, settings, player, tab bar, confirm dialog, dashboard) to a web project with tobiglass. Use when the user asks for liquid glass, glassmorphism, frosted or refracting UI, or names tobiglass.
---

# tobiglass

Liquid glass drawn by the browser compositor. Zero runtime dependencies, any framework.

Designing a whole new page or landing page in this style (not adding glass to an existing design)? Use the `tobiglass-design` skill instead: it deals a theme, draws the page shape and lints the result.

## Load it

Script tag (everything, about 17 kB gzip, global `TobiGlass`):

```html
<script src="https://tobilife.github.io/tobiglass/tobiglass.global.js"></script>
```

If the project has the package installed instead: `import 'tobiglass/auto'` and `import 'tobiglass/elements'` once, on the client.

## Pick the piece

| Need | Use |
| --- | --- |
| A glass card, bar, button, input | Add `data-glass` to the native element. Add `data-glass-press` to buttons and links. |
| The project uses Tailwind | Add `@import "tobiglass/tailwind.css"` (v4) or the `tobiglass/tailwind` plugin (v3), then `class="tobi-glass glass-depth-32 glass-tint-white/10 rounded-2xl"` and `tobi-press` on buttons. Style with ordinary utilities; never `backdrop-*` on glass. |
| An icon | `<tobi-icon name="arrow-right">` (Lucide names plus tobiglass originals such as `window-sunk`; load `tobiglass-icons.global.js` or `registerIcons()` from `tobiglass/icons`). `variant="duo"`, `size`, `label` when it carries meaning, `tile` for a glass tile. Do not hand-draw icons or pull another icon set. |
| On/off | `<tobi-switch name checked>` |
| Tick, with a mixed state | `<tobi-checkbox name checked indeterminate>` |
| A number in a range | `<tobi-slider min max step value name>` |
| One of a few options | `<tobi-segmented value name>` with `<button value="…">` children |
| A question that blocks the page | `<tobi-dialog label="…">`; open with `.show()`, close buttons carry `data-close="value"`, read `.returnValue` on `close` |
| Entrance, tilt, count-up | `data-reveal` (`up`, `down`, `left`, `right`, `scale`, `fade`), `data-reveal-stagger="70"` on a parent, `data-tilt="6"`, `data-count`; reduced motion is handled for you |
| A toast from markup | `data-toast="Saved"` with optional `data-toast-type`, `data-toast-description` |
| A passing message | `TobiGlass.toast('Saved')`, `.toast.success/.error/.warning`, options `description`, `duration`, `action` |
| React | `import { Glass, useGlass } from 'tobiglass/react'` |
| A whole page | A template: fetch `https://tobilife.github.io/tobiglass/api/v1/catalog.json`, then the entry's `code` URL |

Tune with CSS custom properties on the element: `--glass-bevel`, `--glass-depth`, `--glass-ior`, `--glass-profile`, `--glass-dispersion`, `--glass-blur`, `--glass-tint`, `--glass-shadow`. After changing one at runtime call `TobiGlass.glassOf(el)?.refresh()`. Many glass surfaces on one screen cost GPU time: the library filters at most 1.5 viewports of glass area at once (`TobiGlass.setGlassBudget()`), so prefer a few large surfaces and glass buttons over hundreds of glass tiles.

## Rules

1. Do not re-implement the glass in CSS, canvas or WebGL, and do not copy the library's source into the project. Use the attribute and the elements.
2. Keep native elements native: a button is a `<button data-glass>`, not a `<div>`.
3. Glass inside glass only bends its glass parent's contents. Put glass buttons beside a glass card, not inside it, when they should bend the page.
4. Glass needs something behind it. On a flat background it looks like a tinted box: give the page a backdrop (image, gradient, shapes) or do not use glass there.
5. Text over glass must stay readable: raise `--glass-tint` or `--glass-blur` until it does, in both themes.
6. Chromium bends the real backdrop. Safari, Firefox and iOS bend a redrawn picture of the page in WebGL2, which leaves out shadows, pseudo-elements, rotation, masks, inline SVG, iframes and cross-origin images without CORS; without WebGL2, or with reduced transparency, they show a frosted fallback. Mark a playing `<canvas>` behind glass with `data-glass-source`.
7. Every control needs a name: visible text, a wrapping `<label>`, `aria-label` or `aria-labelledby`.
8. When porting a template, keep its `light-dark()` colours, the `data-theme` override and the reduced-motion rules, and replace the sample text and data.

## Report

Say which pieces you used, what you changed in the user's theme, and what you could not verify (for example, how it looks outside Chromium).
