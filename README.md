# tobiGlass

Liquid glass for any framework. The browser's compositor bends whatever is behind the element, live, from a physically derived displacement map. No WebGL, no snapshot of the page, no runtime dependencies.

[![demo](docs/demo.png)](https://tobilife.github.io/tobiglass/)

**[Live demo](https://tobilife.github.io/tobiglass/)** (Chromium for the bend; other browsers get the frosted fallback)

```html
<script src="tobiglass.global.js"></script>

<button data-glass data-glass-press style="border-radius: 999px">Get started</button>
<tobi-switch name="wifi" checked></tobi-switch>
```

## Why

Glass that refracts needs the pixels behind it, and a page cannot read its own pixels. Kits usually work around that by re-drawing the DOM into a canvas and bending that picture in WebGL. The re-draw is a second, partial browser renderer: it misses whatever it was not taught (shadows, masks, rotation, pseudo-elements, cross-origin images, video), and it costs a re-paint whenever the page changes.

tobiGlass hands the job to the compositor instead: `backdrop-filter: url(#filter)` with an `feDisplacementMap` whose map is computed from Snell's law over the bevel's cross-section. The backdrop is the real one, so video, canvas, iframes, transforms and animation all bend, and nothing is re-drawn in script while the page moves.

## Browser support

| Engine | What you get |
| --- | --- |
| Chromium (Chrome, Edge, Android) | Live refraction, optional chromatic dispersion |
| Safari, Firefox, every iOS browser | Frosted fallback: blur, saturation and the same rim light. No bend. |
| No `backdrop-filter` at all | Tint and rim light only |

Refraction is Chromium-only today because other engines do not draw SVG filters in `backdrop-filter`. Detection is conservative (it does not trust `CSS.supports` alone); call `setRefractionSupport(true)` to opt an engine in once it ships.

## Install

```sh
npm install tobiglass
```

Not on npm yet. Until it is, clone this repository, run `npm install && npm run build`, and use `dist/`.

## Use

### Any element, by attribute

```js
import 'tobiglass/auto'
```

```html
<div data-glass class="card">…</div>
<button data-glass data-glass-press>Save</button>
<div data-glass="frost">Always frosted</div>
```

Elements added or removed later are picked up. The element stays what it is: a native `<button>` keeps its keyboard, focus, form and screen reader behaviour.

Glass follows the element's size and `border-radius`. Everything else is CSS:

```css
.card {
  border-radius: 32px;
  --glass-bevel: 22;        /* width of the bending rim, px */
  --glass-depth: 38;        /* thickness of the glass, px: more bends more */
  --glass-ior: 1.5;         /* index of refraction */
  --glass-profile: convex;  /* convex | circle | lip */
  --glass-dispersion: 0.1;  /* 0–0.5, splits colours at the rim */
  --glass-blur: 0.5;        /* frost, px */
  --glass-saturate: 1.4;
  --glass-brightness: 1.03;
  --glass-specular: 0.6;    /* rim light, 0–1 */
  --glass-light: 315;       /* light direction, degrees clockwise from up */
  --glass-tint: rgb(255 255 255 / 0.1);
  --glass-shadow: 0 12px 32px -10px rgb(0 0 0 / 0.3);
}
```

A change to a `--glass-*` property is not observable from script: call `glassOf(element)?.refresh()` after changing one at runtime. Size changes are followed automatically.

### From script

```ts
import { attachGlass, attachPress } from 'tobiglass'

const glass = attachGlass(element, { depth: 40, dispersion: 0.1 })
glass.update({ depth: 60 })
glass.destroy()

attachPress(button) // gel press: swells, follows a drag, springs back
```

Options given in script win over CSS, which wins over the defaults.

### Controls

```js
import 'tobiglass/elements'
```

| Element | Role | Keyboard | Form value |
| --- | --- | --- | --- |
| `<tobi-switch checked name value disabled>` | `switch` | Space, Enter | `value` (default `on`) when checked |
| `<tobi-slider min max step value name disabled>` | `slider` | Arrows, PageUp/PageDown, Home/End | the number |
| `<tobi-segmented value name disabled>` with `<button value>` children | `radiogroup` | Arrows, Home/End, one tab stop | the selected value |

They are form-associated custom elements: they appear in `FormData`, reset with the form, respond to their `<label>`, and fire `input` / `change`. The thumb is an opaque knob at rest and swells into a clear lens while held or moving. Style them with `--switch-on`, `--switch-off`, `--slider-fill`, `--slider-rail`, `--segmented-bg` and `::part(track | thumb | rail | fill | lens)`.

### React

```tsx
import { Glass, useGlass } from 'tobiglass/react'

<Glass as="button" press glass={{ depth: 40 }} className="rounded-full px-6 h-12">Save</Glass>

const ref = useGlass<HTMLDivElement>({ bevel: 20 })
<div ref={ref} className="rounded-3xl p-6" />
```

Safe to render on the server; the glass attaches in an effect. The custom elements work in React 19 as plain tags.

## Accessibility

- `prefers-reduced-motion`: springs do not run; state changes are instant.
- `prefers-reduced-transparency`: the glass becomes a solid surface (`--glass-solid`, default `Canvas`).
- `forced-colors`: system colours and a real border replace the glass.
- Controls use native roles, a roving tab stop where it applies, and follow `dir="rtl"`.

## Limitations

- **No bend outside Chromium.** See the table above. If the bend is essential on iOS, this is the wrong tool.
- **Glass inside glass** only sees its glass parent's contents, not the page: `backdrop-filter` makes the parent a backdrop root. Make such elements siblings.
- **The bend reads only what is under the element.** A rim cannot pull in pixels from outside its own box.
- **Elliptical corners** (`border-radius: 40px / 20px`) are treated as circular, using the first value.
- **Headless screenshots** taken with a `clip` at a device pixel ratio above 1 omit the filter in Chromium; capture the page and crop.

## Develop

```sh
npm install
npm run check   # typecheck, unit tests, build, browser tests, size budget
```

`src/core` is pure math with no DOM (optics, map generation, springs). `src/dom` attaches it to elements. `src/elements` and `src/react` are thin layers on top. Open `demo/index.html` after a build.

## License

MIT
