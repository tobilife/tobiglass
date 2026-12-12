# Writing a template

A template is one HTML file in `templates/`, named `<id>-<slug>.html`, that a person can copy into a project and that an agent can port. `scripts/templates.mjs` rejects a file that breaks a rule below, and the browser tests open every template at 375px in both themes.

## Start from an existing file

Copy the `<head>` of `templates/01-hero.html`: the token line, the `data-theme` override, `.glass`, `.btn` and the focus rule are shared by every template. Change only the palette values.

## Type scale

Pick font sizes from one ladder: 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28, 32, 34, 40, 44, 48, 56 and 64 px. Body text is 15 to 17, labels and table cells 12 to 14, card titles 17 to 22, page titles 28 and up (join two steps with `clamp()` for a title that grows with the screen). Half pixels and in-between sizes such as 19 or 26 px blur the hierarchy; the audit lists them as `type-scale`.

## Rules the build enforces

- First line: `<!-- @meta {"id","slug","title","category","summary","tags"} -->`. `id` is two to four digits and unique; `summary` is at most 160 characters; `category` is one of the list in `scripts/templates.mjs`.
- Then `<!doctype html>`, `<html lang="en">`, a viewport meta and a `<title>`.
- The library is loaded exactly once with `<script src="../dist/tobiglass.global.js"></script>`, before your own inline script.
- No external resources: no `http(s)://` in `src`, `href` or `url()`, no `@import`, no web fonts. Sample links are `#fragment` links. Pictures are inline SVG or CSS gradients.
- Colours come from `light-dark()`, with `:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}`. Never `prefers-color-scheme`.
- An animation needs a `prefers-reduced-motion` rule that stops it.
- No inline event handlers (`onclick=`); use `addEventListener` in one `<script>` at the end.
- Every `<img>` has `alt`.

## Rules the browser tests enforce

- At least one visible `data-glass` element or `<tobi-*>` control.
- No horizontal overflow at 375px, also with a wider font (the tests add `letter-spacing:.04em`): fonts differ between machines, so leave slack and let rows wrap or scroll.
- Every `button`, `a[href]`, `input` and `<tobi-*>` control has a name: text, `aria-label`, `aria-labelledby` or a wrapping `<label>`.
- Every visible `button` and `a[href]` does something when pressed (see "Everything responds").
- No console errors. The body text colour differs between themes and follows `data-theme`.

## Quality the browser measures

`e2e/templates.test.mjs` measures the drawn page in both themes (`TEMPLATES=03,105 node --test e2e/templates.test.mjs` runs a few):

- No horizontal overflow at 320px either.
- Text contrast of at least 4.5:1 (3:1 at 24px, or 18.66px bold), read from the pixels drawn behind each piece of text with the text hidden, one phone screen at a time down the page. Text you cannot see there is skipped: outside its scroll box, or under a fixed or sticky bar (a line only partly under a bar is measured on its visible part, and a sliver narrower than half a letter is skipped). So is the page behind an open modal dialog, and behind an overlay that dims the page: give that overlay `data-scrim`, and only text inside its box (the hole it leaves) and inside dialogs is measured. Each line of a paragraph is measured on its own. Glass and the backdrop count, and on an uneven backdrop the worst fifth of the pixels decides, so busy shapes behind text fail.
- The same contrast on the first screen with reduced transparency, where glass turns solid (`--glass-solid`, `Canvas` by default). A filled button with white text sets `--glass-solid` to its fill and `--glass-solid-text` to white: the solid rule sets its own text colour, and a one-class selector in the template does not outrank it.
- No text drawn below 11px.
- Touch targets of at least 24×24px, unless a 24px circle around a smaller one touches no other target (WCAG 2.5.8). Links inside a sentence are exempt.
- Every keyboard stop shows a visible change when it takes focus, and focus never lands on something off screen.

A template that still fails one of these is listed with the check's name in `e2e/template-debt.json`. The list only shrinks: a new failure fails the test, and so does a listed failure that has been fixed until it is taken off the list. `node scripts/audit-templates.mjs` turns the results into `docs/templates-audit.md`.

## Everything responds

A template is a working page, not a picture of one. The checker presses every visible `button` and `a[href]` and fails the file if nothing happens.

- A control does its job where the page can show it: open the dialog, filter the list, switch the tab, add the row, validate the form, scroll to a section that exists (`href="#pricing"` with an element that has that id).
- A link or button whose real destination is outside the page (another route, a download, an account action) says so with a toast: `data-toast="Opens the docs"`, optionally `data-toast-type="success|warning|error"` and `data-toast-description="…"`. The library shows the toast and stops a `#` link from jumping. Write a message that names what would happen; never a bare "Clicked".
- Brand marks and logos that are links scroll to the top (`href="#top"` with `id="top"` on `<body>` or the first element).

