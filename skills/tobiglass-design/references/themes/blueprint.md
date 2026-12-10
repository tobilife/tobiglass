---
name: Blueprint
slug: blueprint
genre: modern-minimal
scheme: light
keywords: architecture, architect, building, plan, floor plan, drawing, engineering, construction, structure, spec, specification, technical, documentation, docs, api, roadmap, planning, measure, precise, studio, developer, infrastructure
material: drafting paper under a fine blue grid, hatched wall sections, dimension lines with slashed ticks, glass like a drafting triangle
headline: Drawn to scale before it is built
line: Plans, specs and decisions in one sheet, measured once and kept current.
examples: 97, 140, 115
---

# Blueprint

An architect's sheet: a fine blue grid on paper white, a floor plan whose cut walls are hatched at forty-five degrees, door swings, stair treads and dimension chains with slashed ticks. In the dark it turns into a cyanotype: deep Prussian blue with white lines, the way the print came off the copier. The glass is a clear drafting triangle laid on the drawing: thin, square-ish, honest about its edges. It is precise, not decorative; it is not a "tech" circuit board, a hologram or a glowing wireframe.

## Tokens

```css
:root {
  --bg: light-dark(oklch(97.5% 0.006 90), oklch(33% 0.1 257));
  --surface: light-dark(oklch(99.2% 0.004 90 / .86), oklch(29% 0.095 258 / .84));
  --ink: light-dark(oklch(23% 0.05 258), oklch(98% 0.01 240));
  --soft: light-dark(oklch(44% 0.06 256), oklch(87% 0.04 238));
  --line: light-dark(oklch(84% 0.04 250), oklch(52% 0.09 252));
  --accent: light-dark(oklch(47% 0.17 258), oklch(88% 0.07 222));
  --accent-ink: light-dark(oklch(99% 0.005 250), oklch(26% 0.09 258));
  --scene-1: light-dark(oklch(97.5% 0.006 90), oklch(33% 0.1 257));
  --scene-2: light-dark(oklch(89% 0.035 245), oklch(43% 0.1 254));
  --scene-3: light-dark(oklch(52% 0.14 258), oklch(93% 0.035 235));
  --font-display: "IBM Plex Sans Condensed", "Arial Narrow", ui-sans-serif, system-ui, sans-serif;
  --font-body: "IBM Plex Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace;
  --radius: 8px; --radius-small: 4px;
  --glass-tint: light-dark(rgb(250 252 255 / .2), rgb(20 40 110 / .22));
  --glass-bevel: 10; --glass-depth: 22; --glass-ior: 1.5; --glass-blur: 0; --glass-specular: .5;
  --glass-shadow: 0 1px 0 rgb(20 40 90 / .18), 0 14px 30px -16px rgb(20 40 90 / .38);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="bp-a" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" style="stroke:var(--scene-2)"/></pattern><pattern id="bp-b" width="200" height="200" patternUnits="userSpaceOnUse"><path d="M200 0H0V200" fill="none" style="stroke:var(--scene-2)" stroke-width="2.5"/></pattern><pattern id="bp-h" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" style="stroke:var(--scene-3)" stroke-width="1.4"/></pattern></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><rect width="1600" height="1000" style="fill:url(#bp-a)"/><rect width="1600" height="1000" style="fill:url(#bp-b)"/><g style="fill:url(#bp-h);stroke:var(--scene-3)" stroke-width="2"><path fill-rule="evenodd" d="M900 160H1540V860H900ZM922 182H1518V838H922Z"/><path d="M1200 182h18v260h-18zM1200 542h18v296h-18zM922 500h180v18H922zM1300 600h218v18h-218zM60 900h640v22H60z"/></g><g style="fill:var(--scene-1);stroke:var(--scene-3)" stroke-width="2"><path d="M1000 160h120v22h-120zM1320 160h130v22h-130zM900 280h22v130h-22zM1518 300h22v180h-22zM1060 838h150v22h-150z"/></g><g fill="none" style="stroke:var(--scene-3)" stroke-width="1.6"><path d="M1000 171h120M1320 171h130M911 280v130M1529 300v180M1060 849h150"/><path d="M1218 442h100a100 100 0 0 1-100 100M1102 518v98a98 98 0 0 0 98-98M1300 618v82a82 82 0 0 1-82-82"/><path d="M960 600h200v200H960zM980 600v200m20-200v200m20-200v200m20-200v200m20-200v200m20-200v200m20-200v200m20-200v200m20-200v200M1060 790V620m-8 14 8-14 8 14"/><path d="M900 112h640M900 70h640M900 96v56M1209 96v56M1540 60v92M900 60v10M884 128l32-32M1193 128l32-32M1524 128l32-32M884 86l32-32M1524 86l32-32M1572 160v700M1556 160h28M1556 509h28M1556 860h28M1556 176l32-32M1556 525l32-32M1556 876l32-32"/><circle cx="330" cy="790" r="86"/><path d="M226 790h208M330 686v208M330 790l61-61"/><circle cx="130" cy="790" r="34"/><path d="M96 790h68"/></g><path d="M130 756a34 34 0 0 1 0 68z" style="fill:var(--scene-3)"/><g fill="none" style="stroke:var(--scene-3)" stroke-width="1.2" stroke-dasharray="40 8 4 8"><path d="M0 640H880M1209 0v1000M560 0v1000"/></g><g style="fill:var(--scene-3);font:15px var(--font-mono,monospace)"><text x="1030" y="104">3090</text><text x="1350" y="104">3310</text><text x="1196" y="62">6400</text><text x="396" y="738">R 860</text><text x="60" y="958">SECTION A-A  1:50</text><text x="930" y="890">PLAN  LEVEL 01</text></g></svg>
```

The plan and its dimension chains sit right of centre, where a glass card lands; the left is grid and a section detail low down, so a headline reads on clean paper. The grid is the point: forty-pixel lines everywhere mean any glass edge shows the bend as a kink in a straight line. Do not tint or blur the scene; in dark the same lines print white on blue.

## Glass

Thin and exact: bevel 10, depth 22, index 1.5, no frost, no dispersion. Glass carries the nav bar, one panel per screen and secondary buttons. Corners are 8px, never pills: drafting tools have straight edges. Long text, tables and specs sit on `--surface` with a 1px `--line` border, never on clear glass over the grid.

## Type

IBM Plex Sans Condensed 600 for heads, tight (-0.01em), set like a title block; IBM Plex Sans 400 and 500 for text. Figures, sizes, dates and labels in IBM Plex Mono at 13-14px, as dimension text would be. Sentence case everywhere.

## Controls

The primary is a solid blue-ink button (pale cyan with navy text in dark). Secondary buttons are glass. Inputs are `--surface` with a 1px `--line` rule and a mono label above. Switches and sliders keep the library's glass thumbs; the slider rail gets small tick marks if it measures something.

## Motion

Lines may draw in once on load (stroke-dashoffset, 600ms) and stay; under reduced motion they are simply there. Reveals slide 8px, no scale. Presses use the gel press, short.

## Voice

Specific and measured: numbers with units, nouns before adjectives, one claim per sentence. Say what it does and how big it is. No "blueprint for success", no "unlock", no "seamless".

## Do-nots

- No glowing wireframes, circuit traces or neon blue on black.
- No pill buttons and no rounded blobs; corners stay at 8px or less.
- Never more than one blue-ink button per screen.
- No glass inside glass; a glass panel holds solid rows.
- Do not fade the grid; the bend needs the straight lines.
