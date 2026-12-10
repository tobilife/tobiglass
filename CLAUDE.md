# Working on tobiglass

Liquid glass through the browser compositor: a displacement map from Snell's law, applied with `backdrop-filter: url(#svg-filter)`. Zero runtime dependencies.

## Layout

| Path | What |
| --- | --- |
| `src/core/` | Pure math, no DOM: `optics.ts` (profiles, refraction curve), `map.ts` (displacement and rim-light rasters), `math.ts` (rounded-rect distance), `spring.ts`. |
| `src/dom/` | `glass.ts` (`attachGlass`), `filter.ts` (shared SVG filters per root, PNG cache, base styles), `press.ts`, `auto.ts` (attributes), `support.ts` (engine detection). |
| `src/elements/` | Form-associated custom elements. |
| `src/react/` | `Glass`, `useGlass`. React is an optional peer. |
| `demo/index.html` | The site's home page. Plain chrome with a light/dark switch; glass only on the stages. |
| `templates/NN-slug.html` | Copy-ready pages, one file each, first line `<!-- @meta {…} -->`. Rules are enforced by `scripts/templates.mjs`. |
| `site/gallery.html` | The template gallery shell; `scripts/build-site.mjs` fills it and writes `_site/` (home, gallery, `api/v1/`, `llms.txt`), which `.github/workflows/pages.yml` pushes to `gh-pages`. |
| `skills/tobiglass/SKILL.md` | The skill for agents that use the library in another project. |
| `test/` | Vitest, node environment (no DOM on purpose: this is also the server-rendering test). |
| `e2e/` | `node:test` + Playwright against the built `dist/`. |

## Rules

- `npm run check` must pass before a push: typecheck, unit tests, build, browser tests, site build, size budget (18 kB gzip for the global bundle).
- No runtime dependencies. No WebGL and no re-drawing of the page: the point of the project is that the compositor does the bending.
- Every module must import without a DOM (`test/ssr.test.ts`).
- Anything that moves respects `prefers-reduced-motion`; glass respects `prefers-reduced-transparency` and `forced-colors`.
- Controls keep native semantics: role, keyboard, form value, label, RTL. A new control ships with browser tests for each.
- Pixel tests capture the whole page and crop: a clipped capture at a device pixel ratio above 1 drops the filter in headless Chromium.
- Refraction is Chromium-only. Do not claim otherwise in docs; the fallback is the product on other engines.
- Code comments are Korean; README, changelog and commit messages are English.
- A user-visible change gets a line in `CHANGELOG.md`. Docs exist in English (`README.md`) and Korean (`README.ko.md`): change both or neither.
- Themes use `light-dark()` with `:root[data-theme=…]{color-scheme:…}`, never `prefers-color-scheme` for colours, so the switch can override the system.
- In build scripts pass a function as the replacement to `String.replace`: template code contains `$`.
- Tag pushes are refused from cloud sessions; releases are cut by the owner on GitHub (`release.yml` then publishes to npm if `NPM_TOKEN` is set).