## Motion

The library drives motion from attributes; with `prefers-reduced-motion` nothing is hidden and nothing moves. Every template uses it, and the build rejects one that does not.

- `data-reveal` on a block makes it rise in when it enters the viewport. Values: `up` (default), `down`, `left`, `right`, `scale`, `fade`; `data-reveal-delay="120"` in ms.
- `data-reveal-stagger="70"` on a parent reveals its children one after another. Use it on grids, lists and rows of cards; cap long lists by wrapping only the first screenful.
- `data-tilt="6"` tips a card toward the pointer (degrees). Use it on a few showcase cards, not on forms, tables or anything with many controls. It sets `--pointer-x` and `--pointer-y`, which you can use for a highlight. Put it on a `::after` overlay (`position:absolute;inset:0;border-radius:inherit;pointer-events:none`), not on the glass element itself, where a `background` would replace the glass tint: `background:radial-gradient(circle at var(--pointer-x,50%) var(--pointer-y,0%),rgb(255 255 255/.18),transparent 60%)`.
- `data-count` on an element whose text contains a number counts up to it (`$48,210`, `99.99%`, `12k` all work). Use it on headline figures, not on every number.
- `data-glass-press` on anything pressable.
- In CSS: `html{scroll-behavior:smooth}` and `@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`; hover and focus states on links, rows and cards with a short `transition` on `background-color`, `color`, `box-shadow` or `opacity` (not on `scale` or `translate`, which the press and reveal own). State changes you script (a panel opening, a row leaving, a number changing) get a transition too, with a reduced-motion rule.
- Do not put `data-reveal` on `<body>`, on `.scene`, on fixed or sticky bars, or on a `<tobi-dialog>`. A container that holds glass is moved but never faded (a faded ancestor would cut the glass off from the page behind it); the library handles that.

## Glass

- Add `data-glass` to a surface and `data-glass-press` to a pressable one. Tune with `--glass-*` custom properties in CSS.
- Glass inside glass only bends its glass parent: keep glass surfaces as siblings. A `.btn` with `data-glass` inside a glass card is fine as a small accent, but a card inside a card is not.
- Use the elements for controls: `<tobi-switch>`, `<tobi-slider>`, `<tobi-segmented>` (with `<button value>` children), `<tobi-checkbox>`, `<tobi-radio-group>` (with `<tobi-radio value>` children, also as cards), `<tobi-listbox>` (an always-visible list to pick from), `<tobi-disclosure>` (around `<details>`), `<tobi-dialog>`, and `TobiGlass.toast()`. Keep native `<input>`, `<button>`, `<a>`, `<table>`, `<form>`, `<select>` and `<label>` for everything else.
- `<tobi-radio-group>`, `<tobi-listbox>` and `<tobi-disclosure>` are defined a moment after the page loads. Listen for `change` as usual; code that reads `.value` during start-up runs after `await TobiGlass.loadControls()`. Name them with `aria-labelledby` pointing at the visible label.

## Windows

The Desktop templates draw windows on a desktop. A window is a working control, not a picture of one:

- The title bar moves the window with the pointer and with the arrow keys when it has focus (Shift for bigger steps), and the window never leaves the page. Keep a way back: a button or double-click that puts it where it started.
- Close, minimise and zoom are real buttons with names; when a window closes or shrinks to the dock, focus goes to the dock item that reopens it.
- On a phone the windows stop floating and stack in the page, full width, so nothing overlaps or overflows at 320px.

## The backdrop

Glass needs something sharp to bend. Each template draws its own scene as inline SVG:

```html
<div class="scene" aria-hidden="true"><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" focusable="false">…</svg></div>
```

- Two or three large blurred ellipses for colour (`filter id="scene-blur"`), then crisp shapes on top: lines, rings, bars, discs, ribbons, a landscape, a pattern. Finish with the grain rectangle.
- Give every id inside the SVG a `scene-` prefix; the library owns `tobiglass-*`.
- Colour the shapes with classes and `light-dark()` in the `<style>`, pale in light and deep in dark, so text on glass keeps its contrast in both.
- Pick a scene that fits the subject and differs from the neighbouring templates. Keep it still unless motion is the point.

## Content

- Realistic sample copy in English; invented names and brands only. No real companies, people or logos.
- One clear job per template. If it has behaviour (validation, a toggle, a dialog), write it in the inline script and keep it short.
- Check your work: `npm run build`, then `node scripts/check-template.mjs --shots <dir> templates/<file>` and look at the screenshots in both themes.
- Then `npm run thumbs -- <id>` for the gallery picture; the site build refuses a template whose picture is out of date. On a pull request, the Thumbnails workflow redraws the pictures of changed templates and commits them to the branch.
