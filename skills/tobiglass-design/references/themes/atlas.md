---
name: Atlas
slug: atlas
genre: editorial
scheme: light
keywords: map, maps, travel, hiking, walk, trail, route, outdoors, guide, guidebook, journey planner, itinerary, geography, survey, field, expedition, atlas, places, explore, terrain, mountain, cycling, local
material: a folded survey map: brown contour lines, a blue grid with numbered squares, one dashed terracotta route
headline: Every path, drawn to scale
line: Routes measured on foot, with the climbs, the water and the way back.
examples: 81, 71, 125
---

# Atlas

An ordnance survey sheet on cream paper: brown contour lines that bunch up where the ground climbs, a thin blue survey grid with its numbers in the margin, spot heights in small italics, and a single dashed terracotta route from a start ring to a summit. The contours are the material: fine, unevenly spaced lines that glass anywhere can bend. The dark version is the sheet read at night on a graphite chart table, tan contours and a dim blue grid, not the light map inverted. It is not a pin-drop map, a globe icon, a satellite photo or a treasure map with a compass and parchment edges.

## Tokens

```css
:root {
  --bg: light-dark(oklch(95% 0.028 85), oklch(21% 0.01 70));
  --surface: light-dark(oklch(98% 0.016 85 / .85), oklch(25% 0.012 70 / .82));
  --ink: light-dark(oklch(27% 0.035 55), oklch(94% 0.025 85));
  --soft: light-dark(oklch(45% 0.04 55), oklch(79% 0.04 75));
  --line: light-dark(oklch(84% 0.035 80), oklch(36% 0.015 70));
  --accent: light-dark(oklch(54% 0.14 40), oklch(73% 0.13 47));
  --accent-ink: light-dark(oklch(99% 0.006 70), oklch(20% 0.03 40));
  --scene-1: light-dark(oklch(95% 0.03 85), oklch(20% 0.01 70));
  --scene-2: light-dark(oklch(68% 0.08 60), oklch(62% 0.07 68));
  --scene-3: light-dark(oklch(66% 0.06 225), oklch(50% 0.05 230));
  --scene-4: light-dark(oklch(56% 0.15 38), oklch(73% 0.14 48));
  --font-display: "Source Serif 4", "Iowan Old Style", "Palatino Linotype", Georgia, serif;
  --font-body: "Public Sans", ui-sans-serif, system-ui, "Segoe UI", sans-serif;
  --radius: 16px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 252 240 / .26), rgb(255 235 210 / .06));
  --glass-bevel: 18; --glass-depth: 28; --glass-ior: 1.5; --glass-blur: 0.6;
  --glass-shadow: 0 1px 1px rgb(60 40 10 / .1), 0 20px 44px -22px rgb(60 40 10 / .45);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="g" width="200" height="200" patternUnits="userSpaceOnUse" style="fill:none;stroke:var(--scene-3)"><path d="M0 .5H200M.5 0V200M92 100h16M100 92v16"/></pattern></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><rect width="1600" height="1000" style="fill:url(#g)"/><g style="fill:none;stroke:var(--scene-2)" stroke-width="1.3"><path d="M1616 372q-35 -52 -65 -81q-31 -29 -119 -82q-88 -54 -168 -85q-80 -32 -216 -66q-136 -34 -248 -46q-112 -12 -216 5q-104 16 -160 -3q-56 -19 -96 -23q-40 -4 -88 5q-48 8 -81 30q-33 22 -38 38q-5 16 2 32q6 16 38 31q31 14 79 11q48 -4 128 -25q80 -21 96 -18q16 3 80 61q64 58 126 103q61 45 81 69q20 24 45 104q25 80 51 112q25 32 77 66q52 34 148 67q96 32 120 46q24 14 32 38q7 23 -5 103q-13 80 4 160"/><path d="M518 1024q28 -48 31 -80q2 -32 -10 -64q-12 -32 -37 -56q-26 -24 -64 -35q-38 -12 -150 -14q-112 -3 -304 -25"/><path d="M1616 640q-16 -48 -19 -120q-3 -72 -13 -104q-10 -32 -39 -72q-29 -40 -83 -79q-54 -40 -134 -70q-80 -30 -184 -37q-104 -7 -160 -45q-56 -39 -112 -57q-56 -19 -128 -19q-72 -1 -96 7q-24 7 -42 22q-18 14 -19 38q-1 24 18 50q19 26 51 50q32 24 93 54q60 30 77 46q17 16 29 88q11 72 22 96q11 24 32 48q21 24 68 53q47 28 159 60q112 32 136 48q24 16 28 36q4 19 -13 75q-17 56 -21 88q-4 32 0 56q4 24 32 72"/><path d="M423 1024q34 -48 38 -72q4 -24 -7 -48q-11 -24 -32 -40q-22 -16 -86 -31q-64 -16 -352 -41"/><path d="M1616 711q-64 -55 -72 -71q-8 -16 2 -88q9 -72 2 -112q-7 -40 -26 -72q-19 -32 -58 -66q-40 -35 -96 -60q-56 -26 -112 -33q-56 -7 -134 12q-79 19 -104 33q-26 13 -42 29q-16 15 -33 50q-17 35 -20 67q-4 32 7 64q10 32 28 54q18 21 66 50q48 28 176 58q128 30 153 46q24 16 24 32q0 16 -29 80q-29 64 -34 96q-6 32 2 64q8 32 60 80"/><path d="M347 1024q28 -48 30 -64q1 -16 -6 -32q-7 -16 -26 -32q-20 -16 -102 -38q-83 -22 -259 -27"/><path d="M1616 805q-64 -39 -88 -40q-24 -2 -40 3q-16 5 -48 35q-32 29 -41 61q-10 32 0 59q9 27 41 45q32 18 72 17q40 -1 104 -33"/><path d="M203 1024q27 -48 21 -64q-6 -16 -31 -32q-25 -16 -69 -23q-44 -7 -75 0q-32 7 -46 23q-15 16 -11 40q4 24 34 56"/></g><g style="fill:none;stroke:var(--scene-2)" stroke-width="2.6"><path d="M83 -16q-50 48 -56 80q-6 32 8 74q13 41 37 66q24 24 48 28q24 4 120 -30q96 -35 152 -40q56 -6 88 8q32 14 105 74q72 60 96 92q24 32 45 104q21 72 47 112q25 40 66 71q41 31 144 80q103 49 123 65q20 16 28 40q7 24 13 216"/><path d="M1224 -16q52 64 81 88q28 24 311 211"/><path d="M616 1024q15 -80 8 -128q-8 -48 -28 -87q-20 -39 -52 -64q-32 -26 -80 -35q-48 -10 -128 4q-80 13 -128 16q-48 2 -96 -3q-48 -6 -128 -29"/><path d="M1616 758q-80 -40 -104 -41q-24 -1 -40 5q-16 6 -52 42q-36 36 -53 84q-18 48 -10 80q8 32 41 56q33 24 78 29q44 4 140 -24"/><path d="M279 1024q24 -64 17 -80q-7 -16 -28 -32q-22 -16 -89 -33q-67 -17 -107 -17q-40 0 -88 11"/></g><path d="M-20 720C160 690 300 800 470 790S690 690 800 730 1010 860 1100 720 1150 480 1240 446" style="fill:none;stroke:var(--scene-4)" stroke-width="4" stroke-dasharray="14 10" stroke-linecap="round"/><g style="fill:var(--scene-1);stroke:var(--scene-4)" stroke-width="4"><circle cx="470" cy="790" r="9"/><circle cx="1240" cy="446" r="11"/></g><path d="M1240 404l12 20h-24z" style="fill:var(--scene-3)"/><g style="fill:var(--scene-3);font:italic 15px serif"><text x="206" y="118">41</text><text x="406" y="118">42</text><text x="606" y="118">43</text><text x="806" y="118">44</text><text x="1006" y="118">45</text><text x="1206" y="118">46</text><text x="1406" y="118">47</text><text x="10" y="296">18</text><text x="10" y="496">17</text><text x="10" y="696">16</text><text x="10" y="896">15</text><text x="1262" y="420">1 204</text><text x="1510" y="826">986</text><text x="760" y="110">412</text></g></svg>
```

