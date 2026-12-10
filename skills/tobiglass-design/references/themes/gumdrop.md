---
name: Gumdrop
slug: gumdrop
genre: playful
scheme: light
keywords: candy, sweets, sweet shop, dessert, bakery, ice cream, snack, kids, children, toy, game, party, birthday, gift, fun, colourful, colorful, treat, shop, rewards, loyalty, cute, sticker
material: sugared jelly sweets on cream paper: cherry and lime gummies, gummy rings, sugar grains, glass thick as jelly
headline: Pick a handful, mix the flavours
line: Build a bag of sweets by weight, sent out the same day.
examples: 104, 135, 136
---

# Gumdrop

A sweet-shop counter seen from above: round cherry and lime gummies and a few gummy rings scattered on cream paper dusted with sugar. Each sweet is a hard-edged disc with a soft inner glow, a thick white highlight and a tiny sugar glint, so it reads as translucent jelly, not as a flat dot. The glass is thick like a gummy too (high depth, circular profile), and it swells whatever sweet it sits over. In the dark scheme the same sweets glow on a chocolate box liner. It is not a rainbow, a cartoon mascot, sprinkles on everything or a pastel gradient blob.

## Tokens

```css
:root {
  --bg: light-dark(oklch(96.5% 0.02 90), oklch(23% 0.035 40));
  --surface: light-dark(oklch(99% 0.012 90 / .86), oklch(27% 0.04 40 / .84));
  --ink: light-dark(oklch(27% 0.05 15), oklch(96% 0.02 90));
  --soft: light-dark(oklch(45% 0.06 12), oklch(81% 0.04 60));
  --line: light-dark(oklch(86% 0.04 20), oklch(38% 0.04 40));
  --accent: light-dark(oklch(55% 0.21 8), oklch(71% 0.18 5));
  --accent-ink: light-dark(oklch(99% 0.01 90), oklch(20% 0.04 30));
  --scene-1: light-dark(oklch(96.5% 0.02 90), oklch(23% 0.035 40));
  --scene-2: light-dark(oklch(66% 0.21 5), oklch(64% 0.2 5));
  --scene-3: light-dark(oklch(86% 0.2 128), oklch(82% 0.2 130));
  --scene-4: light-dark(oklch(100% 0 0), oklch(98% 0.015 100));
  --font-display: "Fredoka", "Nunito", ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif;
  --font-body: "Nunito", ui-rounded, ui-sans-serif, system-ui, sans-serif;
  --radius: 32px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 255 255 / .24), rgb(255 230 220 / .08));
  --glass-bevel: 34; --glass-depth: 72; --glass-ior: 1.45; --glass-blur: 0.8; --glass-specular: 0.9;
  --glass-profile: circle;
  --glass-shadow: 0 2px 2px rgb(120 20 40 / .12), 0 26px 50px -20px rgb(120 20 40 / .45);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="s" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(14)" style="fill:var(--scene-2)"><circle cx="6" cy="8" r="2.2"/><rect x="26" y="28" width="4" height="4" rx="1" transform="rotate(30 28 30)"/><circle cx="34" cy="6" r="1.4"/></pattern><g id="p"><circle r="60"/><circle cx="-5" cy="-7" r="47" style="fill:var(--scene-4);opacity:.2"/><circle r="60" style="fill:none;stroke:var(--scene-4);stroke-width:2.5;opacity:.55"/><path d="M-40-8a42 42 0 0 1 32-34" style="fill:none;stroke:var(--scene-4);stroke-width:10;stroke-linecap:round"/><circle cx="16" cy="-41" r="5" style="fill:var(--scene-4)"/><circle cx="30" cy="30" r="3" style="fill:var(--scene-4);opacity:.7"/></g><g id="o" style="fill:none"><circle r="46" stroke-width="30"/><circle r="46" style="stroke:var(--scene-4);opacity:.22" stroke-width="18"/><path d="M-50-14a52 52 0 0 1 34-36" style="stroke:var(--scene-4);stroke-linecap:round" stroke-width="7"/></g></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><rect width="1600" height="1000" style="fill:url(#s);opacity:.5"/><use href="#p" transform="translate(300 20) scale(0.9)" style="fill:var(--scene-2)"/><use href="#p" transform="translate(1500 110) scale(1.3)" style="fill:var(--scene-2)"/><use href="#p" transform="translate(1180 780) scale(1.7)" style="fill:var(--scene-2)"/><use href="#p" transform="translate(420 910) scale(1.1)" style="fill:var(--scene-2)"/><use href="#p" transform="translate(1570 600) scale(0.9)" style="fill:var(--scene-2)"/><use href="#p" transform="translate(880 250) scale(0.5)" style="fill:var(--scene-2)"/><use href="#p" transform="translate(740 980) scale(0.7)" style="fill:var(--scene-2)"/><use href="#p" transform="translate(720 720) scale(0.32)" style="fill:var(--scene-2)"/><use href="#p" transform="translate(690 600) scale(0.3)" style="fill:var(--scene-2)"/><use href="#p" transform="translate(1020 560) scale(0.45)" style="fill:var(--scene-2)"/><use href="#p" transform="translate(40 780) scale(1)" style="fill:var(--scene-3)"/><use href="#p" transform="translate(1360 440) scale(1.25)" style="fill:var(--scene-3)"/><use href="#p" transform="translate(960 700) scale(0.75)" style="fill:var(--scene-3)"/><use href="#p" transform="translate(640 30) scale(0.8)" style="fill:var(--scene-3)"/><use href="#p" transform="translate(1430 930) scale(0.9)" style="fill:var(--scene-3)"/><use href="#p" transform="translate(1110 40) scale(0.45)" style="fill:var(--scene-3)"/><use href="#p" transform="translate(330 770) scale(0.3)" style="fill:var(--scene-3)"/><use href="#o" transform="translate(1290 240) scale(1)" style="stroke:var(--scene-2)"/><use href="#o" transform="translate(860 860) scale(0.8)" style="stroke:var(--scene-2)"/><use href="#o" transform="translate(250 980) scale(0.9)" style="stroke:var(--scene-3)"/><use href="#o" transform="translate(1560 330) scale(0.6)" style="stroke:var(--scene-3)"/><g style="fill:var(--scene-2)"><path d="M560 250l6 18 18 6-18 6-6 18-6-18-18-6 18-6z"/><path d="M80 260l4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/><path d="M800 640l5 14 14 5-14 5-5 14-5-14-14-5 14-5z"/></g></svg>
```

