---
name: Terrarium
slug: terrarium
genre: editorial
scheme: light
keywords: plants, botanical, botany, garden, gardening, nature, fern, leaf, green, florist, nursery, herbal, tea, organic, ecology, field guide, journal, natural history, slow, outdoors, walk, seeds, apothecary
material: cream plate paper with fine ink drawings of fern fronds and a veined leaf, a pale moss wash, glass like a specimen jar
headline: Grown slowly, kept carefully
line: Ferns, mosses and shade plants, raised in our glasshouse and sent with notes.
examples: 81, 125, 29, 69
---

# Terrarium

A natural-history plate: cream paper with a ruled border, three fern fronds and one curled fiddlehead drawn in ink with every pinna a single curved stroke, one leaf with its veins and a pale moss wash, and small figure labels in italic. The fronds give the glass hundreds of thin, sharp strokes to bend, so a card anywhere catches some of them. Moss green is the accent, used once. In dark the plate turns to the deep olive-black of a herbarium drawer with pale ink. It is not a jungle photo, a watercolour splash or a leaf icon on a green gradient.

## Tokens

```css
:root {
  --bg: light-dark(oklch(95% 0.025 100), oklch(21% 0.02 95));
  --surface: light-dark(oklch(98% 0.012 95 / .88), oklch(25% 0.022 100 / .86));
  --ink: light-dark(oklch(25% 0.03 135), oklch(95% 0.02 100));
  --soft: light-dark(oklch(43% 0.035 130), oklch(80% 0.035 110));
  --line: light-dark(oklch(83% 0.03 110), oklch(37% 0.025 100));
  --accent: light-dark(oklch(47% 0.1 132), oklch(77% 0.13 128));
  --accent-ink: light-dark(oklch(98% 0.01 100), oklch(21% 0.04 135));
  --scene-1: light-dark(oklch(95% 0.025 100), oklch(21% 0.02 95));
  --scene-2: light-dark(oklch(80% 0.03 100), oklch(33% 0.02 95));
  --scene-3: light-dark(oklch(34% 0.04 140), oklch(84% 0.04 110));
  --scene-4: light-dark(oklch(88% 0.05 125), oklch(30% 0.045 128));
  --font-display: "Young Serif", "Iowan Old Style", Georgia, serif;
  --font-body: "Karla", ui-sans-serif, system-ui, sans-serif;
  --radius: 20px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(252 250 236 / .3), rgb(30 34 22 / .4));
  --glass-bevel: 20; --glass-depth: 30; --glass-ior: 1.47; --glass-blur: 0.4; --glass-specular: .7;
  --glass-shadow: 0 1px 2px rgb(30 40 20 / .14), 0 22px 44px -22px rgb(30 40 20 / .42);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="tr-s" width="23" height="19" patternUnits="userSpaceOnUse"><path d="M4 5h0M15 13h0M20 3h0" style="stroke:var(--scene-2)" stroke-width="2" stroke-linecap="round"/></pattern></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><rect width="1600" height="1000" style="fill:url(#tr-s)"/><path d="M720 950l43-1 38-8 37-11 34-15 32-18 30-21 28-23 27-27 25-28 24-30 22-32 20-36M720 950l17-39 22-33 23-29 26-26 28-24 30-20 32-18 33-16 35-14 36-12 38-11 40-8" style="fill:var(--scene-4);stroke:var(--scene-3)" stroke-width="2"/><g fill="none" style="stroke:var(--scene-3)" stroke-linecap="round" stroke-linejoin="round"><rect x="30" y="30" width="1540" height="940" stroke-width="1.5"/><rect x="40" y="40" width="1520" height="920" stroke-width=".8"/><path stroke-width="6" d="M1400 1010l36-121 17-118-2-116-21-112-39-110-58-107-77-105-96-101M1429 915q44 7 70-20M1429 915q-42-14-52-51M1438 879q48 6 75-26M1438 879q-47-14-59-53M1444 844q52 4 79-31M1444 844q-51-13-66-54M1449 808q55 2 82-36M1449 808q-54-11-72-54M1452 773q57-1 83-42M1452 773q-56-8-77-52M1454 738q58-4 82-46M1454 738q-57-6-80-49M1454 703q58-7 80-51M1454 703q-58-3-83-46M1452 669q57-9 77-54M1452 669q-58 0-85-41M1448 635q55-12 73-57M1448 635q-56 3-85-36M1443 601q53-14 68-58M1443 601q-54 5-84-31M1436 567q50-16 62-59M1436 567q-52 8-82-26M1428 534q46-17 56-59M1428 534q-49 9-78-20M1417 500q42-18 49-57M1417 500q-45 11-74-15M1405 468q38-19 43-54M1405 468q-41 12-68-11M1392 435q34-18 36-51M1392 435q-36 13-62-7M1376 402q29-18 30-47M1376 402q-31 13-55-4M1359 370q24-16 24-42M1359 370q-27 12-48-1M1340 338q20-15 19-36M1340 338q-22 11-41 1M1320 307q16-13 14-30M1320 307q-18 10-33 2M1298 275q12-10 10-23M1298 275q-13 8-25 3M1274 244q8-8 7-17M1274 244q-9 6-18 3M1249 213q5-5 4-11M1249 213q-6 4-11 2M1221 183q2-2 1-4M1221 183q-2 2-4 1M1193 152q0 0 0 0M1193 152q0 0 0 0"/><path stroke-width="4" d="M-20 40l86-9 87-3 88 4 89 11 91 17 92 23 93 30 94 37M62 31q4 22 21 31M62 31q0-23 17-33M104 29q3 25 22 35M104 29q1-25 20-37M146 28q2 27 23 38M146 28q2-27 23-38M188 29q1 28 22 40M188 29q3-28 25-39M230 31q0 28 20 41M230 31q4-27 26-38M273 35q-1 27 18 40M273 35q5-26 26-35M316 40q-1 25 16 38M316 40q6-24 26-32M359 47q-2 23 13 35M359 47q6-22 24-28M402 56q-2 20 10 31M402 56q6-19 22-24M446 65q-3 16 8 26M446 65q5-16 19-19M490 77q-2 13 6 20M490 77q4-12 15-15M535 90q-2 9 4 15M535 90q3-9 11-10M579 104q-1 6 2 9M579 104q2-5 7-6M624 120q-1 2 1 4M624 120q1-2 3-3M670 138q0 0 0 0M670 138q0 0 0 0M60 1010l32-50 41-44 49-38 58-33 67-27 76-22 84-16 93-10M93 959q22 14 43 6M93 959q-19-18-16-40M115 934q23 19 47 11M115 934q-20-22-13-47M139 910q23 22 49 16M139 910q-19-25-10-51M166 889q21 24 48 21M166 889q-17-27-5-52M196 869q18 25 45 24M196 869q-14-28-1-51M228 851q15 24 40 25M228 851q-11-27 3-47M263 835q12 23 34 25M263 835q-8-24 5-41M301 820q9 20 27 23M301 820q-5-21 7-35M341 807q6 16 20 19M341 807q-3-17 7-27M384 796q4 12 14 15M384 796q-2-12 6-19M430 786q2 8 8 10M430 786q-1-8 4-12M478 779q1 3 3 4M478 779q0-3 2-5M529 773q0 0 0 0M529 773q0 0 0 0"/><path stroke-width="2" d="M720 950l90-61 90-61 90-64 90-64"/><path stroke-width="1" d="M756 926q7 11 28 11M756 926q-7-11 1-30M792 902q12 18 45 17M792 902q-12-18 1-48M828 877q15 22 56 21M828 877q-15-22 1-60M864 852q17 25 62 23M864 852q-17-25 0-66M900 828q17 25 63 23M900 828q-17-25 0-67M936 802q16 23 58 21M936 802q-16-23 0-62M972 777q14 19 49 18M972 777q-14-19 0-52M1008 752q10 14 37 13M1008 752q-10-14 0-39M1044 726q6 8 21 7M1044 726q-6-8 0-22"/><path stroke-width="2.5" d="M940 640c10-90 0-170 40-230s110-50 110 0-60 60-70 25 30-35 35-10"/></g><g style="fill:var(--scene-3);font:italic 15px var(--font-display,serif)"><text x="1180" y="100">Fig. 1</text><text x="600" y="200">Fig. 2</text><text x="1090" y="760">Fig. 3, leaf in vein</text><text x="70" y="740">Fig. 4</text></g></svg>
```

