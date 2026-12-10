---
name: Ember
slug: ember
genre: atmospheric
scheme: dark
keywords: fire, ember, coal, charcoal, grill, bbq, barbecue, restaurant, kitchen, cooking, smoke, smokehouse, coffee roast, whisky, bar, forge, craft, workshop, heat, warm, winter, cozy
material: a bed of charcoal crazed with fine cracks, orange-red heat showing where the cracks meet
headline: Low heat, long smoke
line: Brisket, ribs and bread from one wood fire, from noon until gone.
examples: 122, 70, 121, 24
---

# Ember

A bed of charcoal after the flames are gone: a dark, slightly warm ground crazed into irregular plates by fine cracks, and at each junction a point of heat, from dull red to a yellow-white core. The crack net is the material: thin, sharp, everywhere, so any glass panel bends a few cracks and a few hot points. In the light scheme the fire has gone grey: pale ash with charcoal cracks and red embers still showing through. It is not a flame photo, a fire emoji, an orange-to-red gradient or sparks flying.

## Tokens

```css
:root {
  --bg: light-dark(oklch(93% 0.012 60), oklch(18% 0.012 40));
  --surface: light-dark(oklch(98% 0.008 60 / .86), oklch(22% 0.015 40 / .82));
  --ink: light-dark(oklch(22% 0.02 40), oklch(94% 0.02 70));
  --soft: light-dark(oklch(42% 0.03 40), oklch(77% 0.03 60));
  --line: light-dark(oklch(83% 0.015 50), oklch(34% 0.02 40));
  --accent: light-dark(oklch(54% 0.19 35), oklch(69% 0.19 40));
  --accent-ink: light-dark(oklch(99% 0.01 60), oklch(17% 0.03 35));
  --scene-1: light-dark(oklch(91% 0.013 60), oklch(16% 0.01 40));
  --scene-2: light-dark(oklch(52% 0.025 40), oklch(48% 0.14 33));
  --scene-3: light-dark(oklch(72% 0.15 48), oklch(62% 0.2 36));
  --scene-4: light-dark(oklch(55% 0.2 32), oklch(90% 0.12 80));
  --font-display: "DM Serif Display", "Rockwell", Georgia, serif;
  --font-body: "Work Sans", ui-sans-serif, system-ui, sans-serif;
  --radius: 14px; --radius-small: 10px;
  --glass-tint: light-dark(rgb(255 248 240 / .3), rgb(40 22 16 / .22));
  --glass-bevel: 18; --glass-depth: 30; --glass-ior: 1.45; --glass-blur: 0.6;
  --glass-specular: 0.45;
  --glass-shadow: 0 1px 1px rgb(30 10 0 / .2), 0 26px 50px -24px rgb(20 6 0 / .7);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1600" height="1000" style="fill:var(--scene-1)"/><defs><path id="h" d="M466 12h0M4 83h0M89 147h0M688 145h0M1162 82h0M1522 167h0M91 256h0M1000 253h0M1110 217h0M826 368h0M1152 390h0M1293 393h0M79 631h0M983 587h0M1161 601h0M1603 632h0M83 780h0M979 779h0M1308 683h0M416 923h0M1131 881h0M1309 849h0"/></defs><g fill="none" stroke-linecap="round"><use href="#h" stroke-width="44" style="stroke:var(--scene-3);opacity:.22"/></g><path d="M-91 -90l115 34 121-7 66 22 63-32 108 16 84 69 87-86 120-23 73 37 80-14 55 36 35 54 121-74 142 15 71-46 84-2 63 40 69 29 107-76 128 25M4 83l31 48 54 16 81-20 83 12 102 27 93-51 121 3 119 27 84-23 78 40 67-22 69 10 100-5 76-63 57 23 61 11 129-13 113 64 77-23 80-13M-63 316l76-34 78-26 119-32 124 5 80 36 73 49 104-26 76-77 76 21 67 40 95-12 95-7 53-24 57-12 64 28 68-11 124-11 125-2 87 37 71 61M-15 386l40 48 62 16 102-51 113 2 52 33 56 27 126-41 125 42 96-23 69-71 57 28 43 46 124 20 102-72 71-19 70 22 75 9 71 27 118-89 145 28M-14 576l35 47 58 8 112-29 115-4 108 21 110-8 80-27 71-43 21 48 49 21 116-43 122 20 87 38 91-24 77-13 78 0 64-16 57 33 84 5 82 22M-12 684l56 40 39 56 74-62 96 7 74-44 82 24 90 9 71 56 119-31 117-36 77 60 96 16 72-17 40-61 106-40 111 22 75 46 88 2 92 34 90-39M-101 841l124 8 121 27 76 3 76 5 53 40 67-1 143 1 125-68 73 33 79 1 54-30 61-3 93-14 87 38 93 7 85-39 58 4 57-8 128 16 129 1M-12 1073l73-70 101-6 75 40 76 42 85 8 86 9 50-13 49-17 89-17 86 24 120-45 129-10 66 19 67 16 91 23 94 10 62-49 58-54 56 74 89 23M-91 -90l26 98 69 75-75 105 8 128 39 25 9 45-14 95 15 95 11 54-9 54-31 86-58 71 44 116 45 116M145 -63l17 117-73 93-2 55 4 54-29 96 25 98-4 90-4 91 21 74-17 75 25 52 36 44 14 59 4 62M274 -73l36 111-57 101 48 38 33 52-9 87-23 85 38 98-34 99-25 64-28 63 39 75 4 84 40 95-23 100M466 12l-31 48 13 55-4 104 43 95-16 86-61 61 56 76 58 74-70 31-45 63 39 108-32 110 31 88 37 85M673 -97l0 122 15 120-4 35-17 31-46 125 40 126 14 38 0 41-29 125-76 104 74 21 40 65-25 117-76 93M826 -74l-28 122 52 114-23 54-17 56 7 48 9 48-23 127-58 115 14 58 47 35 2 96 28 91-57 84-21 99M916 16l32 69 38 65 16 50-2 53 2 110-76 79 28 73 29 72 37 97-41 95-12 40-16 38 10 87 46 74M1179 -43l12 65-29 60-8 74-44 61 12 89 30 84 47 104-38 107-45 43-25 57 38 86 2 94-11 87 20 85M1334 -91l-11 108-43 99-2 65-36 53 14 83 37 76 27 96-4 99 5 48-13 47-31 83 32 83 51 115-35 122M1466 -22l48 88 8 101-19 24-12 30-73 92 21 116-8 88 6 88 41 56-7 70-46 48-1 66 35 66-14 72M1701 -73l-11 102-11 102-8 95-22 93 29 22 24 27-12 146-87 118 32 43 18 51-16 74 44 62-52 106-39 112" fill="none" stroke-width="1.8" stroke-linejoin="bevel" style="stroke:var(--scene-2)"/><path d="M466 12l-32 52M826 -74l-56 31M916 16l7 42M4 83l-39 18M986 150l-12-45M1679 131l-33-29M810 272l-16 28M1000 253l-41 36M1110 217l60-28M1491 221l-52 42M1649 319l26-16M87 450l0 45M302 401l-74-1M826 368l60 14M524 611l21 50M745 610l-55 24M1316 588l28-46M1603 632l33-22M409 705l59-11M570 770l17-25M806 703l-32 7M1091 701l-7 73M1308 683l-45 30M1471 731l37-19M1653 726l33-12M144 876l-26-43M296 884l40 62M416 923l22 21M684 856l-49-40M951 857l58-25M1309 849l45-2M484 1096l-58 17M583 1066l-15-39M758 1073l-48 8M1140 1053l55 48" fill="none" stroke-width="1.2" style="stroke:var(--scene-2)"/><path d="M916 16h0M253 139h0M448 115h0M850 162h0M986 150h0M1280 116h0M334 229h0M667 211h0M810 272h0M1242 234h0M1491 221h0M1439 429h0M306 598h0M524 611h0M253 725h0M806 703h0M1091 701h0M296 884h0M836 890h0M1424 845h0M162 997h0" fill="none" stroke-linecap="round" stroke-width="7" style="stroke:var(--scene-3);opacity:.7"/><g fill="none" stroke-linecap="round"><use href="#h" stroke-width="10" style="stroke:var(--scene-4)"/></g></svg>
```

