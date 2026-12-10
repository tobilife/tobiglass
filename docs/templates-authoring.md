# Writing a template

A template is one HTML file in `templates/`, named `<id>-<slug>.html`, that a person can copy into a project and that an agent can port. `scripts/templates.mjs` rejects a file that breaks a rule below, and the browser tests open every template at 375px in both themes.

## Start from an existing file

Copy the `<head>` of `templates/01-hero.html`: the token line, the `data-theme` override, `.glass`, `.btn` and the focus rule are shared by every template. Change only the palette values.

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
- No console errors. The body text colour differs between themes and follows `data-theme`.

## Glass

- Add `data-glass` to a surface and `data-glass-press` to a pressable one. Tune with `--glass-*` custom properties in CSS.
- Glass inside glass only bends its glass parent: keep glass surfaces as siblings. A `.btn` with `data-glass` inside a glass card is fine as a small accent, but a card inside a card is not.
- Use the elements for controls: `<tobi-switch>`, `<tobi-slider>`, `<tobi-segmented>` (with `<button value>` children), `<tobi-checkbox>`, `<tobi-dialog>`, and `TobiGlass.toast()`. Keep native `<input>`, `<button>`, `<a>`, `<table>`, `<form>` and `<label>` for everything else.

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
