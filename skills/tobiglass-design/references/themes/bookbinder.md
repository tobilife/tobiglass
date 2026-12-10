---
name: Bookbinder
slug: bookbinder
genre: editorial
scheme: light
keywords: book, books, publishing, publisher, library, reading, literature, novel, poetry, writing, author, bookshop, journal, notebook, stationery, letterpress, archive, classic, heritage, edition, newsletter, essay
material: linen book cloth with gilt fillets around a combed marbled endpaper in indigo and terracotta, glass like a sheet of glassine
headline: Bound to be read twice
line: Twelve new books a year, sewn, cased in cloth and printed on paper.
examples: 49, 126, 63, 98
---

# Bookbinder

The inside of a cased book, opened flat: oat-coloured linen cloth with a double gilt fillet and a row of tooled dots on the left, and on the right a combed marbled endpaper, hundreds of fine parallel wavy lines in indigo and terracotta. The combed lines are what the glass bends: dense, sharp and regular, they ripple visibly at every rim. Gilt is the accent and is used like real gold leaf, in thin lines and one button. In dark the cloth turns claret and the paper deep brown. It is not a leather-and-wood library photo, a parchment texture or a script font.

## Tokens

```css
:root {
  --bg: light-dark(oklch(94% 0.02 82), oklch(21% 0.025 40));
  --surface: light-dark(oklch(97.5% 0.012 85 / .88), oklch(25% 0.03 30 / .86));
  --ink: light-dark(oklch(24% 0.03 60), oklch(95% 0.02 80));
  --soft: light-dark(oklch(42% 0.035 60), oklch(81% 0.035 70));
  --line: light-dark(oklch(80% 0.03 85), oklch(40% 0.05 22));
  --accent: light-dark(oklch(74% 0.12 82), oklch(80% 0.12 85));
  --accent-ink: light-dark(oklch(24% 0.04 70), oklch(23% 0.05 30));
  --scene-1: light-dark(oklch(87% 0.03 100), oklch(28% 0.06 18));
  --scene-2: light-dark(oklch(46% 0.08 255), oklch(64% 0.06 230));
  --scene-3: light-dark(oklch(60% 0.12 40), oklch(73% 0.1 65));
  --scene-4: light-dark(oklch(70% 0.12 80), oklch(79% 0.12 85));
  --font-display: "EB Garamond", "Iowan Old Style", Garamond, Georgia, serif;
  --font-body: "Source Serif 4", "Iowan Old Style", Georgia, serif;
  --radius: 10px; --radius-small: 6px;
  --glass-tint: light-dark(rgb(255 250 238 / .42), rgb(40 18 14 / .5));
  --glass-bevel: 16; --glass-depth: 26; --glass-ior: 1.5; --glass-blur: 0.6; --glass-specular: .6;
  --glass-shadow: 0 1px 2px rgb(50 30 10 / .16), 0 20px 40px -22px rgb(50 30 10 / .45);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="bb-l" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 2.5h5M2.5 0v5" style="stroke:var(--line)" stroke-width=".9"/></pattern><pattern id="bb-m" width="160" height="48" patternUnits="userSpaceOnUse" patternTransform="rotate(-6)"><g fill="none"><path style="stroke:var(--scene-2)" stroke-width="3" d="M0 4c27-14 53-14 80 0s53 14 80 0M0 28c27-14 53-14 80 0s53 14 80 0"/><path style="stroke:var(--scene-3)" stroke-width="2" d="M0 12c27-10 53-10 80 0s53 10 80 0M0 36c27-10 53-10 80 0s53 10 80 0"/><path style="stroke:var(--scene-2)" stroke-width="1" d="M0 20c27-12 53-12 80 0s53 12 80 0M0 44c27-12 53-12 80 0s53 12 80 0"/></g></pattern></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><rect width="1600" height="1000" style="fill:url(#bb-l)"/><rect x="750" y="50" width="800" height="900" style="fill:var(--bg)"/><rect x="750" y="50" width="800" height="900" style="fill:url(#bb-m)"/><g fill="none" style="stroke:var(--scene-4)"><rect x="50" y="50" width="640" height="900" stroke-width="2.5"/><rect x="62" y="62" width="616" height="876" stroke-width="1"/><rect x="742" y="42" width="816" height="916" stroke-width="2"/><path stroke-width="5" stroke-linecap="round" stroke-dasharray="0 14" d="M84 914H660M84 86H660"/><path stroke-width="1.5" d="M370 896l10-10 10 10-10 10zM370 104l10-10 10 10-10 10z"/></g></svg>
```

The left 45% is cloth: a five-pixel linen weave framed by gilt rules, quiet enough for a headline yet never flat. The right is the endpaper, combed lines edge to edge, where the main glass panel belongs; its rim turns the waves into visible ripples. Keep the gilt to thin rules; a second gilt fill would fight the button.

## Glass

Like glassine over a frontispiece: bevel 16, depth 26, index 1.5, light frost (0.6), no dispersion, a warm tint that softens the marbling under text. Glass carries the nav, one panel per screen (an edition, a book's details) and secondary buttons. Long reading text never sits on glass: it goes on `--surface`, a paper card, in a measure of 60-70 characters. Corners round to 10px, like a book's board.

## Type

EB Garamond 500 for heads, large and close-set (-0.01em), with old-style figures. Source Serif 4 at 18px and 1.65 line height for reading, 15px for interface text. Small capitals are allowed for running heads only if the font supplies them; never fake them with tracked caps.

## Controls

The one primary is a gilt button with dark brown text, like a stamped title. Secondary buttons are glass. Inputs are `--surface` with a 1px `--line` rule. Segmented controls pick formats (cloth, paper, ebook); switches keep the library's glass thumbs.

## Motion

Page-like and slow: reveals fade and rise 10px once, 500ms. No page-curl effects. Presses use the gel press. Under reduced motion everything is static.

## Voice

Literate but plain: what the book is, who wrote it, how it is made, when it ships. Prefer exact nouns (cloth, sewn, 320 pages) over praise. No "timeless", "unlock", "journey", "elevate", no exclamation marks.

## Do-nots

- No parchment, leather or wood textures and no script or blackletter fonts.
- Gilt fills only one control per screen; elsewhere it is a hairline.
- Do not run body text over the marbling, even on glass.
- No glass inside glass; a glass panel holds solid rows.
- No page-curl or 3D book flips.
