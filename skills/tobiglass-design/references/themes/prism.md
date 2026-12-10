---
name: Prism
slug: prism
genre: modern-minimal
scheme: light
keywords: optics, prism, light, spectrum, physics, science, lab, research, precision, engineering, developer, api, docs, documentation, analytics, data, infrastructure, saas, b2b, clean, minimal, technical, white
material: a white optical bench under a hairline grid: one beam through a glass prism, five spectral lines, a protractor ring
headline: One input, every answer
line: A query engine that splits one question across every table you own.
examples: 08, 97, 103, 61
---

# Prism

An optics bench on white paper: an 80px hairline grid, a rail with a source block and a prism on its stand, a single graphite beam with a dashed reflection, five hairline colours fanning out of the prism and a graduated protractor ring measuring the angle. The grid, ring and fan are the material: crisp lines at many angles, and the glass itself splits colour at its rim (dispersion), so the page and the glass tell the same story. The accent is a calm spectral cyan, one of the five lines. The dark scheme is the same bench in a blacked-out optics room: anodised near-black, a white beam, brighter lines. It is not a rainbow gradient, a Pink Floyd cover or a holographic foil.

## Tokens

```css
:root {
  --bg: light-dark(oklch(98.5% 0.003 230), oklch(15% 0.005 250));
  --surface: light-dark(oklch(100% 0 0 / .86), oklch(20% 0.006 250 / .86));
  --ink: light-dark(oklch(20% 0.01 240), oklch(96% 0.004 230));
  --soft: light-dark(oklch(44% 0.015 235), oklch(78% 0.01 230));
  --line: light-dark(oklch(85% 0.01 230), oklch(31% 0.008 250));
  --accent: light-dark(oklch(70% 0.12 214), oklch(83% 0.11 208));
  --accent-ink: light-dark(oklch(17% 0.04 230), oklch(19% 0.04 230));
  --scene-1: light-dark(oklch(98.5% 0.003 230), oklch(15% 0.005 250));
  --scene-2: light-dark(oklch(88% 0.012 230), oklch(25% 0.008 250));
  --scene-3: light-dark(oklch(64% 0.17 25), oklch(70% 0.17 25));
  --scene-4: light-dark(oklch(42% 0.01 240), oklch(92% 0.005 230));
  --scene-5: light-dark(oklch(76% 0.15 80), oklch(86% 0.14 85));
  --scene-6: light-dark(oklch(66% 0.15 150), oklch(78% 0.16 148));
  --scene-7: light-dark(oklch(55% 0.15 262), oklch(68% 0.14 262));
  --font-display: "Geist", "Helvetica Neue", Arial, sans-serif;
  --font-body: "Geist", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace;
  --radius: 12px; --radius-small: 8px;
  --glass-tint: light-dark(rgb(255 255 255 / .1), rgb(220 240 255 / .05));
  --glass-bevel: 12; --glass-depth: 26; --glass-ior: 1.6; --glass-blur: 0;
  --glass-dispersion: 0.25; --glass-specular: 0.7;
  --glass-shadow: 0 1px 1px rgb(20 30 40 / .1), 0 18px 36px -20px rgb(20 30 50 / .35);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="g" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0H0V80" fill="none" stroke-width="1" style="stroke:var(--scene-2)"/></pattern></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><rect width="1600" height="1000" style="fill:url(#g)"/><g fill="none" style="stroke:var(--scene-4)"><circle cx="1225" cy="555" r="210" stroke-width="1"/><circle cx="1225" cy="555" r="216" pathLength="360" stroke-width="12" stroke-dasharray=".5 4.5"/><circle cx="1225" cy="555" r="222" pathLength="12" stroke-width="24" stroke-dasharray=".02 .98"/><circle cx="979" cy="570" r="96" pathLength="72" stroke-width="10" stroke-dasharray=".2 .8" style="opacity:.7"/><path d="M-10 860L1130 570" stroke-width="2.4"/><path d="M979 570L560 -10" stroke-width="1.2" stroke-dasharray="8 8" style="opacity:.6"/><path d="M0 905H1600M0 917H1600" stroke-width="1.4"/><path d="M1130 570L1225 555" stroke-width="1.6" style="opacity:.5"/></g><g stroke-width="1.6" style="fill:var(--scene-1);stroke:var(--scene-4)"><rect x="-10" y="840" width="90" height="40" rx="4"/><rect x="990" y="660" width="140" height="18" rx="3"/><rect x="1040" y="678" width="40" height="227"/><path d="M1060 420L1190 660H930z" stroke-width="2" stroke-linejoin="miter" style="fill-opacity:.6"/></g><g fill="none" stroke-width="2.2"><path d="M1225 555L1610 315" style="stroke:var(--scene-3)"/><path d="M1225 555L1610 405" style="stroke:var(--scene-5)"/><path d="M1225 555L1610 495" style="stroke:var(--scene-6)"/><path d="M1225 555L1610 585" style="stroke:var(--accent)"/><path d="M1225 555L1610 675" style="stroke:var(--scene-7)"/></g></svg>
```

The beam enters below the headline and meets the prism right of centre, so the main card sits over the split and the protractor. The grid is one pattern; the ring ticks are dash arrays. Keep the five lines thin and separate: blending them into a gradient kills both the refraction and the idea.

## Glass

Flint glass: bevel 12, depth 26, index 1.6, dispersion 0.25, no frost. This is the one theme where colour fringes are wanted. Glass carries the nav, one card per screen and the buttons; code, tables and paragraphs sit on `--surface` with a 1px `--line` border.

## Type

Geist 600 for heads, tight (-0.035em), Geist 400 for body; Geist Mono for code, numbers and units. Small sizes stay at 14px or more. No uppercase labels.

## Controls

The primary is solid cyan with dark ink, used once. Secondary buttons are glass; tertiary are text links underlined on hover. Switches and sliders fill cyan; segmented controls are glass.

## Motion

The fan may widen by a degree on scroll (`transform` only); reveals fade and rise 6px with a 60ms stagger. Under reduced motion nothing moves. No rainbow shimmer animations.

## Voice

Precise and short, like good docs: verbs first, numbers with units, one claim per sentence. "Runs on your warehouse. Returns in 200 ms." No "unlock", "seamless", "supercharge", "magic".

## Do-nots

- No rainbow or purple-to-blue gradients; spectral colour lives only in the five lines and the glass rim.
- Cyan is the only colour in the interface.
- No glass inside glass; code blocks never on clear glass.
- Do not thicken the grid: hairlines only.