The fronds sweep in from three corners and the leaf lies low in the middle, so the headline sits on stippled paper between them while a glass card on the right lands on the big frond's pinnae and shows them bend. The stipple keeps even blank paper from being flat. Keep the moss wash inside the leaf; never fill the fronds.

## Glass

Like the wall of a specimen jar: bevel 20, depth 30, index 1.47, light frost (0.4), no dispersion. Glass carries the nav, one panel per screen (a plant, a care card) and secondary buttons. Care notes, descriptions and prices sit on `--surface`, a paper card. Panels round to 20px; buttons are pills.

## Type

Young Serif for heads, large, normal tracking; Karla 400 and 500 for text and controls. Latin names in italic in the body face, after the common name, never as the heading. Measurements (height, light, water) as small tabular figures with units.

## Controls

The one primary is a solid moss pill (pale moss with dark text in dark). Secondary buttons are glass pills. Chips are outlined in `--line` on `--surface`, for light, water and size. Sliders and switches keep the library's glass thumbs; the slider fill is moss.

## Motion

A frond may unroll once on first view (stroke-dashoffset, 900ms); otherwise reveals fade and rise 10px. Presses use the gel press. Nothing sways or loops. Under reduced motion the drawing is simply complete.

## Voice

A good field guide: the plant's name, where it grows, how much light and water, how big it gets. Warm but exact. No "lush", "unlock", "elevate", "plant parent", no exclamation marks.

## Do-nots

- No jungle photos, watercolour splashes or leaf icons on green gradients.
- Moss green once per screen; the leaf wash is the only other green fill.
- Do not fill or blur the fronds; the glass needs the thin strokes.
- No glass inside glass; a glass panel holds solid rows.
- No script or handwriting fonts.
