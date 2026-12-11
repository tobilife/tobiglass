# Contributing

Thanks for helping. This project stays small on purpose; a change is welcome when it keeps these true:

- Zero runtime dependencies. Chromium bends through the compositor with no re-drawing of the page; the WebGL path in `src/webgl/` is for other engines only and loads on demand.
- Every module imports without a DOM.
- Controls keep native semantics: role, keyboard, form value, label, RTL.
- Motion respects `prefers-reduced-motion`; glass respects `prefers-reduced-transparency` and `forced-colors`.

## Set up

```sh
npm install
npm run check
```

`npm run check` is what CI runs: typecheck, unit tests, build, site build, browser tests and the size budget. The browser tests need the Chromium that matches the pinned Playwright version (`npx playwright install chromium`).

## Changes

- **A bug**: add a test that fails without the fix.
- **A control**: ship it with browser tests for role, keyboard, form value and disabled state, a row in both READMEs and a line in `CHANGELOG.md`.
- **A template**: one file, `templates/NN-slug.html`, with the next free number. `npm run build:site` tells you which rule it breaks. Sample text must be invented: no real brands, people or copied designs.
- **Docs**: English in `README.md`, Korean in `README.ko.md`. Change both or neither.
- **The README video** (`docs/tour.webp`) is footage of the deployed site. To make a new one, change `scripts/tour/` in a pull request: the `Tour video` workflow captures the site, cuts it with [fframes](https://github.com/dmtrKovalenko/fframes) and commits the WebP to that branch. CI on that bot commit waits for a maintainer to approve it, so approve it or push once more afterwards.

Code comments are Korean; README, changelog and commit messages are English. Commit messages say what changed and why in plain sentences.

## Pull requests

Keep them to one topic, describe what you tested, and expect a review within a week. Bundle size increases need a reason in the description.
