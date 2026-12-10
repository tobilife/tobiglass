---
name: Gallery
slug: gallery
genre: editorial
scheme: light
keywords: gallery, museum, art, exhibition, artist, portfolio, photography, collection, curator, auction, framing, print, prints, culture, event, opening, tickets, catalogue, collector, studio, show, visit
material: a warm grey gallery wall, black frames with white mats hung at different sizes, picture lights, small wall labels, glass like the glazing over a print
headline: Open late on Thursdays
line: Forty works on paper, hung in three rooms until the end of March.
examples: 51, 117, 101, 114
---

# Gallery

A hang seen straight on: a warm grey wall with a picture rail, black frames at different sizes with white mats, each lit from above by a small picture light, and the little wall labels beside them. The works themselves are drawn as fine line studies (a horizon, rings, a grid, hatching), so the glass has sharp lines and hard frame edges to bend. Oxblood is the single accent, the colour of a sold dot or a velvet rope. It is quiet and well hung; it is not a white-cube void, a carousel of stock paintings or gold baroque frames.

## Tokens

```css
:root {
  --bg: light-dark(oklch(87% 0.01 70), oklch(22% 0.009 55));
  --surface: light-dark(oklch(96.5% 0.006 85 / .9), oklch(26.5% 0.009 55 / .88));
  --ink: light-dark(oklch(21% 0.012 45), oklch(95% 0.01 80));
  --soft: light-dark(oklch(36% 0.014 50), oklch(79% 0.012 75));
  --line: light-dark(oklch(75% 0.012 65), oklch(38% 0.01 55));
  --accent: light-dark(oklch(41% 0.125 22), oklch(52% 0.14 22));
  --accent-ink: light-dark(oklch(97.5% 0.008 60), oklch(98.5% 0.006 60));
  --scene-1: light-dark(oklch(87% 0.01 70), oklch(22% 0.009 55));
  --scene-2: light-dark(oklch(95% 0.025 85), oklch(37% 0.035 75));
  --scene-3: light-dark(oklch(22% 0.01 50), oklch(12% 0.005 50));
  --scene-4: light-dark(oklch(97.5% 0.006 85), oklch(76% 0.02 80));
  --font-display: "Cormorant Garamond", "Iowan Old Style", Garamond, Georgia, serif;
  --font-body: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
  --radius: 4px; --radius-small: 4px;
  --glass-tint: light-dark(rgb(255 253 248 / .2), rgb(30 24 20 / .5));
  --glass-bevel: 9; --glass-depth: 18; --glass-ior: 1.5; --glass-blur: 0; --glass-specular: 1;
  --glass-shadow: 0 2px 3px rgb(30 20 10 / .18), 0 26px 40px -24px rgb(30 20 10 / .5);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="ga-l"><stop offset="0" style="stop-color:var(--scene-2)"/><stop offset="1" style="stop-color:var(--scene-2)" stop-opacity="0"/></radialGradient><pattern id="ga-h" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 4H8" style="stroke:var(--scene-3)" stroke-width="1.2"/></pattern><pattern id="ga-v" href="#ga-h" patternTransform="rotate(90)"/><pattern id="ga-d" href="#ga-h" patternTransform="rotate(-35)"/><pattern id="ga-g" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" style="stroke:var(--scene-3)" stroke-width="1.2"/></pattern></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><g style="fill:url(#ga-l)"><ellipse cx="1100" cy="250" rx="330" ry="300"/><ellipse cx="1465" cy="280" rx="190" ry="190"/><ellipse cx="1240" cy="790" rx="270" ry="170"/><ellipse cx="220" cy="790" rx="190" ry="140"/><ellipse cx="495" cy="820" rx="120" ry="110"/></g><g fill="none" style="stroke:var(--scene-3)"><path stroke-width="2" d="M0 24H1600"/><path stroke-width="1" d="M1100 30L960 150M1100 30L1240 150M1465 30L1390 210M1465 30L1540 210"/></g><path fill="none" style="stroke:var(--scene-2)" stroke-width="3" d="M0 700H1600"/><g style="fill:var(--scene-3)"><rect x="900" y="150" width="400" height="500"/><rect x="1360" y="210" width="210" height="270"/><rect x="1050" y="760" width="380" height="240"/><rect x="100" y="760" width="240" height="180"/><rect x="420" y="790" width="150" height="150"/><rect x="1040" y="118" width="120" height="9" rx="4"/><rect x="1430" y="180" width="70" height="8" rx="4"/></g><g style="fill:var(--scene-4)"><rect x="918" y="168" width="364" height="464"/><rect x="1372" y="222" width="186" height="246"/><rect x="1064" y="774" width="352" height="212"/><rect x="112" y="772" width="216" height="156"/><rect x="430" y="800" width="130" height="130"/><rect x="1316" y="560" width="34" height="24"/><rect x="1372" y="500" width="70" height="34"/><rect x="352" y="884" width="54" height="30"/><rect x="1446" y="900" width="70" height="34"/></g><rect x="968" y="228" width="264" height="344" style="fill:url(#ga-h)"/><rect x="1100" y="810" width="280" height="140" style="fill:url(#ga-d)"/><rect x="146" y="800" width="148" height="100" style="fill:url(#ga-g)"/><rect x="456" y="826" width="78" height="78" style="fill:url(#ga-v)"/><circle cx="1100" cy="330" r="46" style="fill:var(--scene-4)"/><g fill="none" style="stroke:var(--scene-3)" stroke-width="2"><circle cx="1100" cy="330" r="46"/><circle cx="1465" cy="345" r="18"/><circle cx="1465" cy="345" r="38"/><circle cx="1465" cy="345" r="58"/><path d="M968 228h264v344H968zM1100 810h280v140h-280zM1322 566h22m-22 6h16M1380 510h44m-44 8h54m-44 8h30M358 892h36m-36 8h28M1454 910h44m-44 8h54m-54 8h30M1100 127l-20 22M1460 188l-18 20"/></g></svg>
```

