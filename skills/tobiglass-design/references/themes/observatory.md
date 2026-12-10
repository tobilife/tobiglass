---
name: Observatory
slug: observatory
genre: atmospheric
scheme: dark
keywords: stars, star chart, astronomy, space, telescope, observatory, celestial, constellation, navigation, map, atlas, science, research, academic, history, museum, archive, antique, almanac, calendar, education, maths
material: an engraved celestial chart: right ascension circles, hour lines and constellations in brass ink on midnight navy
headline: The sky, charted by hand
line: An atlas of 2,400 stars, each one placed, checked and named in ink.
examples: 12, 31, 59, 52
---

# Observatory

A plate from an old star atlas: concentric circles of right ascension around a pole set to the right, twenty-four hour lines, a graduated ring, a dashed ecliptic, and constellations as thin lines between stars of three sizes. It is all engraving: thin, even, exact lines, which is what makes the glass read as a lens. Brass-gold on midnight navy at night; by day the same plate printed in navy ink on warm paper. The accent is polished brass, used once. It is not a nebula photo, a galaxy gradient, a zodiac illustration or twinkling clip-art stars.

## Tokens

```css
:root {
  --bg: light-dark(oklch(95% 0.02 85), oklch(20% 0.05 262));
  --surface: light-dark(oklch(98.5% 0.01 85 / .86), oklch(24% 0.05 262 / .84));
  --ink: light-dark(oklch(23% 0.05 262), oklch(95% 0.02 85));
  --soft: light-dark(oklch(42% 0.05 260), oklch(80% 0.04 85));
  --line: light-dark(oklch(84% 0.03 80), oklch(37% 0.05 260));
  --accent: light-dark(oklch(50% 0.1 72), oklch(81% 0.12 82));
  --accent-ink: light-dark(oklch(99% 0.01 85), oklch(22% 0.05 262));
  --scene-1: light-dark(oklch(94% 0.025 85), oklch(20% 0.055 262));
  --scene-2: light-dark(oklch(66% 0.05 250), oklch(56% 0.07 80));
  --scene-3: light-dark(oklch(32% 0.07 262), oklch(87% 0.09 88));
  --font-display: "Cormorant Garamond", "Iowan Old Style", Georgia, serif;
  --font-body: "Source Sans 3", ui-sans-serif, system-ui, sans-serif;
  --radius: 16px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 250 235 / .3), rgb(200 210 255 / .06));
  --glass-bevel: 20; --glass-depth: 36; --glass-ior: 1.52; --glass-blur: 0.3;
  --glass-profile: circle; --glass-dispersion: 0.08; --glass-specular: 0.6;
  --glass-shadow: 0 1px 1px rgb(0 10 40 / .2), 0 26px 50px -24px rgb(0 8 40 / .6);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1600" height="1000" style="fill:var(--scene-1)"/><g fill="none" style="stroke:var(--scene-2)"><path d="M1120 430a110 110 0 1 0 220 0a110 110 0 1 0 -220 0M1005 430a225 225 0 1 0 450 0a225 225 0 1 0 -450 0M890 430a340 340 0 1 0 680 0a340 340 0 1 0 -680 0M775 430a455 455 0 1 0 910 0a455 455 0 1 0 -910 0M660 430a570 570 0 1 0 1140 0a570 570 0 1 0 -1140 0M545 430a685 685 0 1 0 1370 0a685 685 0 1 0 -1370 0M430 430a800 800 0 1 0 1600 0a800 800 0 1 0 -1600 0M315 430a915 915 0 1 0 1830 0a915 915 0 1 0 -1830 0M200 430a1030 1030 0 1 0 2060 0a1030 1030 0 1 0 -2060 0M85 430a1145 1145 0 1 0 2290 0a1145 1145 0 1 0 -2290 0M-30 430a1260 1260 0 1 0 2520 0a1260 1260 0 1 0 -2520 0" stroke-width="1.1"/><path d="M1340 430L2730 430M1336 458L2679 818M1325 485L2529 1180M1308 508L2291 1491M1285 525L1980 1729M1258 536L1618 1879M1230 540L1230 1930M1202 536L842 1879M1175 525L480 1729M1152 508L169 1491M1135 485L-69 1180M1124 458L-219 818M1120 430L-270 430M1124 402L-219 42M1135 375L-69 -320M1152 352L169 -631M1175 335L480 -869M1202 324L842 -1019M1230 320L1230 -1070M1258 324L1618 -1019M1285 335L1980 -869M1308 352L2291 -631M1325 375L2529 -320M1336 402L2679 42" stroke-width=".8" style="opacity:.75"/><circle cx="1230" cy="430" r="345" pathLength="120" stroke-width="10" stroke-dasharray=".1 .9"/><circle cx="1230" cy="430" r="350" pathLength="24" stroke-width="20" stroke-dasharray=".05 .95"/><path d="M-20 620L80 502 180 455 280 416 380 386 480 367 580 360 680 365 780 382 880 410 980 448 1080 493 1180 545 1280 600 1380 656 1480 710 1580 761 1680 804" stroke-width="1.4" stroke-dasharray="10 7"/><path d="M160 140 250 110 330 160 420 120 470 200M960 120 1040 190 1010 290 1120 330 1200 250M1350 640 1430 700 1400 800 1520 840M880 760 960 700 1060 740 1110 860 990 900M120 780 220 720 300 800 260 900" stroke-width="1.3" style="stroke:var(--scene-3)"/></g><g fill="none" stroke-linecap="round" style="stroke:var(--scene-3)"><path d="M333 273h0M1587 245h0M130 849h0M1577 272h0M618 217h0M1391 722h0M1406 512h0M1288 649h0M223 636h0M924 315h0M1246 609h0M13 932h0M1399 249h0M280 834h0M446 998h0M1214 314h0M1057 77h0M128 735h0M840 253h0M1488 50h0M1176 954h0M1370 847h0M926 956h0M1124 540h0M176 294h0M847 155h0M403 767h0M222 80h0M523 806h0M1029 413h0M156 291h0M1531 326h0M1124 744h0M164 784h0M1491 606h0M645 52h0M674 918h0M498 767h0M83 816h0M1323 210h0M954 101h0M582 663h0M407 681h0M384 253h0M1575 643h0M725 742h0M62 618h0M1049 19h0M536 642h0M1518 593h0M1390 773h0M453 64h0" stroke-width="2.6"/><path d="M160 140h0M250 110h0M420 120h0M960 120h0M1040 190h0M1010 290h0M1120 330h0M1350 640h0M1430 700h0M1400 800h0M880 760h0M1060 740h0M990 900h0M120 780h0M260 900h0" stroke-width="6"/><path d="M330 160h0M470 200h0M1200 250h0M1520 840h0M960 700h0M1110 860h0M220 720h0M300 800h0" stroke-width="10"/></g><circle cx="1230" cy="430" r="6" style="fill:var(--scene-3)"/></svg>
```

