---
name: Studio
slug: studio
genre: atmospheric
scheme: dark
keywords: product, studio, photography, photo, camera, shop, store, ecommerce, launch, hardware, device, gadget, headphones, speaker, design object, furniture, catalogue, portfolio, agency, showroom, review
material: a product photo studio: a seamless paper sweep, long rounded softbox reflections, light stands, one strip of red tape
headline: Built to be looked at
line: Over-ear headphones in machined aluminium, tuned for forty hours of listening.
examples: 42, 103, 41, 134
---

# Studio

The set before the shot: a seamless paper sweep curving from wall to floor, long rounded softboxes and strip lights, their reflections on a glossy floor, light stands drawn in thin lines and a cross of red gaffer tape marking where the product goes. The light bars are the material: hard-edged, rounded, high contrast, exactly what makes glass look like glass in product photography. At night the studio is dark with white light bars; by day it is a white cyclorama with black flags, the cards photographers use to draw dark lines into glossy objects. Neutral grey throughout, one red. It is not a gradient spotlight, a bokeh blur or a fake 3D product render.

## Tokens

```css
:root {
  --bg: light-dark(oklch(95% 0.002 260), oklch(21% 0.003 260));
  --surface: light-dark(oklch(99% 0 0 / .86), oklch(25% 0.003 260 / .84));
  --ink: light-dark(oklch(20% 0.004 260), oklch(96% 0 0));
  --soft: light-dark(oklch(42% 0.004 260), oklch(78% 0.004 260));
  --line: light-dark(oklch(85% 0.003 260), oklch(36% 0.004 260));
  --accent: light-dark(oklch(55% 0.21 27), oklch(66% 0.2 27));
  --accent-ink: light-dark(oklch(99% 0 0), oklch(16% 0.02 27));
  --scene-1: light-dark(oklch(94% 0.002 260), oklch(20% 0.003 260));
  --scene-2: light-dark(oklch(88% 0.003 260), oklch(27% 0.003 260));
  --scene-3: light-dark(oklch(24% 0.004 260), oklch(97% 0 0));
  --scene-4: light-dark(oklch(62% 0.004 260), oklch(48% 0.004 260));
  --font-display: "Archivo", "Helvetica Neue", Arial, sans-serif;
  --font-body: "Hanken Grotesk", ui-sans-serif, system-ui, sans-serif;
  --radius: 22px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 255 255 / .22), rgb(255 255 255 / .05));
  --glass-bevel: 16; --glass-depth: 30; --glass-ior: 1.5; --glass-blur: 0;
  --glass-specular: 0.8;
  --glass-shadow: 0 1px 1px rgb(0 0 0 / .18), 0 30px 50px -26px rgb(0 0 0 / .55);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1600" height="1000" style="fill:var(--scene-1)"/><path d="M-10 700C300 680 700 660 1000 650S1400 640 1610 640V1010H-10z" style="fill:var(--scene-2)"/><g style="fill:var(--scene-3)"><rect x="1190" y="180" width="110" height="460" rx="16"/><rect x="1390" y="160" width="64" height="500" rx="32"/><rect x="640" y="170" width="460" height="36" rx="18"/><rect x="60" y="800" width="320" height="26" rx="13"/><rect x="1500" y="170" width="22" height="450" rx="11"/></g><g style="fill:var(--scene-3);opacity:.22"><rect x="1190" y="690" width="110" height="200" rx="16"/><rect x="1390" y="690" width="64" height="240" rx="32"/><rect x="640" y="880" width="460" height="20" rx="10"/></g><path d="M1196 180V640M1209 180V640M1222 180V640M1235 180V640M1248 180V640M1261 180V640M1274 180V640M1287 180V640M1190 193H1300M1190 206H1300M1190 219H1300M1190 232H1300M1190 245H1300M1190 258H1300M1190 271H1300M1190 284H1300M1190 297H1300M1190 310H1300M1190 323H1300M1190 336H1300M1190 349H1300M1190 362H1300M1190 375H1300M1190 388H1300M1190 401H1300M1190 414H1300M1190 427H1300M1190 440H1300M1190 453H1300M1190 466H1300M1190 479H1300M1190 492H1300M1190 505H1300M1190 518H1300M1190 531H1300M1190 544H1300M1190 557H1300M1190 570H1300M1190 583H1300M1190 596H1300M1190 609H1300M1190 622H1300M1190 635H1300" fill="none" stroke-width="1.6" style="stroke:var(--scene-1);opacity:.55"/><g fill="none" stroke-width="1.5" style="stroke:var(--scene-4)"><path d="M1080 230V860M1080 860l-60 80M1080 860l60 80M1080 860v100M1080 260h110M960 600V880M960 880l-40 60M960 880l40 60M220 826V940M220 940l-40 50M220 940l40 50"/><path d="M-10 700C300 680 700 660 1000 650S1400 640 1610 640" stroke-width="1"/><path d="M0 780H1600M0 840H1600M0 920H1600" stroke-width=".8" stroke-dasharray="2 14" /></g><path d="M840 810h40M860 790v40M1360 860h30M1375 845v30" fill="none" stroke-width="5" style="stroke:var(--accent)"/></svg>
```

The bars stand to the right and along the top, with fainter reflections below the sweep line; one softbox has an egg-crate grid. The left side keeps only a thin strip light and stand lines, so the headline sits on plain paper. The red tape marks are the only colour. Put the product image, if there is one, on the tape mark.

## Glass

Glossy and clear, like a product shot: bevel 16, depth 30, index 1.5, no frost, a strong rim (0.8). Glass carries the nav, the buy panel and the controls. Specs, reviews and prices sit on `--surface`. A glass card over a light bar is the hero moment: place one there on purpose.

## Type

Archivo at 600 for heads, tight (-0.03em), big; Hanken Grotesk 400/500 for body. Prices and specs with tabular figures. No uppercase labels; names of colours and sizes in sentence case.

## Controls

The one red element is the buy button: solid, pill-shaped. Colour and size pickers are glass segmented controls; quantity is a glass stepper. Switches fill red only when they matter to the purchase; otherwise they use `--ink`.

## Motion

Product images may tilt a few degrees with `data-tilt`; reveals scale from 0.98 and fade once. Under reduced motion nothing tilts. No auto-playing carousels.

## Voice

Specific and calm, like a good spec sheet with a point of view: material, weight, hours, one honest sentence about how it feels. No "game-changing", "seamless", "elevate your", "next level".

## Do-nots

- No spotlight gradients, bokeh or lens flares.
- Red only on the tape marks and one button per screen.
- No glass inside glass; spec tables on solid surface.
- Do not blur the light bars; their hard edges are the effect.
