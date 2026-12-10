---
name: tobiglass-design
description: "Design and build a new page or screen in the tobiglass liquid-glass style so it looks designed, not generated: deals a theme (a material with a backdrop the glass bends), draws the page's shape, builds the hero first and lints the result in a real browser. Use when the user asks to design or build a new page, landing page, app screen or component with liquid glass, glassmorphism or tobiglass, or names tobiglass-design. Not for small edits to an existing design."
argument-hint: "<what to build> | audit <path>"
---

# tobiglass-design

Pages made with this skill share one look and never the same page: real refraction from [tobiglass](https://github.com/tobilife/tobiglass), a dealt theme so two builds do not converge, and a floor that refuses the defaults every model falls into. Above the floor the page is yours.

`<skill>` below is this skill's folder. Scripts need Node 18+; `--render` and `preview` also need Playwright with Chromium.

## The floor

Binds every page, never waived. `scripts/lint.mjs` checks what it can; the rest is on you.

1. **Stamp.** The CSS starts with `/* tobiglass-design · theme <slug> · shape <shape> · signature <one line> */`, then any `waive <id>: <reason>` lines.
2. **Tokens.** Every colour and font is a token in `:root`, colours as `light-dark(<light>, <dark>)`. No literal colour or `font-family` after the token block (shadows may use `rgb(0 0 0 / a)`).
3. **Both themes.** `:root[data-theme=light]{color-scheme:light}` and the dark twin, so a switch can override the system. Never `prefers-color-scheme` for colours. Design both; do not invert.
4. **Glass bends something.** Glass sits over a `.scene`: inline SVG with fine, sharp detail across the frame. Glass over a flat colour is a tinted box; do not ship it.
5. **Glass is not paper.** Long text (more than two lines) sits on `--surface`, not on clear glass over a busy scene. Glass never inside glass (it bends only its parent).
6. **Real library, real controls.** Use `data-glass`, `data-glass-press`, `<tobi-switch>`, `<tobi-slider>`, `<tobi-segmented>`, `<tobi-checkbox>`, `<tobi-dialog>`, `TobiGlass.toast()`, `<tobi-icon>`. Never fake glass with `backdrop-filter: blur()` alone, a canvas or WebGL.
7. **Everything responds.** Every button and link does something visible: navigates to a real section, toggles, filters, opens, or shows a toast saying what would happen. Forms never post anywhere; they show the result.
8. **Motion.** `transform` and `opacity` only; never `transition: all`. Every animation has a `prefers-reduced-motion: reduce` fallback, and content is visible with scripting off.
9. **No sideways scroll** at 320 to 1920. `overflow-x: clip` on `html` and `body`; never `100vw`. Grid tracks are `minmax(0, 1fr)`; headings carry `min-width: 0; overflow-wrap: break-word`.
10. **Focus.** Every interactive element shows `:focus-visible` at once.
11. **First screen.** At 1280×800 the headline, one sentence and the primary action are visible without scrolling. Headline seven words or fewer; the sentence fourteen or fewer.
12. **Facts are given, never made.** No invented metric, testimonial, logo, award or customer count. A missing fact is left out or shown as a labelled slot the user fills.
13. **Not the defaults.** No purple-to-blue gradient, no emoji as icons, no hand-drawn browser window, no "Unlock, Elevate, Seamless, Supercharge, Empower, Cutting-edge".
14. **Lint before handing back:** `node <skill>/scripts/lint.mjs <page> --render`. Fix every `FAIL`; fix or waive every `REFLEX`.

## Flow

### 1. Read, then ask once

Read the project first: existing tokens, Tailwind config, fonts, framework, any `DESIGN.md` (a locked system wins over everything here). If the project already loads tobiglass, use that; otherwise add the script tag or `npm i tobiglass`.

Then ask once, in one message, unless the prompt already answers: **material** (what the page can show: screenshots, photos, real numbers, a named quote), **audience**, **the one action**, **tone** (pick an extreme: calm, technical, editorial, playful, luxurious, austere). "Go ahead" means infer, and say what you inferred in one line.

### 2. Deal a theme

```
node <skill>/scripts/theme.mjs deal --prompt "<the prompt>" [--genre atmospheric|modern-minimal|editorial|playful] --log .tobiglass/log.json
```

It deals three themes that fit the prompt and differ from the last builds in the log. Open the three pictures (`references/themes/<slug>.webp`, light left, dark right), pick the one whose material can carry this page, say which and why in one line, and read only `references/themes/<slug>.md`. The user naming a theme skips the deal. "Custom" means design the material yourself to the same token contract (`theme.mjs validate` it).

A theme is a material, not a plan: it sets palette, type, the scene, glass settings, controls, motion and voice. It never decides what the page contains.

### 3. Draw the shape

```
node <skill>/scripts/theme.mjs draw --material photo|product|words --job "<the one action>" --theme <slug> --log .tobiglass/log.json
```

It deals the page shape, the hero posture, nav, footer, where glass goes and two sections to leave out. Take it unless the material refuses a pick; name any swap. Then decide the **signature**: the one thing a visitor remembers (the product doing its job, a control to try, the real number set huge), shown on the first screen in the theme's material. Look at the example templates the theme lists (gallery: https://tobilife.github.io/tobiglass/templates/) for how a whole page in that material reads.

### 4. Picks

Say the plan once, short, so the user can redirect:

```
Theme · Lagoon (dealt 2/3): deep teal caustics, one coral signal
Shape · workbench, hero = the tool; nav = glass pill; footer = one line
Glass · nav, the tool panel and controls; text on surface
Signature · the breathing timer running live in the hero
Sections · hero (timer) · sessions list · how a session sounds · pricing · footer
Leaving out · logo wall, stats band
```

### 5. Build: hero first

```
node <skill>/scripts/theme.mjs scaffold <slug> --dir <beside the page>
```

writes `tokens.css` (the theme) and `base.css` (what the floor already decided). Paste the theme's scene SVG into a `.scene` layer. Build the nav and hero only, then `lint.mjs <page> --render --stage hero`, look at a screenshot in both themes, and fix before going on. Then the rest of the page:

- One idea per screen, set big. Five to eight sections including hero and footer.
- One primary button style, one container width, one radius per nesting level.
- Glass where the theme says, usually the nav, one panel per screen and the controls. Fewer, larger glass surfaces read better and cost less: the library caps the glass area it filters at once (1.5 screens by default) and an open dialog always comes first.
- Icons are `<tobi-icon name="…">` (every Lucide name) or `iconSvg()` from `tobiglass/icons`; `variant="duo"` for the theme's glow, `tile` for a glass tile.
- Tailwind projects: `@import "tobiglass/tailwind.css"`, `class="tobi-glass glass-depth-32 glass-tint-white/10 rounded-3xl"`; theme tokens go in `@theme`.

### 6. Sweep

1. `lint.mjs <page> --render` until it reports `0 FAIL`; each remaining `REFLEX` is fixed or waived in the stamp with a real reason.
2. Read [`references/gates.md`](references/gates.md) and answer every Reflex and Finish item against the page.
3. Screenshot desktop and phone in both themes and look at them. Ask a fresh-context reviewer (a subagent, if your harness has them) to say what looks generated; fix what is true.
4. Log the build: `theme.mjs log --entry '{"theme":"…","shape":"…","hero":"…","nav":"…","footer":"…","signature":"…"}' --log .tobiglass/log.json`.

Hand back: the files, the Picks, what was inferred, what is missing (facts to supply), and the lint result.

## Audit

`audit <path>`: run `lint.mjs <path> --render`, read `references/gates.md`, report findings ranked by what a visitor would notice first. Change nothing unless asked.

## Files

- `references/themes/` — the themes: `<slug>.md` (≤ 8 KB each) and `<slug>.webp`; `index.json` lists them. Browse them at https://tobilife.github.io/tobiglass/themes/.
- `examples/tidal/` — a page built with this skill (theme lagoon); it passes the lint.
- `references/gates.md` — Reflex and Finish checks.
- `references/glass.md` — how to use glass well: what to glass, scenes, cost.
- `scripts/theme.mjs` — `deal`, `draw`, `scaffold`, `log`, `validate`, `preview`, `list`.
- `scripts/lint.mjs` — the floor, from source and in a browser.

Install: `npx skills add tobilife/tobiglass --skill tobiglass-design` (or copy this folder into your agent's skills directory).
