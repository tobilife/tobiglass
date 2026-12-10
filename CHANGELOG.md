# Changelog

## 0.2.0

- New controls: `<tobi-checkbox>` (with a mixed state), `<tobi-dialog>` (on the native dialog) and `<tobi-toaster>` with `toast()`.
- Templates: 56 self-contained pages in nine categories (marketing, auth, forms, app, navigation, feedback, commerce, content, data) with light and dark themes, a gallery with **Copy code** and **Copy prompt**, and a build that rejects a template breaking the rules.
- Each template has its own drawn backdrop (orbit, dunes, ribbons, contours, equalizer, discs, bands, dot grid) as inline SVG with sharp detail for the glass to bend, themed with `light-dark()`.
- The home page stage is dark and plain: a faint grid, an outlined wordmark and one sphere.
- The gallery loads previews as they scroll into view, fetches code and prompts on demand and shows 24 templates at a time; template ids may have up to four digits.
- `scripts/check-template.mjs` checks single templates and takes screenshots; `docs/templates-authoring.md` lists the rules.
- Fix: buttons in templates 01-08 used an invalid `font` shorthand and fell back to the browser font.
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
