# Working on tobiglass

Liquid glass through the browser compositor: a displacement map from Snell's law, applied with `backdrop-filter: url(#svg-filter)`. Zero runtime dependencies.

## Layout

| Path | What |
| --- | --- |
| `src/core/` | Pure math, no DOM: `optics.ts` (profiles, refraction curve), `map.ts` (displacement and rim-light rasters), `math.ts` (rounded-rect distance), `spring.ts`. |
| `src/dom/` | `glass.ts` (`attachGlass`), `filter.ts` (shared SVG filters per root, PNG cache, base styles), `press.ts`, `auto.ts` (attributes), `support.ts` (engine detection). |
| `src/elements/` | Form-associated custom elements. Radio group, listbox and disclosure are defined in `controls.ts` (one `define-<name>.ts` entry each for `tobiglass/elements/<name>`) and built into `tobiglass.controls.global.js`, which `load.ts` in the global bundle fetches only when their tags appear; that file takes the glass engine from `window.TobiGlass` (`from-global.ts`) instead of bundling it. |
| `src/react/` | `Glass`, `useGlass`, motion hooks (React 18+). React is an optional peer. |
| `src/react/<name>.tsx` | One component per entry (`tobiglass/react/<name>`), React 19+, behaviour from UI SDK. |
| `src/react/sdk/<name>.ts` | One adapter per component, the only files that import `@ui-sdk/*` (one shared file would make every component load every UI SDK module). |
| `src/dom/skins/` | Framework-free visuals (lens thumbs, springs, press, colour tokens, input wells, dialog, toast and popup surfaces) shared by custom elements and React components. |
| `src/webgl/` | Renderer, DOM painter and capture decisions (`schedule.ts`, pure) for engines without native refraction; loaded on demand. |
| `demo/index.html` | The site's home page. Plain chrome with a light/dark switch; glass only on the stages. |
| `templates/NN-slug.html` | Copy-ready pages, one file each, first line `<!-- @meta {…} -->`. Rules are enforced by `scripts/templates.mjs`. |
| `site/gallery.html` | The template gallery shell; `scripts/build-site.mjs` fills it and writes `_site/` (home, gallery, `api/v1/`, `llms.txt`), which `.github/workflows/pages.yml` pushes to `gh-pages`. |
| `scripts/components.mjs` | The one list of React components (summary, props, use for / not for, UI SDK module, size budget): build entries, package exports (`node scripts/exports.mjs`), size budgets, the SSR and dist tests, the component docs pages, the shadcn registry (`_site/r/`) and `llms.txt` all read it. A new component gets an entry here and a demo in `site/components/<name>.jsx`. `docs/roadmap.md` lists the components still to come. |
| `site/components/<name>.jsx` | The live example on each component page, shown as its code; `scripts/site-components.mjs` bundles them with esbuild. |
| `skills/tobiglass/SKILL.md` | The skill for agents that use the library in another project. |
| `test/` | Vitest, node environment (no DOM on purpose: this is also the server-rendering test). |
| `e2e/` | `node:test` + Playwright against the built `dist/`. `e2e/components/<name>.test.mjs` tests one React component against `<name>.fixture.jsx`, rendered on the server and hydrated (`e2e/lib/mount.mjs`), in Chromium, WebKit and Firefox (`ENGINE`). |
| `test/components/` | One server-render test per new React component, written before the component. |

## Rules

- `npm run check` must pass before a push: typecheck, unit tests, build, browser tests, site build, size budgets (gzip: 22 kB global bundle, 14 kB WebGL chunk, 8 kB controls chunk, 3 kB per React component, counting only its own code: not the core, React or UI SDK; DatePicker gets 3.5 kB for its field, button and calendar; Alert and Banner 3.25 kB for their tone icons and 44pt dismiss button; Menubar and NavigationMenu 3.5 kB for their glass menus or panels, submenus and 44pt rows; AlertDialog, Sheet and ContextMenu 3.25 kB, ActionSheet and BottomSheet 3.5 kB, Lightbox and CoachMark 3.75 kB, ShareSheet 4.25 kB and CommandPalette 4.5 kB for their glass panels, 44pt answers and rows, detents and handles, zoom and pan, spotlight and steps, target grid with copy, and search with groups and shortcuts; Dock 3.5 kB for growth near the mouse, hover names, open dots, badges and 44pt items; Window 4.25 kB for its window buttons, drag and arrow-key moves kept inside the parent, and labels in other languages; Calendar 3.25 kB, TimePicker and DateRangePicker 4.5 kB for their 44pt day cells, range band, time list and preset ranges; CheckboxGroup 3.25 kB, FileDrop and SwitchField 3.5 kB and MultiSelect 3.75 kB for their select-all row, drop states and file list, spring thumb with label row, and removable chips in a glass list).
- The core (`tobiglass`, `/auto`, `/elements`, `/webgl`, the global bundles) has no runtime dependencies. `tobiglass/react/<name>` components take `@ui-sdk/react` and `@ui-sdk/core` as optional peer dependencies in a tested range, imported only through `src/react/sdk/`. Nothing else.
- Chromium bends through the compositor (`backdrop-filter: url(#…)`); never switch Chromium to WebGL unless forced. Other engines may use `src/webgl/`: one shared WebGL2 context, loaded on demand, never in the core bundle. The page is captured only on the triggers in `src/webgl/schedule.ts`, never every frame except for a declared video or canvas source.
- Every module must import without a DOM (`test/ssr.test.ts`).
- Anything that moves respects `prefers-reduced-motion`; glass respects `prefers-reduced-transparency` and `forced-colors`.
- Controls keep native semantics: role, keyboard, form value, label, RTL. React controls get behaviour from UI SDK, custom elements keep their own; both run the same browser tests. Visuals live in `src/dom/skins/` and are shared.
- Built React entry files start with "use client" (`scripts/after-build.mjs` adds it; esbuild drops it from sources). Components follow UI SDK prop names (`checked`, `onCheckedChange`, `render`) and add only `glass`, `press`, `motion`.
- Pin `@ui-sdk/*` exactly in devDependencies; a UI SDK upgrade is its own commit with the scheduled compatibility run green.
- Pixel tests capture the whole page and crop: a clipped capture at a device pixel ratio above 1 drops the filter in headless Chromium.
- Native refraction is Chromium-only. On Safari and Firefox refraction comes from WebGL and, for arbitrary DOM, bends an approximate picture of the page. Docs say which path runs where and list what the picture leaves out. Frost stays the fallback when WebGL2 is missing, the context is lost, or reduced transparency is on.
- Code comments are Korean; README, changelog and commit messages are English.
- A user-visible change gets a line in `CHANGELOG.md`. Docs exist in English (`README.md`) and Korean (`README.ko.md`): change both or neither.
- Themes use `light-dark()` with `:root[data-theme=…]{color-scheme:…}`, never `prefers-color-scheme` for colours, so the switch can override the system.
- In build scripts pass a function as the replacement to `String.replace`: template code contains `$`.
- Tag pushes are refused from cloud sessions; releases are cut by the owner on GitHub (`release.yml` then publishes to npm if `NPM_TOKEN` is set).
