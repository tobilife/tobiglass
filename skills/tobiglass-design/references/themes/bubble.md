---
name: Bubble
slug: bubble
genre: playful
scheme: light
keywords: soap, bubbles, bath, baby, kids, laundry, cleaning, skincare, beauty, cosmetics, wash, fresh, light, air, airy, playful, party, gentle, natural, hygiene, refill, care
material: soap bubbles drifting over a pale ground: thin iridescent rims, glints, glass with an oil-film edge
headline: Clean, light and a little silly
line: Refillable soap in glass bottles, delivered when you are about to run out.
examples: 13, 64, 46
---

# Bubble

Soap bubbles caught mid-air: dozens of thin rings in every size, each rim shifting from aqua to pink to gold the way a soap film does, a bright glint top left and a faint inner ring. The bubbles are outlines only, so the page stays airy while the frame is full of fine, sharp curves for the glass to bend. The glass itself uses dispersion, so its edge splits into the same oily colours as the rims. In the dark scheme the bubbles float at dusk over a grey plum ground and the glints turn white. It is not a blurred pastel gradient, a bokeh wallpaper or a purple-to-blue glow.

## Tokens

```css
:root {
  --bg: light-dark(oklch(97.5% 0.012 345), oklch(24% 0.028 320));
  --surface: light-dark(oklch(99% 0.006 345 / .84), oklch(28% 0.03 320 / .82));
  --ink: light-dark(oklch(28% 0.03 230), oklch(96% 0.012 330));
  --soft: light-dark(oklch(46% 0.04 230), oklch(81% 0.03 330));
  --line: light-dark(oklch(88% 0.025 345), oklch(39% 0.03 320));
  --accent: light-dark(oklch(52% 0.09 205), oklch(83% 0.1 190));
  --accent-ink: light-dark(oklch(99% 0.006 200), oklch(22% 0.03 230));
  --scene-1: light-dark(oklch(97.5% 0.012 345), oklch(24% 0.028 320));
  --scene-2: light-dark(oklch(64% 0.12 200), oklch(78% 0.13 195));
  --scene-3: light-dark(oklch(64% 0.17 355), oklch(74% 0.16 352));
  --scene-4: light-dark(oklch(76% 0.14 75), oklch(98% 0.015 90));
  --font-display: "Quicksand", ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif;
  --font-body: "Figtree", ui-sans-serif, system-ui, "Segoe UI", sans-serif;
  --radius: 28px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 255 255 / .2), rgb(255 235 250 / .06));
  --glass-bevel: 20; --glass-depth: 30; --glass-ior: 1.33; --glass-blur: 0.3;
  --glass-dispersion: 0.3; --glass-specular: 0.8;
  --glass-shadow: 0 1px 1px rgb(40 30 60 / .08), 0 20px 44px -24px rgb(40 30 60 / .35);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="i" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--scene-2)"/><stop offset=".45" style="stop-color:var(--scene-3)"/><stop offset=".7" style="stop-color:var(--scene-4)"/><stop offset="1" style="stop-color:var(--scene-2)"/></linearGradient><g id="b" style="fill:none"><circle r="100" style="stroke:url(#i)" stroke-width="3" vector-effect="non-scaling-stroke"/><circle r="94" style="stroke:var(--scene-3);opacity:.35" stroke-width="1.2" vector-effect="non-scaling-stroke"/><path d="M-72-38a82 82 0 0 1 38-38" style="stroke:var(--scene-4);stroke-linecap:round" stroke-width="4" vector-effect="non-scaling-stroke"/><circle cx="-18" cy="-80" r="4" style="fill:var(--scene-4)"/><path d="M64 56a84 84 0 0 1-26 22" style="stroke:var(--scene-2)" stroke-width="2" vector-effect="non-scaling-stroke"/></g></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><use href="#b" transform="translate(1250 330) scale(2.4)"/><use href="#b" transform="translate(1500 760) scale(1.7)"/><use href="#b" transform="translate(300 980) scale(1.9)"/><use href="#b" transform="translate(880 120) scale(1.2)"/><use href="#b" transform="translate(60 90) scale(1.1)"/><use href="#b" transform="translate(1020 820) scale(1.1)"/><use href="#b" transform="translate(1580 140) scale(0.9)"/><use href="#b" transform="translate(640 900) scale(0.8)"/><use href="#b" transform="translate(654 517) scale(0.25)"/><use href="#b" transform="translate(350 714) scale(0.15)"/><use href="#b" transform="translate(766 235) scale(0.27)"/><use href="#b" transform="translate(19 193) scale(0.37)"/><use href="#b" transform="translate(30 717) scale(0.58)"/><use href="#b" transform="translate(459 167) scale(0.57)"/><use href="#b" transform="translate(1171 1000) scale(0.33)"/><use href="#b" transform="translate(563 874) scale(0.12)"/><use href="#b" transform="translate(1522 550) scale(0.33)"/><use href="#b" transform="translate(681 811) scale(0.19)"/><use href="#b" transform="translate(561 551) scale(0.23)"/><use href="#b" transform="translate(606 175) scale(0.31)"/><use href="#b" transform="translate(1239 565) scale(0.31)"/><use href="#b" transform="translate(1034 502) scale(0.22)"/><use href="#b" transform="translate(235 159) scale(0.52)"/><use href="#b" transform="translate(461 826) scale(0.31)"/><use href="#b" transform="translate(773 509) scale(0.13)"/><use href="#b" transform="translate(1277 873) scale(0.24)"/><use href="#b" transform="translate(544 862) scale(0.12)"/><use href="#b" transform="translate(789 757) scale(0.19)"/><use href="#b" transform="translate(997 459) scale(0.21)"/><use href="#b" transform="translate(794 560) scale(0.22)"/><use href="#b" transform="translate(598 104) scale(0.25)"/><use href="#b" transform="translate(1106 562) scale(0.25)"/><use href="#b" transform="translate(709 742) scale(0.13)"/><use href="#b" transform="translate(1251 19) scale(0.35)"/></svg>
```