Two shapes do all the work: a gummy disc and a gummy ring, reused at different sizes in cherry (`--scene-2`) and lime (`--scene-3`). Big ones crowd the edges and the right half; only two tiny ones and a few star glints sit in the centre-left, so the headline has cream paper behind it. The sugar grain pattern covers everything, so even a small glass button has dots to bend. Add or move sweets by copying a `<use>` line; keep at least a third of the frame clear.

## Glass

Thick jelly: bevel 34, depth 72, a circular profile and a strong highlight, so edges swell like a gummy. Use it on few, chunky things: the nav, buttons, one card, tiles. Text-heavy cards (a basket, a list of flavours) sit on `--surface`. Everything is round: 32px panels, pill buttons.

## Type

Fredoka at 600 for heads, generous size, normal tracking; Nunito 400 and 700 for body. Prices and weights in Nunito with tabular figures. Never all caps.

## Controls

The primary is a solid cherry pill; secondaries are glass pills. Steppers (minus, count, plus) are glass buttons beside a solid count. Chips are filled `--surface` with a `--line` edge; a selected chip takes the lime as a 2px ring, not a fill. Switch and slider fills take the cherry.

## Motion

Presses use the gel press and may overshoot slightly; added items drop in with a 6px bounce. Gummies in the scene can bob 3px on a slow loop. Under reduced motion there is no bounce and no bobbing, only fades.

## Voice

Cheerful and short, about taste and quantity: flavours, grams, how many in a bag. One exclamation mark per page at most. Avoid "yummy", "delightful", "indulge", "unlock" and "elevate".

## Do-nots

- No rainbow palettes: cherry and lime only, on cream or chocolate.
- No cartoon faces on the sweets, no mascots.
- No glass inside glass; a basket card holds solid rows.
- Do not blur the scene: the jelly look depends on hard disc edges.
- Do not set body text on clear glass over a sweet.
