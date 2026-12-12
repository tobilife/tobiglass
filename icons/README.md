# tobiglass original icons

Icons drawn for tobiglass, under the project's MIT License. They sit beside the Lucide set in `tobiglass/icons`, `tobiglass-icons.global.js` and the icons page, and `scripts/icons.mjs` turns them into `src/icons/own.ts` at build time.

## Adding one

- One file per icon, `icons/<name>.svg`, with a kebab-case name that Lucide does not use (the build checks Lucide's names and old names).
- The first line is the shared `<svg …>` line of the other files: a 24 × 24 grid, stroke 2, round caps and joins, no fill. The build draws it at 1.75.
- Inside it only self-closing `<path>`, `<circle>`, `<ellipse>`, `<rect>`, `<line>`, `<polyline>` and `<polygon>`, with plain numbers: no `transform`, `class`, `style` or fill other than `currentColor`.
- Keep the drawing inside 2 to 22 on both axes, like Lucide, and check it at 16 and 24 px: shapes closer than 2 units run together.
- Add three or more search words to `tags.json`.
- Draw it yourself. Do not trace or copy another icon set.