Two crossing families of jittered cracks make the plates; short spurs break the grid; each hot junction has a wide faint halo under a small bright core. The halo is soft, but the cracks and cores on top of it are sharp, which is what the glass shows. Junctions behind the headline are left cold.

## Glass

Thick and slightly hazy, like glass held over heat: bevel 18, depth 30, index 1.45, blur 0.6. Glass carries the nav, one menu or booking panel and the buttons; menus, prices and paragraphs sit on `--surface`. No dispersion.

## Type

DM Serif Display for heads at one weight, large, normal tracking; Work Sans 400/500 for body. Prices with tabular figures, set right. Small labels in sentence case, never tracked capitals.

## Controls

One primary: a solid ember-orange button with 10px corners. Secondary actions are glass. Sliders and switches fill orange; chips are `--line` outlines on `--surface`.

## Motion

The cores may breathe: opacity between 0.8 and 1 over four to seven seconds, each at its own pace; stopped under reduced motion. Reveals rise 10px once. No flickering, no particle sparks.

## Voice

Plain and hungry: what it is, how long it took, when it runs out. "Smoked fourteen hours over oak." No "artisanal", "crafted with passion", "elevate" or exclamation marks.

## Do-nots

- No flame shapes, fire icons or orange-to-red gradients.
- One orange element per screen besides the scene.
- No glass inside glass; a glass panel holds solid rows.
- Do not blur the scene or turn up the halos until the cracks disappear.
