# Using glass well

tobiglass bends the live backdrop through a displacement filter: real refraction in Chromium, a frosted fallback in Safari and Firefox. Design for both: the frosted version must still read.

## What to make glass

- **Yes:** the nav bar or pill, one hero panel or object, controls (buttons, switches, sliders, segmented, checkboxes), a dialog, a floating toolbar, icon tiles, a dock.
- **Rarely:** cards in a grid (pick one to be glass, the rest solid), table containers, sidebars.
- **No:** long text containers over a busy scene, list rows that scroll by the dozen, glass inside glass, anything over a flat colour.

## The scene

The glass shows what is behind it, so the backdrop is half the design.

- Fine, sharp, high-contrast detail across the whole frame: lines, edges, grids, small shapes. A refracting rim needs an edge to bend.
- Large calm areas behind the headline and long text; detail where glass sits.
- Inline SVG, coloured by tokens (`style="fill:var(--scene-1)"`), `preserveAspectRatio="xMidYMid slice"`, `position: fixed` behind the content.
- Pale in the light theme, deep in the dark one; both designed.
- Photographs work too when they have edges; blurred photos and gradient blobs do not.

## Settings

| Property | Calm | Default | Loud |
| --- | --- | --- | --- |
| `--glass-bevel` | 10 | 16 | 28 |
| `--glass-depth` | 12 | 24 | 48 |
| `--glass-ior` | 1.2 | 1.5 | 1.8 |
| `--glass-blur` | 0 | 0.5 | 4 |
| `--glass-dispersion` | 0 | 0 | 0.3 |
| `--glass-specular` | 0.3 | 0.6 | 0.9 |

Small controls want a small bevel (8 to 12); a large panel wants a wide one (20 to 30). Dispersion splits colour at the rim: lovely on a light scene with dark lines, noisy on a busy dark one. Tint (`--glass-tint`) sets how much the glass reads as a surface: raise it under text.

## Cost

Each glass surface is one extra GPU pass per frame, in proportion to its area. The library keeps this bounded: glass far from the screen drops its filter, a screen-area budget (1.5 screens by default) serves small surfaces first, an open dialog or popover always comes first, and the budget drops when frames run late. Still: a few large surfaces and glass controls beat dozens of glass cards. Never show many live glass pages at once (a gallery of iframes): show pictures and open one live preview.

## Accessibility

The library turns glass solid under `prefers-reduced-transparency` and in forced colours, and keeps native semantics on its controls. You still owe contrast: check text against the brightest part of the scene behind it, in both themes.
