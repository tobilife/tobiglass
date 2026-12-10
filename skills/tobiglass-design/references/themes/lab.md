---
name: Lab
slug: lab
genre: modern-minimal
scheme: light
keywords: lab, laboratory, science, biotech, health, medical, clinic, diagnostics, test, testing, sample, research, data, metrics, monitor, status, analytics, precise, clean, pharma, chemistry, experiment
material: graph paper on a cool white bench, a 96-well plate, graduated pipettes with a mint sample, rounded glass like a slide cover
headline: Results you can repeat
line: Every sample logged, measured twice and ready to compare by the afternoon.
examples: 79, 137, 144, 56
---

# Lab

A clean bench seen from above: millimetre graph paper, ruler ticks along the edges, a 96-well plate with a few wells filled, a graduated pipette holding a mint sample, a petri dish with colonies, an absorbance trace. Everything is small, round-cornered and evenly spaced, so the glass always has rings, ticks and grid lines to bend. Mint is the signal: it marks the sample and the one action. It is clinical and calm; it is not a hospital stock photo, a DNA helix or a green-on-black terminal.

## Tokens

```css
:root {
  --bg: light-dark(oklch(97.2% 0.006 200), oklch(22% 0.022 245));
  --surface: light-dark(oklch(99.5% 0.003 200 / .86), oklch(26.5% 0.024 245 / .84));
  --ink: light-dark(oklch(24% 0.02 230), oklch(96% 0.008 200));
  --soft: light-dark(oklch(45% 0.02 225), oklch(79% 0.015 210));
  --line: light-dark(oklch(86% 0.015 210), oklch(38% 0.024 242));
  --accent: light-dark(oklch(80% 0.14 165), oklch(84% 0.15 163));
  --accent-ink: light-dark(oklch(26% 0.05 170), oklch(22% 0.04 170));
  --scene-1: light-dark(oklch(97.2% 0.006 200), oklch(22% 0.022 245));
  --scene-2: light-dark(oklch(90.5% 0.02 195), oklch(30% 0.028 242));
  --scene-3: light-dark(oklch(58% 0.03 220), oklch(70% 0.03 200));
  --scene-4: light-dark(oklch(82% 0.14 165), oklch(76% 0.15 163));
  --font-display: "Manrope", ui-sans-serif, system-ui, sans-serif;
  --font-body: "Manrope", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
  --radius: 18px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(250 255 254 / .24), rgb(30 44 52 / .26));
  --glass-bevel: 14; --glass-depth: 26; --glass-ior: 1.45; --glass-blur: 0.2; --glass-specular: .7;
  --glass-shadow: 0 1px 2px rgb(20 50 60 / .1), 0 18px 36px -18px rgb(20 50 60 / .32);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="lb-m" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" style="stroke:var(--scene-2)" stroke-width=".8"/></pattern><pattern id="lb-M" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" style="stroke:var(--scene-2)" stroke-width="2"/></pattern><pattern id="lb-t" width="50" height="30" patternUnits="userSpaceOnUse"><path d="M0 0v26M10 0v10M20 0v10M25 0v16M30 0v10M40 0v10" style="stroke:var(--scene-3)" stroke-width="1.5"/></pattern><pattern id="lb-v" href="#lb-t" patternTransform="rotate(-90)"/><pattern id="lb-w" x="976" y="206" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="18" cy="18" r="12.5" fill="none" style="stroke:var(--scene-3)" stroke-width="1.5"/></pattern></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><rect width="1600" height="1000" style="fill:url(#lb-m)"/><rect width="1600" height="1000" style="fill:url(#lb-M)"/><rect width="1600" height="30" style="fill:url(#lb-t)"/><rect width="30" height="1000" style="fill:url(#lb-v)"/><g style="fill:var(--scene-1);stroke:var(--scene-3)" stroke-width="2"><rect x="940" y="170" width="504" height="360" rx="26"/><rect x="90" y="820" width="640" height="40" rx="20"/><circle cx="1330" cy="790" r="140"/><circle cx="1330" cy="790" r="127"/></g><rect x="976" y="206" width="432" height="288" style="fill:url(#lb-w)"/><g style="fill:var(--scene-4)"><circle cx="1066" cy="260" r="10"/><circle cx="1102" cy="260" r="10"/><circle cx="1138" cy="260" r="10"/><circle cx="1246" cy="368" r="10"/><circle cx="1282" cy="368" r="10"/><circle cx="1030" cy="440" r="10"/><circle cx="1354" cy="296" r="10"/><rect x="98" y="828" width="300" height="24" rx="12"/></g><rect x="150" y="820" width="500" height="18" style="fill:url(#lb-t)"/><g fill="none" style="stroke:var(--scene-3)" stroke-linecap="round"><path stroke-width="2" d="M730 830l110 10-110 10M480 190h430M480 190V60M480 120h-8M480 60h-8M580 190v8M680 190v8M780 190v8M880 190v8M484 186c40 0 60-4 80-24s28-92 50-92 28 84 50 100 48 10 86 10 54-40 78-40 36 44 74 44"/><path stroke-width="12" d="M1270 740h0M1384 760h0M1300 850h0M1360 820h0M1250 800h0"/><path stroke-width="7" d="M1300 700h0M1410 720h0M1236 760h0M1402 840h0M1340 880h0M1318 760h0M1280 900h0"/><path stroke-width="1.5" d="M1330 650v-30M1330 930v30M1190 790h-30M1470 790h30"/></g><g style="fill:var(--scene-3);font:13px var(--font-mono,monospace)"><text x="944" y="158">plate 04 / 96</text><text x="760" y="872">10 ml</text><text x="1210" y="984">dish B, 37 °C, 18 h</text><text x="490" y="54">A 450 nm</text></g></svg>
```

Graph paper covers the whole frame, so even an empty corner has a 10px grid for the glass to kink; the plate, dish and pipette sit right and low, away from the headline. Put the main glass panel over the well plate: the rings bend into lenses at the rim. Keep the mint wells few; they double as the signal colour.

## Glass

Clean and slightly thick, like a slide cover on a sample: bevel 14, depth 26, index 1.45, a breath of frost (0.2), no dispersion. Glass carries the nav, one panel and the secondary buttons. Readouts, tables and long notes sit on `--surface` cards with a hairline `--line` border. Panels round to 18px; buttons and chips are full capsules, like pipette ends.

## Type

Manrope 600 for heads at -0.02em, 400 and 500 for text. Every measured value (concentrations, times, counts, IDs) in JetBrains Mono with tabular figures, units in `--soft`. Small labels are lowercase, set beside the value, not above it.

## Controls

The primary is a solid mint capsule with dark ink: the only mint control on screen. Secondary buttons are glass capsules. Inputs show their unit inside on the right in mono. Sliders read like a pipette: rail in `--line`, fill in mint, a value label in mono. Segmented controls pick units and ranges.

## Motion

Values count up once with `data-count`; charts draw left to right in 500ms. No looping animation on the scene. Under reduced motion numbers appear final and charts are static.

## Voice

Plain and exact, like a good lab notebook: what was measured, how, and when it will be ready. Numbers with units, no hedging adjectives. Avoid "revolutionary", "cutting-edge", "unlock", "seamless".

## Do-nots

- No DNA helices, molecule balls, stethoscopes or stock photos of gloves.
- No green-on-black terminal look; dark is a quiet blue slate, not a hacker screen.
- Never more than one mint control per screen; mint in the scene stays in a few wells.
- No glass inside glass; a glass panel holds solid rows.
- Do not hide the graph paper; it is what the glass bends.
