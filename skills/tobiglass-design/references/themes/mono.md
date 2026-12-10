---
name: Mono
slug: mono
genre: modern-minimal
scheme: dark
keywords: black and white, monochrome, mono, print, halftone, photography, camera, film, fashion, music, record, label, gallery, art, type, developer, tool, cli, launch, minimal, contrast, bold, stark
material: a halftone screen in steps from fine to coarse, cut by hard straight edges, black ink on white or white on black, glass like a lens over the dots
headline: Black, white and nothing else
line: One tool, one job, shown at full contrast with no decoration.
examples: 103, 80, 33, 118
---

# Mono

A print screen blown up: fields of halftone dots in four sizes, from a fine grey mist to coarse heavy dots, separated by hard straight cuts and one large arc, plus a single solid slab. No colour anywhere: white ink on black, or black on paper white. The dots are the best possible thing for glass to bend: every rim turns the grid into a visible lens. It is stark and graphic; it is not a grey corporate page, a glitch effect or neon on black.

## Tokens

```css
:root {
  --bg: light-dark(oklch(97% 0 0), oklch(13% 0 0));
  --surface: light-dark(oklch(100% 0 0 / .9), oklch(15% 0 0 / .88));
  --ink: light-dark(oklch(14% 0 0), oklch(98% 0 0));
  --soft: light-dark(oklch(40% 0 0), oklch(78% 0 0));
  --line: light-dark(oklch(78% 0 0), oklch(36% 0 0));
  --accent: light-dark(oklch(14% 0 0), oklch(100% 0 0));
  --accent-ink: light-dark(oklch(100% 0 0), oklch(13% 0 0));
  --scene-1: light-dark(oklch(97% 0 0), oklch(13% 0 0));
  --scene-2: light-dark(oklch(42% 0 0), oklch(64% 0 0));
  --scene-3: light-dark(oklch(12% 0 0), oklch(100% 0 0));
  --scene-4: light-dark(oklch(14% 0 0), oklch(26% 0 0));
  --font-display: "Archivo", "Helvetica Neue", Arial, ui-sans-serif, sans-serif;
  --font-body: "Archivo", "Helvetica Neue", Arial, ui-sans-serif, sans-serif;
  --font-mono: "Space Mono", ui-monospace, Menlo, monospace;
  --radius: 0px; --radius-small: 0px;
  --glass-tint: light-dark(rgb(255 255 255 / .58), rgb(10 10 10 / .6));
  --glass-bevel: 12; --glass-depth: 40; --glass-ior: 1.6; --glass-blur: 0.6; --glass-dispersion: 0; --glass-saturate: 1; --glass-specular: .9;
  --glass-shadow: 0 0 0 1px light-dark(rgb(0 0 0 / .5), rgb(255 255 255 / .35));
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="mo-1" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" style="fill:var(--scene-1)"/><circle cx="7" cy="7" r="1.2" style="fill:var(--scene-2)"/></pattern><pattern id="mo-2" href="#mo-1"><rect width="14" height="14" style="fill:var(--scene-1)"/><circle cx="7" cy="7" r="2.6" style="fill:var(--scene-2)"/></pattern><pattern id="mo-3" href="#mo-1"><rect width="14" height="14" style="fill:var(--scene-1)"/><circle cx="7" cy="7" r="4" style="fill:var(--scene-3)"/></pattern><pattern id="mo-4" href="#mo-1"><rect width="14" height="14" style="fill:var(--scene-1)"/><circle cx="7" cy="7" r="5.6" style="fill:var(--scene-3)"/></pattern></defs><rect width="1600" height="1000" style="fill:url(#mo-1)"/><path d="M760 0H1600V1000H1120Z" style="fill:url(#mo-2)"/><path d="M1080 0H1600V1000H1420Z" style="fill:url(#mo-3)"/><path d="M1600 260L1200 520L1600 780Z" style="fill:url(#mo-4)"/><path d="M0 860L780 700L840 1000H0Z" style="fill:url(#mo-2)"/><path d="M0 940L400 870L420 1000H0Z" style="fill:url(#mo-3)"/><path d="M1600 780L1200 520L1300 1000H1600Z" style="fill:var(--scene-4)"/><g fill="none" style="stroke:var(--scene-3)"><path stroke-width="2.5" d="M760 0L1120 1000M1080 0L1420 1000M1600 260L1200 520L1600 780M1200 520L1300 1000M0 860L780 700L840 1000M0 940L400 870"/><circle cx="1240" cy="420" r="380" stroke-width="1.5"/><path stroke-width="1" d="M0 120H700M40 0V700M640 60h120M700 0v120"/></g></svg>
```

Density rises to the right in hard steps, so the headline sits on the finest screen while a card on the right crosses two or three cuts at once and shows the dots swell and slide at its rim. The slab is the only solid area; keep content off it or put a glass button exactly on its edge. Never add a colour to this scene, not even a tint.

## Glass

Thick lens, hard square corners: bevel 12, depth 40, index 1.6, a little frost (0.6) and a heavy tint so words on glass stay readable over coarse dots, dispersion fixed at 0 (colour fringes would break the rule), saturation 1. The shadow is a 1px hairline, not a blur. Glass carries the nav bar, one panel and the secondary buttons. Text longer than a line sits on `--surface`, which is near-opaque: dots under text are noise.

## Type

Archivo 800 for heads, very large, tight (-0.04em), flush left; Archivo 400 and 500 for text. Space Mono for figures, keys, versions and small labels. Sentence case, no tracked capitals; weight and size do the hierarchy, never colour.

## Controls

The one primary is solid: white with black text on dark, black with white text on light. Everything else is glass or a 1px outline. Switches use `--soft` for on (a white thumb vanishes on a pure white rail) and `--line` for off, so they stay grey too. Segmented controls are joined square cells.

## Motion

Hard and short: reveals are opacity only, 200ms, no slide. Presses use the gel press. Nothing loops. Under reduced motion everything is static.

## Voice

Blunt and short: what it is, what it does, what it costs. Statements, no questions, no exclamation marks. No "unlock", "supercharge", "next-level", no metaphors.

## Do-nots

- No colour at all: no grey-blue, no warm grey, no coloured focus rings; focus is a 2px `--accent` outline.
- No neon glow, scanlines or glitch effects.
- No rounded corners anywhere.
- No glass inside glass; a glass panel holds solid rows.
- Do not set body text over the coarse dots without `--surface` under it.