Contours cover the whole frame, with index lines heavier as on a real sheet; the grid and its numbers frame it. The route crosses the lower half and climbs to the summit on the right, so a hero card there sits over the densest lines, while the centre-left keeps only open contours behind the headline. Use the route once per page: it is the accent of the scene, and a second dashed line turns it into a chart.

## Glass

A map lens: bevel 18, depth 28, index 1.5, a touch of blur. The nav, the controls and one panel (a route card, a filter) are glass; lists of places, distances and long text sit on `--surface`. Panels round to 16px, buttons are pills. No dispersion: colour fringes blur the contour lines into mush.

## Type

Source Serif 4 at 600 for heads, normal tracking; Public Sans 400 and 500 for body and labels. Distances, heights and grid references in Public Sans with tabular figures ("12.4 km", "↑ 640 m"). Place names may be italic serif; nothing else is.

## Controls

The primary is a solid terracotta pill. Segmented controls choose units or difficulty; sliders choose distance, with the value in tabular figures beside them. Chips are outlined in `--line` on `--surface`. Switches keep glass thumbs.

## Motion

The route may draw itself once on load (`stroke-dashoffset`, 1.2s ease-out) and stops being animated after that. Panels rise 10px and fade. Under reduced motion the route is simply there and nothing moves.

## Voice

Like a good guidebook: distances, times, climbs and what you will see, in plain sentences. Second person is fine ("you cross the stream twice"). No "adventure awaits", "explore the unknown", "unlock" or "epic".

## Do-nots

- No pin-drop markers, globes or compass-rose clip art.
- One route per screen; no rainbow of coloured lines.
- No parchment, torn edges or old-map sepia filters.
- Do not blur or fade the contours behind glass: they are what it bends.
- No glass inside glass; a route card holds solid rows.
