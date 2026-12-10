---
name: Frost
slug: frost
genre: modern-minimal
scheme: light
keywords: frost, ice, winter, cold, snow, morning, window, crystal, fresh, clean, clear, air, climate, heating, home, insurance, health, pharmacy, skincare, water, quiet, calm
material: a window pane on a cold morning, fern-like frost growing in from the corners, a few loose ice stars
headline: Warm inside by seven
line: Heating that learns your mornings and starts before you wake.
examples: 38, 105, 19, 04
---

# Frost

A window on a cold morning: feathery frost ferns grow in from all four corners, each a curling stem with alternating side branches and finer barbs, and a few small six-pointed ice stars sit loose on the pane. The ferns are the material: dense, fine, branching lines that glass bends beautifully, while the middle of the pane stays clear for words. Pale blue-white by day; at night the same pane is dark slate with the frost catching the room light. The accent is an ice blue. It is not snowflake clip art, a snowy landscape, a blue gradient or "winter sale" decoration.

## Tokens

```css
:root {
  --bg: light-dark(oklch(96% 0.014 230), oklch(22% 0.035 250));
  --surface: light-dark(oklch(99% 0.006 230 / .86), oklch(26% 0.035 250 / .84));
  --ink: light-dark(oklch(24% 0.04 245), oklch(96% 0.01 230));
  --soft: light-dark(oklch(44% 0.05 240), oklch(80% 0.03 230));
  --line: light-dark(oklch(86% 0.025 232), oklch(38% 0.04 245));
  --accent: light-dark(oklch(54% 0.13 245), oklch(82% 0.09 228));
  --accent-ink: light-dark(oklch(99% 0.005 230), oklch(22% 0.05 250));
  --scene-1: light-dark(oklch(94% 0.02 230), oklch(21% 0.04 250));
  --scene-2: light-dark(oklch(66% 0.07 235), oklch(84% 0.05 225));
  --scene-3: light-dark(oklch(62% 0.08 238), oklch(72% 0.07 230));
  --font-display: "Plus Jakarta Sans", "Avenir Next", "Segoe UI", sans-serif;
  --font-body: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --radius: 24px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 255 255 / .28), rgb(210 230 255 / .07));
  --glass-bevel: 20; --glass-depth: 26; --glass-ior: 1.31; --glass-blur: 0.8;
  --glass-specular: 0.7;
  --glass-shadow: 0 1px 1px rgb(20 40 70 / .1), 0 22px 44px -22px rgb(20 40 80 / .35);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><path id="f" d="M0 0l29 2 29 1 29 1 29 2 29 3 29 3 29 5 28 7 28 10 28 9 27 11 27 12 26 14 25 15 26 14 25 15 24 17M29 2l91 171M45 30l-4 34M45 30l30 15M60 59l-4 34M60 59l30 15M75 87l-4 34M75 87l30 15M90 115l-4 34M90 115l30 15M105 144l-4 33M105 144l30 15M59 3l98-130M75 -19l32-10M75 -19l1-34M91 -41l32-10M91 -41l1-34M108 -62l32-10M108 -62l1-34M124 -84l32-10M124 -84l1-34M140 -106l27-9M140 -106l1-28M88 3l87 155M103 29l-4 34M103 29l31 14M117 55l-4 34M117 55l31 14M131 81l-4 34M131 81l31 14M146 106l-4 34M146 106l31 14M160 132l-3 31M160 132l28 13M117 6l105-125M135 -15l33-9M135 -15l3-34M153 -36l33-9M153 -36l3-34M170 -57l33-9M170 -57l3-34M188 -78l33-8M188 -78l3-34M205 -99l27-7M205 -99l2-28M147 9l72 136M159 32l-4 34M159 32l30 15M171 54l-4 34M171 54l30 15M183 77l-4 34M183 77l30 15M195 99l-4 31M195 99l28 14M207 122l-3 26M207 122l24 12M176 12l90-115M191 -7l33-10M191 -7l1-34M206 -26l33-10M206 -26l1-34M221 -45l33-10M221 -45l1-34M236 -65l29-9M236 -65l1-30M251 -84l24-7M251 -84l1-25M205 17l61 126M215 38l-6 34M215 38l30 16M225 59l-6 34M225 59l30 16M236 80l-6 33M236 80l30 16M246 101l-5 29M246 101l25 14M256 122l-4 24M256 122l21 12M233 24l92-88M249 10l34-5M249 10l6-33M264 -5l34-5M264 -5l6-33M279 -20l30-4M279 -20l6-30M295 -35l26-4M295 -35l5-26M310 -49l22-3M310 -49l4-22M261 34l26 109M265 52l-13 31M265 52l26 22M270 71l-12 28M270 71l23 20M274 89l-10 25M274 89l20 18M278 107l-9 21M278 107l17 15M283 125l-7 18M283 125l15 13M289 43l74-51M304 33l27 0M304 33l9-25M318 23l23 0M318 23l8-22M333 13l20 0M333 13l7-19M348 3l16 0M348 3l5-15M316 54l21 81M321 71l-9 23M321 71l19 16M325 87l-8 20M325 87l17 14M329 103l-7 17M329 103l14 12M333 119l-5 14M333 119l12 10M343 67l78-49M359 57l28 2M359 57l11-26M374 47l24 1M374 47l9-22M390 37l20 1M390 37l8-19M406 27l17 1M406 27l6-15M369 81l3 80M369 97l-13 20M369 97l15 19M370 113l-11 17M370 113l13 17M371 129l-10 15M371 129l11 14M371 145l-8 12M371 145l9 11M394 96l55-26M413 87l16 3M413 87l8-14M431 79l12 2M431 79l6-11M420 110l2 46M421 125l-7 11M421 125l8 10M421 141l-5 8M421 141l6 8M445 125l41-16M459 119l12 3M459 119l7-10M473 114l9 2M473 114l5-8"/></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><g fill="none" stroke-width="1.6" stroke-linecap="round" style="stroke:var(--scene-2)"><use href="#f" transform="translate(-10 -10) rotate(30)"/><use href="#f" transform="translate(-10 -10) rotate(68) scale(.7 -.7)"/><use href="#f" transform="translate(1610 -10) rotate(150) scale(1 -1)"/><use href="#f" transform="translate(1610 -10) rotate(112) scale(.65)"/><use href="#f" transform="translate(1610 1010) rotate(-140) scale(1.15)"/><use href="#f" transform="translate(1610 1010) rotate(-100) scale(.7 -.7)"/><use href="#f" transform="translate(-10 1010) rotate(-35) scale(.8 -.8)"/><use href="#f" transform="translate(700 1010) rotate(-80) scale(.5)"/><use href="#f" transform="translate(1610 470) rotate(182) scale(.85)"/><use href="#f" transform="translate(1100 -10) rotate(100) scale(.5 -.5)"/></g><path d="M1549 655h20M1554 647l10 17M1563 647l-10 17M855 386h12M858 381l6 10M864 381l-6 10M1520 725h22M1526 716l11 19M1536 716l-11 19M1295 270h20M1300 261l10 17M1310 261l-10 17M643 870h20M648 862l10 17M658 862l-10 17M1467 472h14M1470 466l7 13M1477 466l-7 13M1374 224h19M1379 216l10 17M1389 216l-10 17M602 810h11M605 805l6 10M611 805l-6 10M1473 160h20M1478 151l10 17M1488 151l-10 17M845 934h16M849 927l8 14M857 927l-8 14M522 119h17M526 111l9 15M535 111l-9 15M797 566h12M800 561l6 11M806 561l-6 11M850 875h16M853 868l8 14M861 868l-8 14M718 801h17M722 794l9 15M730 794l-9 15M282 913h14M286 907l7 13M293 907l-7 13M969 433h15M972 426l7 13M980 426l-7 13" fill="none" stroke-width="1.2" stroke-linecap="round" style="stroke:var(--scene-3)"/></svg>
```