One bubble is defined once (`#b`) and placed with `<use>` at any size; the rims keep a constant 3px stroke however large the bubble is, so they stay crisp. Big bubbles sit at the corners and on the right, where a hero card will be; only small ones drift through the centre-left behind the headline. To add one, copy a `<use>` with a new position and scale, and let them overlap: the crossings are what make the glass shimmer.

## Glass

Soap film: bevel 20, depth 30, index 1.33, dispersion 0.3 so the rim splits into colour, and a bright specular edge. Glass carries the nav, the buttons and one card; product details, prices and any paragraph sit on `--surface`. Corners are round (28px panels, pill buttons) but not circles: a page full of glass circles turns into a bubble game.

## Type

Quicksand at 700 for heads, big and slightly loose (-0.01em); Figtree 400 and 600 for body. Quantities and prices with tabular figures. No outline or bubble-letter type.

## Controls

The primary is a solid aqua pill. Secondaries are glass pills; switches and sliders keep the library's glass thumbs with aqua fills. Chips are `--surface` with a `--line` edge. Never more than one solid aqua thing per screen.

## Motion

Bubbles in the scene may rise a few pixels over twenty seconds (`transform` only), each at its own speed. A press can pop: scale 0.96 and back with the gel press. Under reduced motion the scene is still and presses only change colour.

## Voice

Light and friendly, a small joke allowed, then the facts: what is in it, how much, when it comes. Short sentences. Avoid "magical", "pure bliss", "squeaky clean", "unlock" and "elevate".

## Do-nots

- No filled pastel blobs or blur: bubbles are rims, sharp and thin.
- No purple-to-blue gradients, on the ground or the buttons.
- No glass inside glass; a product card holds solid rows.
- Do not put paragraphs on clear glass over overlapping rims.
- Dispersion stays on bubble glass; do not raise it past 0.35, or text edges smear.
