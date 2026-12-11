# Changelog

## Unreleased

- Refraction in Safari and Firefox: where the browser cannot bend through `backdrop-filter`, glass loads a separate WebGL2 chunk (about 11 kB gzipped) on first use, redraws the area behind it with Canvas 2D and bends that picture with the same optics, blur, tint and rim light in one shared WebGL2 context. It redraws only when the page can have changed (scroll, resize, DOM or style changes, loads, transitions, theme), and every frame only for a playing video or a canvas marked `data-glass-source`. The picture leaves out shadows, pseudo-elements, rotation, masks, inline SVG, iframes and cross-origin images without CORS. Glass stays frosted without WebGL2, after a lost context, and under reduced transparency or forced colours; Chromium keeps the compositor path. `--glass-mode: webgl` forces it.
- The global bundle (`tobiglass/global`) starts with V8's `//# allFunctionsCalledOnLoad` compile hint, so Chrome 136 and later compile it on a background thread while it loads and the first glass does not wait for each function to compile on the main thread.
- A new look for the site, drawn from a study of current component sites: a pill navigation bar, a two-tone headline with a component count and a one-line install with a copy button, a brighter stage for the glass, component tiles with small drawings, big-number stats and numbered steps on the home page. The components index can be filtered by group (Actions, Selection, Inputs, Overlays, Feedback, Display) without script, and each component page has install tabs for npm, pnpm, yarn, bun and the shadcn CLI with copy buttons. Colours still follow the theme switch, and motion stops under reduced motion.
- Motion tokens: checkboxes, radios and text fields read `--tobi-dur-1`, `--tobi-dur-2`, `--tobi-ease-out` and `--tobi-ease-spring` when a page sets them, and keep their own timing otherwise.
- CI takes screenshots of the site on `main` and on the pull request side by side and keeps them as the `site-shots` artifact.
- Faster glass on large panels: refraction and rim-light maps are built from four corner pieces and stretched edge strips, so their size no longer depends on the panel. A 900x500 panel builds about 7,000 refraction pixels instead of about 360,000, and 27,000 rim-light pixels instead of 1.4 million; the pieces are encoded at once, so the glass refracts on the first frame, at full resolution, and resizing reuses them without making a new PNG. Round shapes too small to cut keep the whole map. Building any map is also faster: the corner distance no longer uses `Math.hypot`, the refraction curve is computed once per set of optics, and rim-light cells deep inside the edge are skipped. Refraction pieces are written as uncompressed 24-bit BMP data URLs straight from the pixels, with no canvas or PNG encode; they are opaque, so no engine has to guess at alpha, and each filter image sets only `href`, so the browser reads each picture once. Rim-light edge strips become CSS gradients with a stop at every pixel, and in Chromium the four corners are BMPs with an alpha mask, so Chromium makes no canvas or PNG at all; other engines encode the four corners as PNG. Shapes with four equal corners compute one quarter of each map and mirror it, which makes a new shape's maps about twice as fast to build. Glass attached one at a time in the same task (a loop, or React effects) is drawn together in a microtask before the next frame: the first is drawn at once, and the rest read the layout once instead of once per glass. The global bundle budget is now 22 kB gzip (was 18).
- `scripts/bench.mjs` and a Bench workflow measure attach and resize cost in Chromium for `main` and a pull request side by side.
- `tobiglass/react` starts with `"use client"`, so Next.js server components can import it. A build step adds the directive after bundling, and a test checks every React entry.
- `tobiglass/elements/jsx` (types only) declares `<tobi-switch>`, `<tobi-checkbox>`, `<tobi-slider>`, `<tobi-segmented>`, `<tobi-dialog>` and `<tobi-toaster>` for React's JSX, with their attributes typed.
- React components, one entry each: `tobiglass/react/switch`, `/slider`, `/checkbox`, `/segmented-control` and `/button`. Behaviour comes from UI SDK, the look from the same skins as the `<tobi-*>` elements. They need React 19 and `@ui-sdk/react` with `@ui-sdk/core` as optional peer dependencies; `<Glass>` and `useGlass` still work with React 18.
- More React components drawn from the templates, one entry each: `/toggle` (`Toggle`, `ToggleGroup`), `/badge`, `/card`, `/field`, `/input`, `/textarea`, `/radio-group`, `/accordion`, `/dialog`, `/drawer` and `/toast` (`Toaster`, `toast()`). They share colour tokens (`--tobi-*`, in `light-dark()`) and stay under 3 kB gzip each.
- Seven more React components: `/select` (a glass pill and a glass list), `/tag-input` (words become pills on Enter or comma, one form value per tag), `/stepper`, `/kbd`, `/menu` (check items, radio groups, submenus), `/popover` and `/progress` (with an indeterminate sweep). Popups open in the top layer and share `--popup-tint`.
- Component docs on the site: a page per React component with a live example, install, props, and when to use it and when not.
- The site is a shadcn registry: `npx shadcn@latest add https://tobilife.github.io/tobiglass/r/<name>.json`, with an index at `r/registry.json`. `llms.txt` lists the components.
- `<tobi-dialog>` and `<tobi-toaster>` share their surface styles with the React `Dialog` and `Toaster`. They look as before.
- Motion hooks in `tobiglass/react`: `useReveal`, `useTilt`, `usePress` and `useCountUp`.
- The switch, slider, checkbox and segmented control elements now share their CSS and springs with the React components. They look and behave as before.
- Fix: in Firefox, clicking a `<tobi-switch>` or `<tobi-checkbox>` inside a `<label>` toggled it twice, so it stayed as it was. Firefox sends the control a second click from the label in the same moment; the elements now ignore that echo.
- CI runs WebKit and Firefox: the global bundle loads without errors, glass falls back to frost, and a switch works by click, keyboard and form. It also records whether headless WebGL2 can draw in each engine.

