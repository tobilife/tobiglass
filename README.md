[🇺🇸 English](README.md) · [🇰🇷 한국어](README.ko.md)

# tobiGlass

[![CI](https://github.com/tobilife/tobiglass/actions/workflows/ci.yml/badge.svg)](https://github.com/tobilife/tobiglass/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Liquid glass for any framework. The browser's compositor bends whatever is behind the element, live, from a physically derived displacement map. No snapshot of the page in Chromium, no runtime dependencies. Safari and Firefox bend a redrawn picture of the page in WebGL2, loaded only there.

[![tobiGlass demo](docs/demo.png)](https://tobilife.github.io/tobiglass/)

**[Live demo](https://tobilife.github.io/tobiglass/)** · **[Templates](https://tobilife.github.io/tobiglass/templates/)** · **[For AI: llms.txt](https://tobilife.github.io/tobiglass/llms.txt)**

```html
<script src="https://tobilife.github.io/tobiglass/tobiglass.global.js"></script>

<button data-glass data-glass-press style="border-radius: 999px">Get started</button>
<tobi-switch name="wifi" checked></tobi-switch>
```

## Contents

- [Why](#why)
- [Browser support](#browser-support)
- [Install](#install)
- [Glass on any element](#glass-on-any-element)
- [Tailwind CSS](#tailwind-css)
- [Icons](#icons)
- [Controls](#controls)
- [Motion](#motion)
- [React](#react)
- [Templates](#templates)
- [Use it from an AI coding agent](#use-it-from-an-ai-coding-agent)
- [Accessibility](#accessibility)
- [Limitations](#limitations)
- [Develop](#develop)

## Why

Glass that refracts needs the pixels behind it, and a page cannot read its own pixels. Kits usually work around that by re-drawing the DOM into a canvas and bending that picture in WebGL. The re-draw is a second, partial browser renderer: it misses whatever it was not taught (shadows, masks, rotation, pseudo-elements, cross-origin images, video), and it costs a re-paint whenever the page changes.

tobiGlass hands the job to the compositor instead: `backdrop-filter: url(#filter)` with an `feDisplacementMap` whose map is computed from Snell's law over the bevel's cross-section. The backdrop is the real one, so video, canvas, iframes, transforms and animation all bend, and nothing is re-drawn in script while the page moves.

## Browser support

| Engine | What you get |
| --- | --- |
| Chromium (Chrome, Edge, Android) | Live refraction, optional chromatic dispersion |
| Safari 17+, Firefox 105+, every iOS browser | Refraction in WebGL2 over a redrawn picture of the page, with the same blur, tint and rim light |
| WebGL2 missing, context lost, reduced transparency or forced colours | Frosted fallback: blur, saturation and the same rim light. No bend. |
| No `backdrop-filter` at all | Tint and rim light only |

Native refraction is Chromium-only because other engines do not draw SVG filters in `backdrop-filter`. Detection is conservative (it does not trust `CSS.supports` alone); call `setRefractionSupport(true)` to opt an engine in once it ships.

**The WebGL path.** In other engines a glass starts frosted, and a separate chunk (about 11 kB gzipped, `tobiglass.webgl.global.js` next to the script-tag bundle, a split chunk in ESM) loads on the first glass. It redraws the area behind the glass with Canvas 2D, uploads it once to one shared WebGL2 context, and draws each glass with the same optics in a shader, into a `<canvas>` behind the glass's content. It redraws only when something can change the picture: attach and resize, a scroll inside a scrolling box, a DOM or style change, a loaded image or font, the end of a transition or animation, a theme change. A playing `<video>` or a `<canvas>` marked `data-glass-source` is redrawn every frame. Scrolling the page itself does not redraw: the picture is kept in page coordinates and only moves, and while the page scrolls under fixed glass the next redraw takes one extra screen in the scroll direction, so the glass keeps bending without redrawing until that runs out. A picture that holds a fixed or sticky element, or a fixed background, changes as the page scrolls, so it is redrawn on scroll. Force the path with `--glass-mode: webgl` (Chromium too, for testing).

`setRefractionBackend('frost')` turns the WebGL path off everywhere (the chunk is never loaded) and `'webgl'` sends `mode: 'auto'` glass through it in Chromium too; `'auto'` is the default. With the script-tag bundle, `<script src="…/tobiglass.global.js" data-webgl="off">` does the same as `'frost'`, for pages whose CSP or budget rules out a second script. Chromium's native refraction is not affected by either.

The redrawn picture is an approximation. It has backgrounds (colours, images, linear, radial and conic gradients), borders, text, images, same-origin or CORS video and canvas, opacity, overflow clipping and stacking order, including open shadow roots. It leaves out box and text shadows, `::before` and `::after`, rotation and skew, masks and `clip-path`, inline SVG, iframes, cross-origin images without CORS, blend modes, the native look of form controls and other glass.

## Install

**Script tag.** One file, about 21 kB gzipped, everything included (Safari and Firefox also fetch `tobiglass.webgl.global.js` from the same folder):

```html
<script src="https://tobilife.github.io/tobiglass/tobiglass.global.js"></script>
```

It registers the `data-glass` attributes and the `<tobi-*>` elements, and exposes the API as `window.TobiGlass`.

**Package.** Not on npm yet. Until it is, clone this repository, run `npm install && npm run build`, and use `dist/`. The entry points are:

| Import | What it does |
| --- | --- |
| `tobiglass` | `attachGlass`, `attachPress`, `observeGlass`, the optics and spring helpers. No side effects. |
| `tobiglass/auto` | Turns every `data-glass` element in the document into glass. |
| `tobiglass/elements` | Registers the `<tobi-*>` elements; exports `toast`. |
| `tobiglass/react` | `<Glass>`, `useGlass` and the motion hooks. React 18 or later. Marked `"use client"`. |
| `tobiglass/react/<name>` | One React component per entry: `button`, `switch`, `slider`, `checkbox`, `segmented-control`, `toggle`, `badge`, `card`, `field`, `input`, `textarea`, `radio-group`, `accordion`, `dialog`, `drawer`, `toast`, `select`, `tag-input`, `stepper`, `kbd`, `menu`, `popover`, `progress`, `tabs`, `tooltip`, `combobox`, `date-picker`, `carousel`. React 19 and UI SDK. Marked `"use client"`. |
| `tobiglass/elements/jsx` | Types only: declares the `<tobi-*>` tags for React's JSX. |

## Glass on any element

```html
<div data-glass class="card">…</div>
<button data-glass data-glass-press>Save</button>
<div data-glass="frost">Always frosted</div>
```

Elements added or removed later are picked up. The element stays what it is: a native `<button>` keeps its keyboard, focus, form and screen reader behaviour. Glass follows the element's size and `border-radius`; everything else is CSS:

| Property | Default | What it is |
| --- | --- | --- |
| `--glass-bevel` | `16` | Width of the bending rim, px |
| `--glass-depth` | `24` | Thickness of the glass, px. More bends more. |
| `--glass-ior` | `1.5` | Index of refraction |
| `--glass-profile` | `convex` | `convex`, `circle` or `lip` |
| `--glass-dispersion` | `0` | 0–0.5, splits colours at the rim |
| `--glass-blur` | `0.5` | Frost, px |
| `--glass-saturate` | `1.4` | Saturation of the backdrop |
| `--glass-brightness` | `1.03` | Brightness of the backdrop |
| `--glass-specular` | `0.6` | Rim light, 0–1 |
| `--glass-light` | `315` | Light direction, degrees clockwise from up |
| `--glass-tint` | `rgb(255 255 255 / .1)` | Colour of the glass body |
| `--glass-shadow` | a soft drop shadow | Any `box-shadow` |
| `--glass-mode` | `auto` | `auto`, `refract`, `webgl`, `frost` or `off` |

A change to a `--glass-*` property is not observable from script: call `glassOf(element)?.refresh()` after changing one at runtime. Size changes are followed automatically.

From script, with the same options (script wins over CSS, CSS over the defaults):

```ts
import { attachGlass, attachPress } from 'tobiglass'

const glass = attachGlass(element, { depth: 40, dispersion: 0.1 })
glass.update({ depth: 60 })
await glass.ready // resolves when refraction is on (at once for most shapes)
glass.destroy()

attachPress(button) // gel press: swells, follows a drag, springs back
```

### Cost

Every glass element with a filter costs the GPU one extra render pass each frame it is on screen, whether it refracts or frosts. tobiglass keeps that bounded:

- Glass more than one viewport away from the screen drops its filter (tint, shadow and `data-tobiglass` stay) and takes it back before it scrolls in, so a long page costs what its visible part costs.
- Maps are built from small corner and edge pieces that the filter stretches, so a large panel refracts on its first frame and resizing reuses the same pieces. Round shapes too small to cut get a whole map; a large one is encoded off the main thread, so it shows blur and colour first and refracts a moment later. `handle.ready` resolves when it does.
- At most 1.5 viewports of glass area filter at once (smallest surfaces first: buttons and chips are cheap, many and where the bend shows most). The rest keep tint and shadow and get `data-tobiglass-idle="budget"`. If frames run late the limit drops; when they recover it returns. `setGlassBudget(viewports, { adaptive })` changes it, `glassBudget()` reads it.
- Glass attached together (page load, inserted markup, controls upgrading) is measured in one pass and written in one pass, so the page lays out once instead of once per element.

Keep the number of glass surfaces on one screen modest (a few dozen, not hundreds), and do not show many live pages at once: the template gallery uses pictures and opens one live preview at a time for this reason.

## Tailwind CSS

tobiglass is built to sit next to Tailwind. Its base styles live in `@layer base`, so every utility (`bg-*`, `shadow-*`, `rounded-*`, `border-*`) wins over them, and the glass reads its shape from whatever `rounded-*` gives it.

Tailwind v4:

```css
@import "tailwindcss";
@import "tobiglass/tailwind.css";
/* or, the same utilities as a plugin: @plugin "tobiglass/tailwind"; */
```

Tailwind v3 (`tailwind.config.js`):

```js
import tobiglass from 'tobiglass/tailwind'
export default { content: ['./src/**/*.{html,js,tsx}'], plugins: [tobiglass] }
```

Then load the library once (`import 'tobiglass/auto'` or the `<script>` tag) and use classes:

```html
<nav class="tobi-glass glass-depth-32 glass-tint-white/10 rounded-full px-6 py-3 shadow-lg">…</nav>
<button class="tobi-glass tobi-press glass-ior-[1.6] rounded-2xl px-5 py-2.5 dark:glass-tint-black/20">Save</button>
```

| Class | Sets |
| --- | --- |
| `tobi-glass`, `tobi-press` | Same as `data-glass`, `data-glass-press` |
| `glass-depth-32`, `glass-bevel-16`, `glass-ior-1.5`, `glass-blur-2`, `glass-dispersion-0.25`, `glass-light-315` | The matching `--glass-*` number; any value with brackets: `glass-ior-[1.6]` |
| `glass-saturate-140`, `glass-brightness-103`, `glass-specular-60` | Percent, as in Tailwind's `saturate-150` |
| `glass-tint-white/10`, `glass-tint-sky-500/20`, `glass-solid-zinc-900` | Colours from your theme, with opacity |
| `glass-profile-{convex,circle,lip}`, `glass-{auto,refract,frost,off}` | Profile and mode |

Changing classes is followed: adding `glass-frost` to an element, or `dark` to `<html>` with `dark:glass-off` on the glass, re-reads the options. Tint and shadow are plain CSS, so `hover:` and other state variants work on them directly; a state variant on a map option (`hover:glass-depth-40`) is not seen until the next `refresh()`. Do not put `backdrop-blur-*` or `backdrop-*` on glass: the library owns `backdrop-filter`. Use `glass-blur-*`.

## Icons

Every [Lucide](https://lucide.dev) icon (2,181, ISC License), drawn the tobiglass way: a lighter 1.75 line, an optional **duo** glow (a soft, wide layer of the same line behind it, like light inside glass), and **tiles** that sit on real glass. [Browse and copy them.](https://tobilife.github.io/tobiglass/icons/)

From the package, only what you import is bundled:

```ts
import { ArrowRight, Check, icon, iconSvg, registerIcons } from 'tobiglass/icons'

button.append(icon(ArrowRight, { size: 20 }))             // an <svg> element
const html = iconSvg(Check, { variant: 'duo', label: 'Done' }) // a string, for server rendering
registerIcons({ ArrowRight, Check })                       // makes <tobi-icon name="check"> work
```

From a script tag, all of them (about 120 kB gzip):

```html
<script src="https://tobilife.github.io/tobiglass/tobiglass-icons.global.js"></script>
<tobi-icon name="sparkles"></tobi-icon>
<tobi-icon name="bell" variant="duo" size="20" label="Notifications"></tobi-icon>
<tobi-icon name="sun" tile data-glass-press></tobi-icon>
```

| `<tobi-icon>` attribute | Does |
| --- | --- |
| `name` | Lucide name in kebab-case; old Lucide names still work |
| `size` | px or any CSS length; default `1em`, so it follows the text |
| `stroke`, `absolute` | Line width (default 1.75); `absolute` keeps it the same on screen at any size |
| `variant="duo"` | Adds the glow layer |
| `label` | Gives it `role="img"` and a name; without it the icon is hidden from screen readers |
| `tile` | A rounded tile twice the icon's size, with `data-glass` (glass if `tobiglass/auto` or the main script is loaded) |

Colour is `currentColor`. Every icon is also a file: `api/v1/icons/<name>.svg`, with the list in `api/v1/icons.json`.

## Controls

| Element | Role | Keyboard | Form value |
| --- | --- | --- | --- |
| `<tobi-switch checked name value disabled>` | `switch` | Space, Enter | `value` (default `on`) when checked |
| `<tobi-checkbox checked indeterminate name value disabled>` | `checkbox` | Space | `value` (default `on`) when checked |
| `<tobi-slider min max step value name disabled>` | `slider` | Arrows, PageUp/PageDown, Home/End | the number |
| `<tobi-segmented value name disabled>` with `<button value>` children | `radiogroup` | Arrows, Home/End, one tab stop | the selected value |
| `<tobi-dialog open label no-light-dismiss>` | native `<dialog>` | Escape, focus trap | – |
| `<tobi-toaster position max>` and `toast()` | `status` / `alert` | Tab to its buttons | – |

The four inputs are form-associated: they appear in `FormData`, reset with the form, respond to their `<label>`, and fire `input` / `change`.

```html
<tobi-dialog id="confirm" label="Delete file?">
  <h2>Delete this file?</h2>
  <button data-close="cancel">Cancel</button>
  <button data-close="delete">Delete</button>
</tobi-dialog>
```

```js
confirm.show()
confirm.addEventListener('close', () => {
  if (confirm.returnValue === 'delete') TobiGlass.toast('Deleted', { action: { label: 'Undo', onClick: restore } })
})
```

`toast(title, options)` takes `description`, `type` (`success`, `error`, `warning`), `duration` in ms (0 stays until dismissed) and `action`. Text is always inserted as text, never as HTML. Style everything with `--switch-on`, `--switch-off`, `--checkbox-on`, `--slider-fill`, `--slider-rail`, `--segmented-bg`, `--dialog-tint`, `--dialog-width`, `--toast-tint` and `::part()`.

## Motion

Attributes, like the glass. With `prefers-reduced-motion` nothing is hidden and nothing moves; without the script the content is simply there.

```html
<section data-reveal>Rises in when it scrolls into view</section>
<ul data-reveal-stagger="70"><li>One</li><li>after</li><li>another</li></ul>
<article data-glass data-tilt="6">Tips toward the pointer</article>
<strong data-count>$48,210</strong>
<a href="#" data-toast="Opens the docs">Docs</a>
```

| Attribute | What it does |
| --- | --- |
| `data-reveal` | Enters once when it reaches the viewport. `up` (default), `down`, `left`, `right`, `scale`, `fade`; `data-reveal-delay="ms"`; `--reveal-duration`. |
| `data-reveal-stagger="ms"` | Reveals the children in turn. |
| `data-tilt="degrees"` | Follows the pointer on a spring; sets `--pointer-x` and `--pointer-y` for a highlight. Mouse and pen only. |
| `data-count="ms"` | Counts up to the number in its text, keeping prefix, suffix, decimals and separators. |
| `data-toast="text"` | Shows a toast on click (`data-toast-type`, `data-toast-description`); needs the elements bundle. |

A container that holds glass is moved but never faded: an ancestor with opacity below 1 would cut the glass off from the page behind it. From script: `observeMotion()` (called for you by `tobiglass/auto` and the global bundle).

## React

```tsx
import { Glass, useGlass } from 'tobiglass/react'

<Glass as="button" press glass={{ depth: 40 }} className="rounded-full px-6 h-12">Save</Glass>

const ref = useGlass<HTMLDivElement>({ bevel: 20 })
<div ref={ref} className="rounded-3xl p-6" />
```

Safe to render on the server; the glass attaches when the element mounts, and follows it if the element is replaced. The entry starts with `"use client"`, so it can be imported from a Next.js server component.

The motion attributes come as hooks: spread `useReveal('up', { delay })` or `useTilt(8)` onto an element (the attributes are in the server markup too), `usePress()` returns a ref, and `useCountUp(1280)` returns `{ ref, value }` that counts up once the element is seen. With `prefers-reduced-motion` nothing is hidden or moved.

### Components

`Switch`, `Slider`, `Checkbox`, `SegmentedControl` and `Button` take their behaviour from [UI SDK](https://www.npmjs.com/package/@ui-sdk/react) (roles, keyboard, form values, labels, RTL, controlled and uncontrolled state) and their look from the same skins as the `<tobi-*>` elements. They need React 19 and `@ui-sdk/react` with `@ui-sdk/core` (`>=0.1.0-beta.25 <0.2.0`), which are optional peer dependencies: install them only if you use these entries. UI SDK still marks its segmented control experimental, so `SegmentedControl` may change with a UI SDK release; its docs page says so.

```tsx
import { Switch } from 'tobiglass/react/switch'
import { Slider } from 'tobiglass/react/slider'
import { SegmentedControl, SegmentedControlItem } from 'tobiglass/react/segmented-control'

<label>Wi-Fi <Switch name="wifi" checked={on} onCheckedChange={setOn} /></label>
<Slider name="volume" defaultValue={40} aria-label="Volume" />
<SegmentedControl name="view" defaultValue="list" aria-label="View">
  <SegmentedControlItem value="list">List</SegmentedControlItem>
  <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
</SegmentedControl>
```

Props are UI SDK's (`checked`, `onCheckedChange`, `value`, `onValueChange`, `render`, …) plus `glass` (glass options, or `false`), `motion` (`false` for no springs) and, on `Button`, `press`. Each component puts its stylesheet in `<head>` once through React 19, so server-rendered markup is styled before it hydrates. Differences from the elements: the React `Switch` toggles by click and keyboard but not by dragging the thumb, `Slider` has one thumb and is horizontal, and UI SDK marks its segmented control as experimental.

More components, drawn from the templates: `Toggle` and `ToggleGroup`, `Badge`, `Card`, `Field` with `Input` and `Textarea`, `RadioGroup`, `Accordion`, `Dialog`, `Drawer`, `Toaster` with `toast()`, `Select`, `TagInput`, `Stepper`, `Kbd`, `Menu`, `Popover`, `Progress`, `Tabs` (a glass lens slides under the selected tab), `Tooltip`, `Combobox`, `DatePicker` and `Carousel` (round glass arrows over the slides). Select and combobox lists, menus, popovers, tooltips and the date picker's calendar open in the top layer as glass panels, tinted together by `--popup-tint`. They share one set of colour tokens (`--tobi-accent`, `--tobi-panel`, `--tobi-ink`, … in `light-dark()`), so a page restyles them all by setting those on `:root`. Motion is tokenised the same way: checkboxes, radios and text fields read `--tobi-dur-1`, `--tobi-dur-2`, `--tobi-ease-out` and `--tobi-ease-spring` when a page sets them, and keep their own timing when it does not.

```tsx
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from 'tobiglass/react/dialog'
import { Toaster, toast } from 'tobiglass/react/toast'

<Dialog>
  <DialogTrigger>Delete</DialogTrigger>
  <DialogContent>
    <DialogTitle>Delete this file?</DialogTitle>
    <DialogClose onClick={() => toast.success('Deleted')}>Delete</DialogClose>
  </DialogContent>
</Dialog>
<Toaster />
```

Every component has a page with a live example, its props and what to use it for at [tobilife.github.io/tobiglass/components](https://tobilife.github.io/tobiglass/components/). The site is also a [shadcn](https://ui.shadcn.com/docs/registry) registry: `npx shadcn@latest add https://tobilife.github.io/tobiglass/r/dialog.json` adds `components/ui/glass-dialog.tsx`, which re-exports the component from the `tobiglass` package and installs it, so it works once tobiglass is on npm.

The custom elements work in React 19 as plain tags. For their JSX types, add one line once in your project:

```ts
import type {} from 'tobiglass/elements/jsx'
```

## Templates

[![Template gallery](docs/templates.png)](https://tobilife.github.io/tobiglass/templates/)

Copy-ready pages in the [gallery](https://tobilife.github.io/tobiglass/templates/). Each is one self-contained HTML file with light and dark themes, a phone layout, keyboard support, entrance and hover motion that respects reduced motion, and controls that all do something when pressed.

| Category | What is in it |
| --- | --- |
| Marketing | heroes, features, testimonials, pricing, FAQ, waitlist, footer, changelog |
| Auth, Forms | sign-in and sign-up, one-time code, reset, address, contact, wizard, survey |
| App | chat, inbox, calendar, kanban, notes, files, weather, player, dashboard |
| Navigation, Feedback | command palette, sidebar, tabs, sheets, toasts, alerts, empty and error states |
| Commerce, Content, Data | storefront pages, articles, galleries, charts, tables, status pages |

The gallery lists every template with search and a category filter; [`catalog.json`](https://tobilife.github.io/tobiglass/api/v1/catalog.json) is the same list for machines.

On a card, **Copy code** gives you the file. **Copy prompt** gives you the same code with porting instructions for an AI coding tool: paste it, fill in `[where it goes in my app]`, send.

A template is `templates/NN-slug.html`, starting with one line of metadata:

```html
<!-- @meta {"id":"01","slug":"hero","title":"Landing hero","category":"Marketing","summary":"…","tags":["hero"]} -->
<!doctype html>
```

`npm run build:site` rejects a template that loads an outside resource, lacks either theme (`light-dark()` colours with the `data-theme` override), animates without a reduced-motion rule, has no entrance motion, uses inline event handlers, or has an image without `alt`. The browser tests then open every template in both themes on a phone-sized screen, repeat the width check with a wider font, and press every button and link: one that does nothing fails the build. [`docs/templates-authoring.md`](docs/templates-authoring.md) has the full rules, and `node scripts/check-template.mjs templates/<file>` checks one file.

## Use it from an AI coding agent

- [`llms.txt`](https://tobilife.github.io/tobiglass/llms.txt) describes the API and lists every template.
- [`api/v1/catalog.json`](https://tobilife.github.io/tobiglass/api/v1/catalog.json) is the catalog; each entry links its code (`api/v1/t/NN.html`) and its prompt (`api/v1/t/NN.prompt.txt`).
- [`skills/tobiglass/SKILL.md`](skills/tobiglass/SKILL.md) is a skill for agents that support them: when to use which piece, and what not to do.

### Design new pages: `tobiglass-design`

[`skills/tobiglass-design/`](skills/tobiglass-design/SKILL.md) is a design skill in the spirit of [hallmark](https://github.com/Nutlope/hallmark): it lets an agent build a new page in this style without converging on the same page every time.

```sh
npx skills add tobilife/tobiglass --skill tobiglass-design
```

- **Themes** are materials, not layouts: tokens in `light-dark()`, a scene (an inline SVG with sharp detail for the glass to bend), glass settings, type, controls, motion and voice. `theme.mjs deal` offers three that fit the prompt and differ from the last builds; each has a light and dark picture.
- **Shape**: `theme.mjs draw` deals the page shape, hero, nav, footer, where glass goes and two sections to leave out.
- **Floor**: fourteen rules every page keeps (tokens only, both themes, glass over a scene, real controls that respond, no sideways scroll, facts are given, not made). `lint.mjs <page> --render` checks them from source and in Chromium at eight widths and both themes, including controls that do nothing.
- **Gates**: Reflex checks (eyebrows, three icon cards, invented figures, glass everywhere) to fix or waive in the stamp, and Finish checks to answer before handing back.

[`examples/tidal`](skills/tobiglass-design/examples/tidal/index.html) is a page built with it; it passes the lint and is in the unit tests.

## Accessibility

- `prefers-reduced-motion`: springs do not run; state changes are instant.
- `prefers-reduced-transparency`: the glass becomes a solid surface (`--glass-solid`, default `Canvas`).
- `forced-colors`: system colours and a real border replace the glass.
- Controls use native roles, a roving tab stop where it applies, and follow `dir="rtl"`.
- Glass does not check contrast for you: text over a busy backdrop needs a tint or frost strong enough to stay readable.

## Limitations

- **No bend outside Chromium.** See the table above. If the bend is essential on iOS, this is the wrong tool.
- **Glass inside glass** only sees its glass parent's contents, not the page: `backdrop-filter` makes the parent a backdrop root. Make such elements siblings.
- **The bend reads only what is under the element.** A rim cannot pull in pixels from outside its own box.
- **Elliptical corners** (`border-radius: 40px / 20px`) are treated as circular, using the first value.
- **Headless screenshots** taken with a `clip` at a device pixel ratio above 1 omit the filter in Chromium; capture the page and crop.

## Develop

```sh
npm install
npm run check   # typecheck, unit tests, build, site build, browser tests, size budget
```

`src/core` is pure math with no DOM (optics, map generation, springs). `src/dom` attaches it to elements. `src/elements` and `src/react` are thin layers on top. `templates/` and `site/` become the public site in `_site/`. See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and the [changelog](CHANGELOG.md).

## License

[MIT](LICENSE)
