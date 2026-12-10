---
name: Lagoon
slug: lagoon
genre: atmospheric
scheme: dark
keywords: water, ocean, sea, swim, dive, travel, resort, island, calm, wellness, spa, sleep, meditation, breath, audio, podcast, music, ambient
material: deep teal water seen from above, slow caustic light lines, one coral signal, rounded glass like wet pebbles
headline: Still water, clear head
line: Ten quiet minutes a day, guided by sound and nothing else.
examples: 12, 31, 66
---

# Lagoon

Looking down into clear water: a deep teal ground crossed by the bright, wobbling lines that sunlight draws on a pool floor, a few pale stones, and glass with the soft, thick edge of a wet pebble. The caustic lines are the point: they are fine and bright, so the glass has something to bend. One coral colour marks the single thing to do. It is calm because almost nothing moves and nothing is sharp; it is not a beach photo, a wave icon or a blue gradient.

## Tokens

```css
:root {
  --bg: light-dark(oklch(93% 0.03 200), oklch(24% 0.05 215));
  --surface: light-dark(oklch(97% 0.015 200 / .78), oklch(30% 0.05 215 / .72));
  --ink: light-dark(oklch(25% 0.04 220), oklch(96% 0.015 200));
  --soft: light-dark(oklch(42% 0.04 215), oklch(80% 0.03 205));
  --line: light-dark(oklch(82% 0.03 205), oklch(40% 0.04 215));
  --accent: light-dark(oklch(62% 0.17 30), oklch(74% 0.15 32));
  --accent-ink: light-dark(oklch(99% 0.01 40), oklch(22% 0.05 30));
  --scene-1: light-dark(oklch(85% 0.06 195), oklch(30% 0.07 210));
  --scene-2: light-dark(oklch(99% 0.02 190), oklch(88% 0.07 185));
  --scene-3: light-dark(oklch(76% 0.07 200), oklch(40% 0.08 205));
  --font-display: "Fraunces", "Iowan Old Style", Georgia, serif;
  --font-body: "Inter", ui-sans-serif, system-ui, sans-serif;
  --radius: 30px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 255 255 / .22), rgb(190 240 240 / .08));
  --glass-bevel: 22; --glass-depth: 34; --glass-ior: 1.33; --glass-blur: 0.5;
  --glass-shadow: 0 1px 1px rgb(0 30 40 / .12), 0 24px 48px -20px rgb(0 30 40 / .45);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1600" height="1000" style="fill:var(--scene-1)"/><g style="fill:var(--scene-3)"><ellipse cx="1260" cy="760" rx="150" ry="95"/><ellipse cx="1420" cy="640" rx="80" ry="55"/><ellipse cx="240" cy="230" rx="110" ry="70"/></g><g fill="none" stroke-linecap="round" style="stroke:var(--scene-2)" stroke-width="3"><path d="M-20 120c120-40 210 60 330 10s190-70 320 0 250 30 370-20 230 10 340 40 210-20 300-10"/><path d="M-20 300c140 30 220-70 360-20s200 80 330 20 250-60 380-10 220 40 330 0 170-30 240 0"/><path d="M-20 470c110-50 240 40 350 0s230-60 340 10 220 40 360-20 260-20 360 30 120 0 190-20"/><path d="M-20 650c150 40 230-60 370-10s190 70 320 10 240-50 370 0 230 50 340 0 150-30 220-10"/><path d="M-20 830c120-30 240 50 360 10s210-60 330 0 230 40 350-10 250-30 360 20 140 10 200 0"/><path d="M200 -20c-40 120 60 220 10 340s-70 200 0 330 30 230-10 370"/><path d="M760 -20c40 130-60 210-10 350s70 210 0 340-30 220 20 360"/><path d="M1300 -20c-50 120 50 230 0 350s-60 190 10 320 20 240-20 370"/></g></svg>
```

The caustic net is the material: thin bright lines on a dark teal floor, loose enough that a glass card always sits over a few of them. Keep the stones to the edges. In the light theme the floor is pale and the lines are white, so they read as shimmer, not as a drawing.

## Glass

Thick and soft: bevel 22, depth 34, index 1.33 (water). Glass carries the nav pill, one panel per screen and the controls; long text sits on `--surface`, never on clear glass over the lines. Buttons are pills; panels round to 30px. No dispersion: colour fringes would read as oil on water.

## Type

Fraunces at 500 for heads, tight (-0.02em), one size step bigger than feels safe; Inter 400 and 500 for everything else. Numbers in Inter with tabular figures. Never italic heads.

## Controls

The one primary is a solid coral pill; everything else is glass. Switches and sliders keep the library's glass thumbs. Chips are outlined in `--line` on `--surface`.

## Motion

The lines may drift by a few pixels over twenty seconds (`transform` only) and stop under reduced motion. Reveals rise 12px and fade once. Presses use the gel press.

## Voice

Slow and plain: short sentences, present tense, the time something takes and what it feels like. No exclamation marks, no "unlock", no "journey".

## Do-nots

- No wave icons, no beach or sunset photos, no blue-to-purple gradients.
- Never more than one coral element per screen.
- No glass inside glass; a glass card holds solid rows, not more glass.
- Do not blur the scene: the glass needs the lines sharp.