## 0.2.0

- Fix: `useGlass` and `<Glass>` attached the glass only to the element present at mount, so an element that appeared later or changed with `as` got no glass, or the glass stayed on the old node. `useGlass` now returns a callback ref (still readable through `.current`) that follows the element.
- Fix: the adaptive budget could rise above the value given to `setGlassBudget()`, so `setGlassBudget(0)` climbed back to 0.25, and a 30 Hz display always counted as slow. The budget now stays at or below that value, and late frames are judged against the display's own refresh rate.
- Fix: `<tobi-segmented>` drew its lens over the labels, so the lens bent the label text and left small fragments at its rim, and the selected label looked faded. The labels now sit above the lens.
- Design skill `tobiglass-design` (in the spirit of hallmark): dealt themes with a scene for the glass to bend and light and dark pictures, a drawn page shape, fourteen floor rules, Reflex and Finish gates, `scaffold`, and `lint.mjs --render`, which checks a page from source and in Chromium. Install with `npx skills add tobilife/tobiglass --skill tobiglass-design`.
- Icons: every Lucide icon (2,181) in `tobiglass/icons`, tree-shaken named exports with `icon()`, `iconSvg()` and `registerIcons()`, a `<tobi-icon>` element with a duo glow and glass tiles, a script-tag bundle with all of them, an icons page on the site and one SVG file per icon under `api/v1/icons/`.
- Fix: headless Chrome without `navigator.userAgentData` (an insecure context) was not recognised as Chromium and got the frosted fallback.
- Tailwind CSS: `@import "tobiglass/tailwind.css"` (v4) or the `tobiglass/tailwind` plugin (v3, or `@plugin` in v4) adds `tobi-glass`, `tobi-press` and `glass-*` utilities for every option, with theme colours and opacity for the tint. The base styles moved into `@layer base`, so utilities such as `bg-*` and `shadow-*` win over them. Class changes on the glass or an ancestor (`dark` on `<html>`) re-read the options. `--glass-*` numbers also accept percentages (`140%` = 1.4).
- A screen-area budget (1.5 viewports by default, smallest surfaces first) caps how much glass filters at once, and lowers itself when frames run late: `setGlassBudget()`, `glassBudget()`. Glass in an open modal dialog or popover is served first and always refracts; `data-tobiglass-idle` always names the current reason.
- Rendering cost is bounded: glass more than one viewport away drops its filter and takes it back before it scrolls in; glass attached together is measured and written in one pass (no layout per element); large maps are encoded off the main thread, with the new `handle.ready` resolving when refraction is on.
- The gallery shows pictures of the templates and opens one live preview at a time. It used to run a live page per card: 146 live glass surfaces on one screen, which could exhaust the GPU on a large display. Compositor time per scrolling frame dropped from 29 ms to 4 ms in headless Chromium at 1600x1000, device pixel ratio 2. `npm run thumbs` renders the pictures; the site build refuses stale ones.
- The template tests press buttons with a real pointer and fail if the screen goes dark while pressing or after.

- New controls: `<tobi-checkbox>` (with a mixed state), `<tobi-dialog>` (on the native dialog) and `<tobi-toaster>` with `toast()`.
- Templates: 296 self-contained pages in nine categories (marketing, auth, forms, app, navigation, feedback, commerce, content, data) with light and dark themes, a gallery with **Copy code** and **Copy prompt**, and a build that rejects a template breaking the rules.
- Motion attributes: `data-reveal`, `data-reveal-stagger`, `data-tilt` and `data-count`, plus `observeMotion()`. Nothing is hidden or moved with `prefers-reduced-motion` or without the script; a container that holds glass is moved but never faded.
- `data-toast="text"` shows a toast on click and stops a `#` link that leads nowhere.
- Every template now has entrance and hover motion, and every button and link does something: the template tests press each one and fail on a control that does nothing.
- Faster start: displacement and rim-light maps compute only the rim band and fill the interior in one step, pixel for pixel the same as before (a reference implementation in the tests holds that). On a phone-sized page with two full-height panels, the time until all glass is drawn dropped from 1117 ms to 677 ms in headless Chromium at 4x CPU slowdown.
- Each template has its own drawn backdrop (orbit, dunes, ribbons, contours, equalizer, discs, bands, dot grid) as inline SVG with sharp detail for the glass to bend, themed with `light-dark()`.
- The home page stage is dark and plain: a faint grid, an outlined wordmark and one sphere.
- The gallery loads previews as they scroll into view, fetches code and prompts on demand and shows 24 templates at a time; template ids may have up to four digits.
- `scripts/check-template.mjs` checks single templates and takes screenshots; `docs/templates-authoring.md` lists the rules.
- Fix: buttons in templates 01-56 and on the site used an invalid `font` shorthand (`600 15px/1 inherit`) and fell back to the browser font; the template check now rejects it.
- For agents: `llms.txt`, a static catalog under `api/v1/`, and a skill in `skills/tobiglass/`.
- The site has light and dark themes with a switch that remembers the choice.
- Fixed: `observeGlass()` threw when called on the server.
- The size budget for the global bundle is now 18 kB gzip (was 14) to make room for the new controls.

## 0.1.0

First release.

- `attachGlass`: live backdrop refraction from a Snell's-law displacement map, with a frosted fallback where the engine cannot bend a backdrop.
- `attachPress`: gel press with springs.
- `tobiglass/auto`: `data-glass` and `data-glass-press` attributes.
- `tobiglass/elements`: `<tobi-switch>`, `<tobi-slider>`, `<tobi-segmented>`, form-associated.
- `tobiglass/react`: `<Glass>` and `useGlass`.
