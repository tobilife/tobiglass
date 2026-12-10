---
name: Pool
slug: pool
genre: playful
scheme: light
keywords: swim, swimming, pool, summer, holiday, lido, sport, fitness, training, lessons, kids, family, water, sun, sunny, hotel, leisure, club, booking, timetable, splash, lanes
material: a lido floor seen through water: white-grouted tiles, a dark lane line with its T, bright ripple caustics, a float-thick glass
headline: Lanes open at seven
line: Book a lane or a lesson, and see how busy the water is now.
examples: 86, 67, 69
---

# Pool

Looking down through the water of an outdoor lido: a grid of small turquoise tiles with white grout, a dark blue lane line ending in its T, and the bright, wobbling net of caustics that sunlight throws on the floor, slightly askew from the grid. Two regular structures crossing at an angle give the glass plenty to bend everywhere. The glass is thick and soft like a pool float, and the accent is the yellow of a sun lounger. At night the pool is lit from below: deep blue tiles, darker lane lines, caustics in pale aqua. It is not a beach, a wave icon, palm trees or a blue gradient.

## Tokens

```css
:root {
  --bg: light-dark(oklch(83% 0.095 205), oklch(33% 0.07 228));
  --surface: light-dark(oklch(96% 0.03 200 / .86), oklch(27% 0.06 230 / .85));
  --ink: light-dark(oklch(24% 0.06 245), oklch(97% 0.015 200));
  --soft: light-dark(oklch(35% 0.06 238), oklch(86% 0.05 200));
  --line: light-dark(oklch(74% 0.08 210), oklch(45% 0.07 228));
  --accent: light-dark(oklch(84% 0.15 76), oklch(86% 0.14 80));
  --accent-ink: light-dark(oklch(24% 0.06 245), oklch(22% 0.05 245));
  --scene-1: light-dark(oklch(83% 0.095 205), oklch(33% 0.07 228));
  --scene-2: light-dark(oklch(93% 0.04 195), oklch(45% 0.07 222));
  --scene-3: light-dark(oklch(38% 0.11 250), oklch(22% 0.06 245));
  --scene-4: light-dark(oklch(99% 0.02 190), oklch(85% 0.11 190));
  --font-display: "Archivo", "Arial Narrow", ui-sans-serif, system-ui, sans-serif;
  --font-body: "Karla", ui-sans-serif, system-ui, "Segoe UI", sans-serif;
  --radius: 26px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 255 255 / .2), rgb(200 245 255 / .08));
  --glass-bevel: 30; --glass-depth: 56; --glass-ior: 1.33; --glass-blur: 0.6; --glass-specular: 0.8;
  --glass-shadow: 0 2px 2px rgb(0 40 70 / .14), 0 26px 50px -22px rgb(0 40 70 / .5);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="t" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M0 .75H50M.75 0V50" style="fill:none;stroke:var(--scene-2)" stroke-width="1.5"/></pattern><pattern id="c" width="360" height="240" patternUnits="userSpaceOnUse" patternTransform="rotate(-9) translate(30 10)" style="fill:none;stroke:var(--scene-4);stroke-linecap:round"><g stroke-width="2.6"><path d="M-10 60c50-34 110 26 190-6s130 30 190 4"/><path d="M-10 172c70 26 120-30 200 4s110-20 180 6"/><path d="M92-10c-34 70 34 120-8 170s20 70 6 90"/><path d="M262-10c28 56-36 104 10 150s-24 80-8 110"/></g><g stroke-width="1.2" opacity=".8"><path d="M-10 70c50-30 110 26 190-4s130 30 190 4"/><path d="M100-10c-34 70 34 120-8 170s20 70 6 90"/></g></pattern></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><rect width="1600" height="1000" style="fill:url(#t)"/><g style="fill:var(--scene-3)"><path d="M850-20h50v800h75v50H775v-50h75z"/><path d="M1450-20h50v800h75v50h-200v-50h75z"/><text x="40" y="900" style="font:700 54px sans-serif">2.0 M</text></g><rect width="1600" height="1000" style="fill:url(#c)"/></svg>
```

Three layers: the tile grid (50px, `--scene-2` grout), two lane lines with their T ends in `--scene-3`, and the caustic net in `--scene-4` on top, tiled and turned nine degrees so it never lines up with the grout. The lane lines sit right of centre and at the far right; the centre-left is only tiles and caustics, which a headline in `--ink` reads over cleanly. The painted depth mark sits bottom left; change it, do not add more. Never make the tiles bigger: the small grid is what shows the bend.

## Glass

A float: bevel 30, depth 56, index 1.33, a soft blur and a bright rim, so edges swell and the grout bends hard. Glass carries the nav, buttons and one big card (a lane booking, today's timetable). Times, lists and prices go on `--surface`. Panels round to 26px, buttons are pills.

## Type

Archivo for heads at 800 in its condensed width (`font-stretch: 75%`), like pool signage; Karla 400 and 700 for body. Times, lane numbers and temperatures in tabular figures ("Lane 4", "26 °C", "07:00").

## Controls

The primary is a solid yellow pill with navy text, one per screen. Segmented controls pick a session or a lane; sliders pick a time; switches keep their glass thumbs with yellow fills. Chips sit on `--surface` with a `--line` edge.

## Motion

The caustic pattern can drift slowly (`patternTransform` or a `transform` on the layer, 30s loop) and stops under reduced motion. Reveals rise 10px; presses use the gel press, which suits the float.

## Voice

Sunny and practical: opening times, how busy, water temperature, what to bring. Short sentences, real numbers. Avoid "dive into", "make a splash", "unlock" and "elevate".

## Do-nots

- No wave icons, palm trees, beach balls or sunsets.
- No blue gradient behind the tiles: the water is one flat colour.
- One yellow thing per screen.
- No glass inside glass; a timetable card holds solid rows.
- Do not blur the tiles or caustics; the float needs hard lines.
