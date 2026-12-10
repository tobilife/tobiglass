---
name: Aurora
slug: aurora
genre: atmospheric
scheme: dark
keywords: aurora, northern lights, night, arctic, nordic, north, winter, forest, pine, cabin, camping, outdoor, hiking, stars, sky, astronomy, weather, travel, sleep, quiet, remote
material: a cold night sky hung with thin vertical curtains of green light over a black pine ridge, one lit cabin window
headline: Stay up for the sky
line: Forecasts for the nights worth staying awake, sent an hour before.
examples: 31, 64, 57, 71
---

# Aurora

A clear arctic night: the sky is not a gradient but a curtain of thousands of thin vertical rays, brightest along their lower hem, hanging over a ragged ridge of spruce. The rays are the material: fine, sharp and parallel, so the glass visibly bends them. One small amber window on the ridge is the only warm thing, and the accent carries it into the interface. In daylight scheme it becomes the hour before dawn: a pale ice sky with the curtains in deep spruce green. It is not a green-to-purple blur, a photo of the lights or a wallpaper of stars.

## Tokens

```css
:root {
  --bg: light-dark(oklch(94% 0.02 215), oklch(17% 0.035 245));
  --surface: light-dark(oklch(98% 0.01 210 / .82), oklch(21% 0.035 240 / .78));
  --ink: light-dark(oklch(24% 0.04 235), oklch(95% 0.02 170));
  --soft: light-dark(oklch(43% 0.05 225), oklch(78% 0.04 190));
  --line: light-dark(oklch(84% 0.03 215), oklch(35% 0.04 230));
  --accent: light-dark(oklch(54% 0.15 60), oklch(82% 0.13 78));
  --accent-ink: light-dark(oklch(99% 0.01 80), oklch(22% 0.05 60));
  --scene-1: light-dark(oklch(93% 0.025 215), oklch(20% 0.04 245));
  --scene-2: light-dark(oklch(52% 0.12 160), oklch(80% 0.17 158));
  --scene-3: light-dark(oklch(66% 0.09 190), oklch(91% 0.07 175));
  --scene-4: light-dark(oklch(30% 0.04 225), oklch(9% 0.015 240));
  --font-display: "Newsreader", "Iowan Old Style", Georgia, serif;
  --font-body: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
  --radius: 18px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 255 255 / .3), rgb(170 230 210 / .07));
  --glass-bevel: 14; --glass-depth: 28; --glass-ior: 1.31; --glass-blur: 0.4;
  --glass-specular: 0.5;
  --glass-shadow: 0 1px 1px rgb(0 10 20 / .2), 0 28px 50px -24px rgb(0 10 25 / .6);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1600" height="1000" style="fill:var(--scene-1)"/><path d="M19 45h0M1563 503h0M834 292h0M746 173h0M885 525h0M413 112h0M1223 373h0M315 265h0M474 704h0M396 632h0M305 103h0M247 209h0M877 549h0M119 657h0M886 448h0M1088 696h0M999 663h0M1324 29h0M280 257h0M681 15h0M750 681h0M1125 496h0M529 257h0M222 96h0M1461 232h0M539 31h0M1095 663h0M877 595h0M1048 662h0M1039 642h0M1537 603h0M951 694h0M1548 395h0M1310 4h0M826 236h0M1159 396h0M1209 703h0M892 593h0M1182 397h0M500 171h0M15 17h0M1509 600h0M1009 10h0M990 428h0M1147 716h0M445 710h0M1040 580h0M999 598h0M223 716h0M811 408h0M257 285h0M337 586h0M1379 530h0M1054 713h0M975 530h0M1529 352h0M1273 615h0M764 378h0M288 180h0M273 2h0M277 17h0" fill="none" stroke-linecap="round" stroke-width="2.6" style="stroke:var(--scene-3)"/><g fill="none" style="stroke:var(--scene-2)"><path d="M-60 170C200 120 420 210 640 180S1020 300 1260 250 1560 330 1700 300" stroke-width="240" stroke-dasharray="1.5 9" style="opacity:.35"/><path d="M-60 230C200 180 420 270 640 240S1020 360 1260 310 1560 390 1700 360" stroke-width="70" stroke-dasharray="2 7" style="opacity:.8"/><path d="M760 420C900 360 1040 470 1200 430S1450 520 1700 470" stroke-width="300" stroke-dasharray="1.5 8" style="opacity:.3"/><path d="M760 540C900 480 1040 590 1200 550S1450 640 1700 590" stroke-width="80" stroke-dasharray="2.5 9" style="opacity:.85"/></g><g fill="none" style="stroke:var(--scene-3)"><path d="M180 120C380 90 560 150 760 130S1100 200 1350 160" stroke-width="150" stroke-dasharray="1 13" style="opacity:.5"/><path d="M900 560C1040 510 1200 600 1360 570S1560 620 1700 600" stroke-width="40" stroke-dasharray="1.5 11"/></g><path d="M-10 1010V905l5-71 5 71l12 3l4-28 4 28l6 4l6-62 6 62l6 4l6-65 6 65l9 3l8-50 8 50l10 1l6-52 6 52l5-1l7-65 7 65l3-2l5-68 5 68l10-4l8-44 8 44l6-5l9-33 9 33l6-5l6-68 6 68l6-3l9-51 9 51l6-2l6-50 6 50l5-1l8-52 8 52l12 1l8-48 8 48l6 1l7-74 7 74l8 0l7-28 7 28l9-2l6-55 6 55l11-4l6-36 6 36l3-4l7-62 7 62l12-9l6-34 6 34l3-6l8-74 8 74l10-11l8-76 8 76l4-9l9-35 9 35l7-10l6-61 6 61l10-6l7-62 7 62l8-4l7-34 7 34l10-2l6-26 6 26l9 0l6-52 6 52l8 1l8-75 8 75l4 1l5-35 5 35l7 0l6-73 6 73l11-1l7-72 7 72l5-2l6-74 6 74l9-4l8-38 8 38l11-6l9-69 9 69l2-4l5-63 5 63l3-2l4-73 4 73l5-2l7-34 7 34l10-2l8-21 8 21l6 1l9-23 9 23l3 3l6-65 6 65l9 5l5-48 5 48l3 4l6-44 6 44l7 6l5-64 5 64l5 4l7-68 7 68l2 4l5-61 5 61l11 3l5-68 5 68l8 1l6-24 6 24l3-1l9-60 9 60l5-3l7-47 7 47l7-4l6-90 6 90l4-4l8-53 8 53l4-5l5-96 5 96l2-3l4-99 4 99l11-3l6-78 6 78l9-2l5-74 5 74l3-1l7-86 7 86l10 0l4-77 4 77l6 0l4-98 4 98l5 0l5-60 5 60l5 0l8-92 8 92l11-1l8-85 8 85l11-4l7-85 7 85l9-6l6-67 6 67l9-7l6-58 6 58l7-8l7-84 7 84l6-9l8-57 8 57l9-11l7-69 7 69l6-8l8-50 8 50l8-7l7-83 7 83l8-4l4-68 4 68l11-2l8-74 8 74l9 0l6-102 6 102l3 1l8-70 8 70l4 1l6-57 6 57l11 1l9-75 9 75l11-1l5-72 5 72l4-1l4-85 4 85l10-3l5-43 5 43l7-3l7-62 7 62l7-5V1010z" style="fill:var(--scene-4)"/><rect x="1262" y="801" width="7" height="6" style="fill:var(--accent)"/></svg>
```

