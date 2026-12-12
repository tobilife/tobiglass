[🇺🇸 English](README.md) · [🇰🇷 한국어](README.ko.md)

# tobiGlass

[![CI](https://github.com/tobilife/tobiglass/actions/workflows/ci.yml/badge.svg)](https://github.com/tobilife/tobiglass/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Real liquid glass for the web.** The glass bends whatever is behind it, live, through a displacement map worked out from Snell's law. React components, custom elements and plain HTML attributes, with no runtime dependencies.

[![A tour of the tobiGlass site: the glass lens bending the live page, the component docs and the template gallery](docs/tour.webp)](https://tobilife.github.io/tobiglass/)

**[Website](https://tobilife.github.io/tobiglass/)** · **[Components](https://tobilife.github.io/tobiglass/components/)** · **[Templates](https://tobilife.github.io/tobiglass/templates/)** · **[Icons](https://tobilife.github.io/tobiglass/icons/)** · **[llms.txt](https://tobilife.github.io/tobiglass/llms.txt)**

## What you get

- **Glass that refracts.** In Chromium the compositor bends the real backdrop through `backdrop-filter: url(#filter)`, so video, canvas, iframes and animation bend too. Safari and Firefox get the same optics from a small WebGL2 chunk that loads only there.
- **40 React components** with behaviour from [UI SDK](https://www.npmjs.com/package/@ui-sdk/react): keyboard, roles, form values, labels and RTL. One import per component, each around 3 kB gzipped of its own code.
- **No framework needed.** `data-glass` on any element, and `<tobi-*>` custom elements that work in a form.
- **302 copy-ready pages** in a [template gallery](https://tobilife.github.io/tobiglass/templates/), each one HTML file with light and dark themes.
- **Every Lucide icon and our own originals**, drawn with a lighter line and an optional glow, plus Tailwind utilities and motion attributes.
- **Accessible by default.** Reduced motion, reduced transparency and forced colours are all respected.

## Quick start

### HTML, no build step

```html
<script src="https://tobilife.github.io/tobiglass/tobiglass.global.js"></script>

<nav data-glass style="border-radius: 999px">…</nav>
<button data-glass data-glass-press style="border-radius: 999px">Get started</button>
<tobi-switch name="wifi" checked></tobi-switch>
```

One file, about 21 kB gzipped. It turns every `data-glass` element into glass, registers the `<tobi-*>` elements and exposes the API as `window.TobiGlass`.

### React

```tsx
import { Glass } from 'tobiglass/react'
import { Switch } from 'tobiglass/react/switch'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from 'tobiglass/react/dialog'
import { Toaster, toast } from 'tobiglass/react/toast'

export function Example() {
  return (
    <>
      <Glass as="button" press className="rounded-full px-6 h-12">Save</Glass>
      <label>Wi-Fi <Switch name="wifi" defaultChecked /></label>

      <Dialog>
        <DialogTrigger>Delete</DialogTrigger>
        <DialogContent>
          <DialogTitle>Delete this file?</DialogTitle>
          <DialogClose onClick={() => toast.success('Deleted')}>Delete</DialogClose>
        </DialogContent>
      </Dialog>
      <Toaster />
    </>
  )
}
```

Every entry starts with `"use client"` and renders safely on the server, so it works from a Next.js server component.

## Install

tobiglass is **not on npm yet**, so `npm install tobiglass` and `npx shadcn add` do not work today. Until it is published:

- **Script tag:** use `https://tobilife.github.io/tobiglass/tobiglass.global.js` as above.
- **Package:** clone this repository, run `npm install && npm run build`, and use `dist/`.

| Import | What it gives you |
| --- | --- |
| `tobiglass` | `attachGlass`, `attachPress`, `observeGlass`, `setRefractionBackend`, the optics and spring helpers. No side effects. |
| `tobiglass/auto` | Turns every `data-glass` element in the document into glass, now and later. |
| `tobiglass/elements` | Registers the `<tobi-*>` elements and exports `toast`. |
| `tobiglass/react` | `Glass`, `useGlass` and the motion hooks `usePress`, `useReveal`, `useTilt`, `useCountUp`. React 18 or later. |
| `tobiglass/react/<name>` | One component per entry ([list below](#components)). React 19 with `@ui-sdk/react` and `@ui-sdk/core` `>=0.1.0-beta.25 <0.2.0`, optional peer dependencies. |
| `tobiglass/tailwind`, `tobiglass/tailwind.css` | Tailwind v3 plugin and v4 stylesheet. |
| `tobiglass/icons` | Lucide icons and tobiglass originals as tree-shaken named exports. |
| `tobiglass/elements/jsx` | Types only: the `<tobi-*>` tags for React's JSX. |

## Components

Each name links to its page on the website, with a live example, its props and what to use it for.

| Group | Components |
| --- | --- |
| Actions | [Button](https://tobilife.github.io/tobiglass/components/button/), [Icon button](https://tobilife.github.io/tobiglass/components/icon-button/), [Button group](https://tobilife.github.io/tobiglass/components/button-group/), [Toggle and toggle group](https://tobilife.github.io/tobiglass/components/toggle/) |
| Selection | [Switch](https://tobilife.github.io/tobiglass/components/switch/), [Checkbox](https://tobilife.github.io/tobiglass/components/checkbox/), [Radio group](https://tobilife.github.io/tobiglass/components/radio-group/), [Segmented control](https://tobilife.github.io/tobiglass/components/segmented-control/) (experimental), [Select](https://tobilife.github.io/tobiglass/components/select/), [Tabs](https://tobilife.github.io/tobiglass/components/tabs/) |
| Inputs | [Slider](https://tobilife.github.io/tobiglass/components/slider/), [Field](https://tobilife.github.io/tobiglass/components/field/), [Input](https://tobilife.github.io/tobiglass/components/input/), [Textarea](https://tobilife.github.io/tobiglass/components/textarea/), [Tag input](https://tobilife.github.io/tobiglass/components/tag-input/), [Stepper](https://tobilife.github.io/tobiglass/components/stepper/), [Combobox](https://tobilife.github.io/tobiglass/components/combobox/), [Date picker](https://tobilife.github.io/tobiglass/components/date-picker/) |
| Navigation | [Breadcrumb](https://tobilife.github.io/tobiglass/components/breadcrumb/) |
| Overlays | [Dialog](https://tobilife.github.io/tobiglass/components/dialog/), [Drawer](https://tobilife.github.io/tobiglass/components/drawer/), [Menu](https://tobilife.github.io/tobiglass/components/menu/), [Popover](https://tobilife.github.io/tobiglass/components/popover/), [Tooltip](https://tobilife.github.io/tobiglass/components/tooltip/) |
| Feedback | [Toast](https://tobilife.github.io/tobiglass/components/toast/), [Progress](https://tobilife.github.io/tobiglass/components/progress/), [Alert](https://tobilife.github.io/tobiglass/components/alert/), [Banner](https://tobilife.github.io/tobiglass/components/banner/), [Skeleton](https://tobilife.github.io/tobiglass/components/skeleton/), [Spinner](https://tobilife.github.io/tobiglass/components/spinner/), [Empty state](https://tobilife.github.io/tobiglass/components/empty-state/) |
| Display | [Badge](https://tobilife.github.io/tobiglass/components/badge/), [Card](https://tobilife.github.io/tobiglass/components/card/), [Accordion](https://tobilife.github.io/tobiglass/components/accordion/), [Kbd](https://tobilife.github.io/tobiglass/components/kbd/), [Carousel](https://tobilife.github.io/tobiglass/components/carousel/), [Avatar](https://tobilife.github.io/tobiglass/components/avatar/), [Avatar group](https://tobilife.github.io/tobiglass/components/avatar-group/), [Stat](https://tobilife.github.io/tobiglass/components/stat/) |
| Layout | [Separator](https://tobilife.github.io/tobiglass/components/separator/) |
| Desktop | [Window](https://tobilife.github.io/tobiglass/components/window/), [Dock](https://tobilife.github.io/tobiglass/components/dock/), [Control tile](https://tobilife.github.io/tobiglass/components/control-tile/), [Liquid meter](https://tobilife.github.io/tobiglass/components/liquid-meter/) |

Props follow UI SDK (`checked`, `onCheckedChange`, `value`, `onValueChange`, `render`, …). tobiglass adds only `glass` (glass options, or `false`), `motion` (`false` turns the springs off) and `press`. All components share colour tokens in `light-dark()` (`--tobi-accent`, `--tobi-panel`, `--tobi-ink`, …), so setting them on `:root` restyles everything. Popups open in the top layer and share `--popup-tint`.

## Glass on any element

```html
<div data-glass class="card">…</div>
<button data-glass data-glass-press>Save</button>
<div data-glass="frost">Always frosted</div>
```

The element stays what it is: a `<button>` keeps its keyboard, focus and form behaviour. Glass follows the element's size and `border-radius`, and everything else is a CSS property:

| Property | Default | What it is |
| --- | --- | --- |
| `--glass-bevel` | `16` | Width of the bending rim, px |
| `--glass-depth` | `24` | Thickness of the glass, px. More bends more. |
| `--glass-ior` | `1.5` | Index of refraction |
| `--glass-profile` | `convex` | `convex`, `circle` or `lip` |
| `--glass-dispersion` | `0` | 0 to 0.5, splits colours at the rim |
| `--glass-blur` | `0.5` | Frost, px |
| `--glass-saturate` | `1.4` | Saturation of the backdrop |
| `--glass-brightness` | `1.03` | Brightness of the backdrop |
| `--glass-specular` | `0.6` | Rim light, 0 to 1 |
| `--glass-light` | `315` | Light direction, degrees clockwise from up |
| `--glass-tint` | `rgb(255 255 255 / .1)` | Colour of the glass body |
| `--glass-shadow` | a soft drop shadow | Any `box-shadow` |
| `--glass-mode` | `auto` | `auto`, `refract`, `webgl`, `frost` or `off` |

After changing a `--glass-*` property at runtime, call `glassOf(element)?.refresh()`; size changes are followed on their own. From script, the same options apply (script wins over CSS, CSS over the defaults):

```ts
import { attachGlass, attachPress } from 'tobiglass'

const glass = attachGlass(element, { depth: 40, dispersion: 0.1 })
glass.update({ depth: 60 })
await glass.ready // resolves when refraction is on
glass.destroy()

attachPress(button) // gel press: swells, follows a drag, springs back
```

## Browser support

| Engine | What you get |
| --- | --- |
| Chromium (Chrome, Edge, Android) | Live refraction of the real backdrop, optional chromatic dispersion |
| Safari 17+, Firefox 105+, every iOS browser | Refraction in WebGL2 over a redrawn picture of the page, with the same blur, tint and rim light |
| WebGL2 missing, context lost, reduced transparency or forced colours | Frosted glass: blur, saturation and rim light, no bend |
| No `backdrop-filter` at all | Tint and rim light only |

Only Chromium draws SVG filters inside `backdrop-filter`, so only Chromium bends the real page. Elsewhere a glass starts frosted while a separate chunk (`tobiglass.webgl.global.js`, about 12 kB gzipped) loads on the first glass. It redraws the area behind the glass with Canvas 2D and bends it in one shared WebGL2 context. It redraws only when the picture can change, such as on resize, a DOM or style change, a loaded image or font, or the end of an animation, and not when the page scrolls. A playing `<video>`, or a `<canvas>` marked `data-glass-source`, is redrawn every frame.

The redrawn picture is an approximation. It has backgrounds and gradients, borders, text, images, same-origin or CORS video and canvas, opacity, clipping and stacking order. It leaves out box and text shadows, `::before` and `::after`, rotation and skew, masks and `clip-path`, inline SVG, iframes, cross-origin images without CORS, blend modes, the native look of form controls and other glass.

`setRefractionBackend('frost')` turns the WebGL path off everywhere, and `'webgl'` uses it in Chromium too, for testing. On the script tag, `data-webgl="off"` does the same as `'frost'`.

## Performance

These numbers come from this repository's CI, measured in headless Chromium.

| Measure | Result |
| --- | --- |
| Script-tag bundle | 20.7 kB gzipped (budget 22 kB) |
| WebGL chunk, other engines only | 11.8 kB gzipped (budget 14 kB) |
| One React component, its own code | Budget of 3 kB gzipped (3.5 kB for Date picker and Dock, 3.25 kB for Alert and Banner, 4.25 kB for Window), checked on every CI run |
| A 900×500 panel, from attach to refracting | 7.8 ms (median of 15 runs) |
| Its refraction map | About 7,000 pixels instead of about 360,000, from corner and edge pieces |
| Gallery compositor time per scrolling frame | 4 ms, down from 29 ms (1600×1000, device pixel ratio 2) |

Every filtered glass costs the GPU one extra pass per frame, so tobiglass keeps the total bounded. Glass more than a viewport away from the screen drops its filter until it comes back. At most 1.5 viewports of glass area filter at once, smallest surfaces first, and the limit drops when frames run late (`setGlassBudget`). While the page scrolls, glass keeps its blur, colour and rim light but stops bending, and bends again 0.25 s after scrolling stops: the edge bend is hard to see in motion and is the largest cost per frame (`setGlassScrollPause(ms)`, `0` keeps it bending). Glass attached together is measured in one pass and written in one pass. Keep the glass on one screen to a few dozen surfaces, not hundreds.

## More in the box

**Custom elements.** `<tobi-switch>`, `<tobi-checkbox>`, `<tobi-slider>` and `<tobi-segmented>` are form-associated: they appear in `FormData`, reset with the form and respond to their `<label>`. `<tobi-dialog>` wraps a native `<dialog>`, and `<tobi-toaster>` with `toast()` shows notices.

```html
<tobi-dialog id="confirm" label="Delete file?">
  <h2>Delete this file?</h2>
  <button data-close="cancel">Cancel</button>
  <button data-close="delete">Delete</button>
</tobi-dialog>
```

**Tailwind CSS.** Base styles sit in `@layer base`, so your utilities always win, and the glass takes its shape from `rounded-*`.

```css
@import "tailwindcss";
@import "tobiglass/tailwind.css";
```

```html
<nav class="tobi-glass glass-depth-32 glass-tint-white/10 rounded-full px-6 py-3">…</nav>
```

**Icons.** Every [Lucide](https://lucide.dev) icon (ISC License) and a set of tobiglass originals (MIT) drawn on the same grid, such as `window-sunk`, `porthole` and `tide-gauge`, all with a 1.75 line, an optional `duo` glow and glass tiles. Import only what you use from `tobiglass/icons`, or load `tobiglass-icons.global.js` and write `<tobi-icon name="sparkles">`. [Browse them](https://tobilife.github.io/tobiglass/icons/).

**Motion.** `data-reveal`, `data-reveal-stagger`, `data-tilt`, `data-count` and `data-toast` add entrances, pointer tilt, count-up numbers and toasts without script. In React the same come as `useReveal`, `useTilt`, `useCountUp` and `usePress`.

**Templates.** 302 pages in ten categories: marketing, auth, forms, app, navigation, feedback, commerce, content, data and desktop. Each has light and dark themes, a phone layout, keyboard support and controls that respond. On each card in the [gallery](https://tobilife.github.io/tobiglass/templates/), **Copy code** gives you the file and **Copy prompt** gives you the code with instructions for an AI coding tool.

**For AI coding agents.** [`llms.txt`](https://tobilife.github.io/tobiglass/llms.txt) describes the API, [`api/v1/catalog.json`](https://tobilife.github.io/tobiglass/api/v1/catalog.json) lists every template, and two skills ship in this repository: [`skills/tobiglass`](skills/tobiglass/SKILL.md) for using the library and [`skills/tobiglass-design`](skills/tobiglass-design/SKILL.md) for designing new pages in this style.

## Accessibility

- With `prefers-reduced-motion`, springs and entrances do not run.
- With `prefers-reduced-transparency`, glass becomes a solid surface (`--glass-solid`, default `Canvas`).
- With `forced-colors`, system colours and a real border replace the glass.
- Controls keep native roles, a roving tab stop where it applies, and follow `dir="rtl"`.
- Glass does not check contrast for you: text over a busy backdrop needs a tint or frost strong enough to stay readable.

## Known limits

- **Glass inside glass** sees only its glass parent's content, not the page, because `backdrop-filter` makes the parent a backdrop root. Make them siblings.
- **The bend reads only what is under the element.** A rim cannot pull in pixels from outside its own box.
- **Elliptical corners** (`border-radius: 40px / 20px`) are treated as circular, using the first value.
- **Outside Chromium** the bend shows a redrawn picture of the page, with the gaps listed under [Browser support](#browser-support).
- **Headless screenshots** clipped at a device pixel ratio above 1 lose the filter in Chromium. Capture the whole page and crop.

## Contributing

```sh
npm install
npx playwright install chromium
npm run check   # typecheck, unit tests, build, site build, browser tests, size budgets
```

`src/core` is pure math with no DOM, `src/dom` attaches it to elements, `src/webgl` is the renderer for other engines, and `src/elements` and `src/react` sit on top. `templates/` and `site/` build the website. The video above is made by [`scripts/tour`](scripts/tour) with [fframes](https://github.com/dmtrKovalenko/fframes) from footage of the live site. Read [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and the [changelog](CHANGELOG.md).

## License

[MIT](LICENSE)