The frames hang right of centre and low, and the picture rail and a dado line cross the full width, so the headline sits on an almost bare wall while a glass panel lands on a frame edge or a lined study. Hang a glass card over the big horizon study: the lines inside bend at its rim and the frame edge kinks. Keep the glows soft and the frames hard.

## Glass

Thin and clear, like museum glazing (smoked in dark, so pale text holds over a lit mat): bevel 9, depth 18, index 1.5, no frost, full rim light, no dispersion. Glass carries the nav, one panel per screen (a ticket, a work's detail) and the secondary buttons. Long text, captions and listings sit on `--surface`, set like a wall label. Corners stay at 4px: frames, not pebbles.

## Type

Cormorant Garamond 600 for heads, large, tight (-0.02em), with italics allowed only for titles of works. Instrument Sans 400 and 500 for text, at small sizes like a wall label: artist bold, title italic, medium and year in `--soft`. Dates and prices with tabular figures.

## Controls

The one primary is a solid oxblood rectangle with pale text (book, buy, reserve). Secondary buttons are glass. Inputs are `--surface` with a 1px `--line` frame. Segmented controls pick rooms or dates; switches keep the library's glass thumbs.

## Motion

Slow and few: reveals fade and rise 12px once, 600ms. Picture-light glows may fade in on load. Presses use the gel press. Under reduced motion everything is shown at rest.

## Voice

Calm and informed, like a good wall text: who made it, when, what it is made of, why it is here. Practical details (hours, prices, rooms) stated plainly. No "immersive", "unlock", "curated experience", no exclamation marks.

## Do-nots

- No gold baroque frames, no stock paintings, no velvet textures.
- Oxblood once per screen; a sold dot in a listing counts as that one.
- No pills or blob shapes; corners stay at 4px.
- No glass inside glass; a glass panel holds solid rows.
- Do not hang frames behind the headline; keep that wall bare.