One frond is drawn once and placed nine times with `<use>`, rotated, scaled and mirrored, so the file stays small and no two corners match. The right edge gets an extra frond so a card there always sits over frost. Leave the centre-left clear; if a page needs more frost, add a `<use>`, never a blur.

## Glass

Ice with a little frost: bevel 20, depth 26, index 1.31, blur 0.8 so the glass itself looks cold, not wet. Glass carries the nav, one panel and the controls; forms and text sit on `--surface`. No dispersion.

## Type

Plus Jakarta Sans 600 for heads, tight (-0.025em); 400/500 for body. Temperatures and times with tabular figures, degrees set tight: "19°". Sentence case throughout.

## Controls

The primary is solid ice blue, used once. Secondary buttons are glass pills. Sliders (temperature, time) are the hero control: glass thumb, blue fill. Switches fill blue; chips are `--line` outlines.

## Motion

The frost may grow in once on load (`stroke-dashoffset` on the fronds over 1.5 s) and then stay still; under reduced motion it is simply there. Reveals fade once. No falling snow.

## Voice

Warm words for a cold picture: short, kind, practical. "It is 2° outside. Your hall will be 19° by 7:00." No "unlock comfort", "smart living", "seamless", exclamation marks.

## Do-nots

- No snowflake icons, falling snow or snowy landscapes.
- No blue-to-purple gradients; the pane is flat and the frost carries the detail.
- Ice blue only for the one primary and active controls.
- No glass inside glass; forms on solid surface.
