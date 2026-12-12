# Component roadmap

tobiglass ships 28 React components today. This roadmap adds 113 more, in batches of about ten per pull request, so the library covers what a product team building on Apple-style glass needs: layout, navigation, forms, data, feedback, overlays and media.

Behaviour comes from [UI SDK](https://github.com/vercel-labs/ui) where it has a module for it (pinned at `0.1.0-beta.25`); the rest is plain React with native elements. Apple's Human Interface Guidelines, WAI-ARIA Authoring Practices, React Aria, Radix and shadcn are references for behaviour and API shape only. No code or assets are copied from them.

## The bar every component meets

A component is done only when all of these hold. A batch does not merge until each of its components meets them.

- **Semantics.** The WAI-ARIA pattern for its role, real native elements where they exist (`<button>`, `<a>`, `<table>`, `<input>`), a visible `:focus-visible` ring, and a name for every control.
- **Keyboard.** Every pointer action has a key. Arrow keys, Home, End, Escape and type-ahead where the pattern calls for them.
- **Direction.** Works right to left: logical properties, mirrored arrows and chevrons, arrow keys that follow reading order.
- **Preferences.** `prefers-reduced-motion` stops movement, `prefers-reduced-transparency` and `forced-colors` drop the glass for solid, high-contrast surfaces. Light and dark through `light-dark()` tokens.
- **Server rendering.** Renders with `renderToString` and imports without a DOM; hydrates without a mismatch.
- **Tests, written first.** A Vitest server-render test for the markup and attributes, and a Playwright test against the hydrated page for keyboard, ARIA, focus, form value and RTL. No skipped tests. Browser tests run in CI.
- **Docs.** A page with a live example, install tabs (npm, pnpm, yarn, bun, shadcn), use-for and not-for, and a props table; an entry in the shadcn registry and `llms.txt`.
- **Size.** Its own code stays under its gzip budget (3 kB by default). Where accessibility or quality needs more, the budget rises with a note in `scripts/components.mjs`, never the other way round.

## Batches

Status: ✅ merged, 🔨 in progress, blank: planned. `UI SDK` names the module that brings the behaviour; `—` means plain React.

### Batch 1: feedback, identity and structure

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Alert | Feedback | — | ✅ |
| Banner | Feedback | — | ✅ |
| Skeleton | Feedback | — | ✅ |
| Spinner | Feedback | — | ✅ |
| Avatar | Display | avatar | ✅ |
| Avatar group | Display | — | ✅ |
| Breadcrumb | Navigation | — | ✅ |
| Separator | Layout | separator | ✅ |
| Empty state | Feedback | — | ✅ |
| Stat | Display | — | ✅ |
| Icon button | Actions | button | ✅ |
| Button group | Actions | — | ✅ |

### Batch 2: text and number inputs

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Number field | Inputs | number-input | ✅ |
| OTP input | Inputs | otp-input | ✅ |
| Password input | Inputs | password-input | ✅ |
| Search field | Inputs | input | ✅ |
| Input group | Inputs | — | ✅ |
| Label | Inputs | label | ✅ |
| Rating | Inputs | rating | ✅ |
| Meter | Display | meter | ✅ |
| Gauge | Display | meter | ✅ |
| Progress ring | Feedback | progress | ✅ |

### Batch 3: structure and navigation with behaviour

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Pagination | Navigation | pagination | ✅ |
| Menubar | Navigation | menubar | ✅ |
| Navigation menu | Navigation | navigation-menu | ✅ |
| Toolbar | Actions | toolbar | ✅ |
| Scroll area | Layout | scroll-area | ✅ |
| Split view | Layout | resizable | ✅ |
| Disclosure | Display | collapsible | ✅ |
| Tree | Display | tree | ✅ |
| Timeline | Display | timeline | ✅ |
| Listbox | Inputs | listbox | ✅ |

### Batch 4: overlays

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Alert dialog | Overlays | alert-dialog | ✅ |
| Action sheet | Overlays | dialog | ✅ |
| Sheet | Overlays | drawer | ✅ |
| Bottom sheet | Overlays | drawer | ✅ |
| Hover card | Overlays | hover-card | ✅ |
| Context menu | Overlays | menu | ✅ |
| Command palette | Overlays | command | ✅ |
| Lightbox | Overlays | dialog | ✅ |
| Share sheet | Overlays | dialog | ✅ |
| Coach mark | Overlays | popover | ✅ |

### Batch 5: dates, times and colour

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Calendar | Inputs | calendar | ✅ |
| Date input | Inputs | date-input | ✅ |
| Date range picker | Inputs | calendar, popover | ✅ |
| Time input | Inputs | time-input | ✅ |
| Time picker | Inputs | listbox, popover | ✅ |
| Color picker | Inputs | color-picker | ✅ |
| Color swatches | Selection | radio | ✅ |
| Picker wheel | Inputs | listbox | ✅ |
| Stepper control | Inputs | number-input | ✅ |
| Range slider | Inputs | slider | ✅ |

### Batch 6: choosing and uploading

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Autocomplete | Inputs | autocomplete | 🔨 |
| Multi-select | Inputs | combobox | 🔨 |
| File drop | Inputs | file-input | 🔨 |
| Image cropper | Media | image-cropper | 🔨 |
| Checkbox group | Selection | checkbox | 🔨 |
| Radio cards | Selection | radio | 🔨 |
| Checkbox cards | Selection | checkbox | 🔨 |
| Chip group | Selection | toggle | 🔨 |
| Switch field | Selection | switch | 🔨 |
| Form | Inputs | field | 🔨 |

### Batch 7: actions and links

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Split button | Actions | menu | |
| Menu button | Actions | menu | |
| Copy button | Actions | button | |
| Close button | Actions | button | |
| Floating action button | Actions | button | |
| Link | Navigation | — | |
| Skip link | Navigation | — | |
| Tab bar | Navigation | — | |
| Page control | Navigation | — | |
| Table of contents | Navigation | — | |

### Batch 8: layout

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Stack | Layout | — | |
| Grid | Layout | — | |
| Container | Layout | — | |
| Aspect ratio | Layout | — | |
| Sidebar | Layout | — | |
| Navigation bar | Layout | — | |
| Inset group | Layout | — | |
| Inspector | Layout | collapsible | |
| Source list | Navigation | tree | |
| Wizard | Navigation | tabs | |

### Batch 9: data

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Table | Display | — | |
| Data grid (sort, filter, select, virtual rows) | Display | — | |
| List | Display | — | |
| Description list | Display | — | |
| Tag | Display | — | |
| Status dot | Display | — | |
| Code block | Display | — | |
| Image | Media | image | |
| Masonry | Layout | waterfall | |
| Calendar view | Display | — | |

### Batch 10: charts and numbers

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Sparkline | Display | — | |
| Bar chart | Display | — | |
| Donut chart | Display | — | |
| Heatmap | Display | — | |
| Activity rings | Display | — | |
| Countdown | Feedback | — | |
| HUD | Feedback | — | |
| Callout | Feedback | — | |
| Loading overlay | Feedback | — | |
| Live announcer | Feedback | — | |

### Batch 11: notifications

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Snackbar | Feedback | toast | |
| Notification center | Overlays | popover | |

### Batch 12: media

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Video player | Media | slider | |
| Audio player | Media | slider | |
| Scrubber | Media | slider | |
| Volume control | Media | slider | |
| Image compare | Media | slider | |
| Image viewer | Media | — | |
| Thumbnail strip | Media | — | |
| Now playing | Media | — | |
| Waveform | Media | — | |

### Desktop group

A desktop-style category with its own templates: windows, a dock, quick-setting tiles and a water level. Ideas came from an unlicensed public demo, so nothing was copied from it; the code and look are tobiglass's own.

| Component | Group | UI SDK | Status |
| --- | --- | --- | --- |
| Window | Desktop | — | ✅ |
| Dock | Desktop | toolbar | ✅ |
| Control tile | Desktop | toggle | ✅ |
| Liquid meter | Desktop | meter | ✅ |

## Count

| Batch | New components |
| --- | --- |
| 1 | 12 |
| 2 | 10 |
| 3 | 10 |
| 4 | 10 |
| 5 | 10 |
| 6 | 10 |
| 7 | 10 |
| 8 | 10 |
| 9 | 10 |
| 10 | 10 |
| 11 | 2 |
| 12 | 9 |
| Desktop | 4 |
| **Total** | **117** |

## How a component is added

One entry in `scripts/components.mjs` drives everything else: the build entry, the `package.json` export, the size check, the server-render check, the docs page, the shadcn registry item and `llms.txt`. A new component is:

1. Tests first: a server-render case in `test/components/<name>.test.ts` and a browser case in `e2e/components/<name>.test.mjs`, which fail.
2. `src/react/<name>.tsx`, and `src/react/sdk/<name>.ts` when it wraps UI SDK.
3. The entry in `scripts/components.mjs` and a demo in `site/components/<name>.jsx`.
4. `node scripts/exports.mjs` to write the `package.json` export.