The curtains are dashes along wide wavy strokes, so every ray is a hairline and the hem is where two layers overlap. Keep them high on the left, where the headline sits, and let them fall to the right where cards go; the ridge stays at the bottom and the amber window stays tiny. Never blur the rays or add a glow filter: soft light shows nothing through glass.

## Glass

Glass like a cold window pane, thinner than water: bevel 14, depth 28, index 1.31 (ice). Glass carries the nav, one forecast or form panel and the controls; lists and long text sit on `--surface`. No dispersion: colour fringes would fight the green.

## Type

Newsreader at 500 for heads, slightly tight (-0.015em), set large and quiet. Instrument Sans 400/500 for body and labels; times and percentages with tabular figures. Sentence case everywhere.

## Controls

The single primary is a solid amber pill, the lit window. Secondary buttons are glass pills. Switches and sliders fill with amber; chips are hairline outlines in `--line` on `--surface`.

## Motion

The curtains may sway: translate the two hem layers a few pixels sideways over 30 seconds, `transform` only, and stop under reduced motion. Reveals fade up 10px once. No twinkling stars.

## Voice

Calm and specific, like a good guide: the time, the chance, the place. "Clear after 23:00, 70% chance north of the lake." No "magical", no "breathtaking", no exclamation marks.

## Do-nots

- No green-to-purple or blue-to-purple gradients; the sky is flat and the rays carry the light.
- Amber appears once per screen: the primary or the window, not both large.
- No moon icons, snowflakes or star sparkles as decoration.
- No glass inside glass; a glass panel holds solid rows.
- Do not put the curtains behind the headline at full strength.