The pole sits right of centre, so a card on the right bends tight circles and spokes, and a card anywhere else crosses at least a few hour lines. Small stars are kept out of the headline area. Do not add labels or glow: an engraving has neither.

## Glass

A loupe over a chart: bevel 20, depth 36, index 1.52, the `circle` profile, and a touch of dispersion (0.08) for the colour edge of an old lens. Glass carries the nav, one panel per screen and the controls; tables and text sit on `--surface`.

## Type

Cormorant Garamond at 600 for heads, large and slightly tight (-0.01em); italic allowed for a single word. Source Sans 3 400/600 for body. Coordinates and dates with tabular figures: "RA 05h 35m, Dec -05° 23′".

## Controls

The primary is solid brass with navy ink, used once. Other buttons are glass pills. Sliders and switches fill brass; chips are hairline `--line` outlines.

## Motion

The chart may rotate about its pole by a degree over a minute (`transform` only), as the sky does; stopped under reduced motion. Reveals fade in once. Nothing twinkles.

## Voice

Patient and exact, a little old-fashioned: coordinates, dates, the name of the thing. "Visible from 40° north, best in late January." No "cosmic", "out of this world", "unlock the universe".

## Do-nots

- No nebula photos, purple-to-blue galaxy gradients or glowing stars.
- Brass only for the chart and one primary.
- No zodiac signs, rocket or planet icons.
- No glass inside glass; tables and text never on clear glass.
