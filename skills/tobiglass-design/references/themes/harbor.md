---
name: Harbor
slug: harbor
genre: editorial
scheme: light
keywords: sea, sailing, boat, yacht, harbour, harbor, port, marina, coast, coastal, ferry, fishing, nautical, maritime, navy, shipping, logistics, tide, island, regatta, seafood, lighthouse
material: a nautical chart: italic depth soundings, dotted depth lines, buff land, a compass rose edge and a manila rope
headline: Tide tables for the whole coast
line: Depths, berths and the next high water, checked before you cast off.
examples: 68, 71, 101
---

# Harbor

An Admiralty-style chart: white deep water, a pale blue shallow band along buff land, dotted depth lines, a field of small italic soundings, the outer rings of a compass rose cut by the frame and one manila rope across a corner. Navy does the drawing; signal-flag yellow is the one thing to press. The soundings are what the glass bends: dozens of small sharp numbers, so a panel anywhere magnifies a few. At night it is a chart table under a dim lamp: slate-charcoal water, cream soundings, dark olive land, not the day chart inverted. It is not anchors, ship wheels, stripes or a lighthouse illustration.

## Tokens

```css
:root {
  --bg: light-dark(oklch(97% 0.008 230), oklch(20% 0.022 235));
  --surface: light-dark(oklch(99% 0.005 230 / .86), oklch(24% 0.024 235 / .82));
  --ink: light-dark(oklch(26% 0.07 260), oklch(95% 0.02 85));
  --soft: light-dark(oklch(44% 0.06 255), oklch(80% 0.03 80));
  --line: light-dark(oklch(86% 0.025 240), oklch(35% 0.025 235));
  --accent: light-dark(oklch(84% 0.165 95), oklch(87% 0.16 96));
  --accent-ink: light-dark(oklch(25% 0.07 260), oklch(20% 0.03 235));
  --scene-1: light-dark(oklch(97% 0.008 230), oklch(20% 0.022 235));
  --scene-2: light-dark(oklch(89% 0.05 88), oklch(31% 0.035 85));
  --scene-3: light-dark(oklch(36% 0.08 260), oklch(86% 0.035 85));
  --scene-4: light-dark(oklch(90% 0.035 230), oklch(25% 0.03 225));
  --font-display: "Instrument Serif", "Iowan Old Style", "Palatino Linotype", Georgia, serif;
  --font-body: "Instrument Sans", ui-sans-serif, system-ui, "Segoe UI", sans-serif;
  --radius: 14px; --radius-small: 8px;
  --glass-tint: light-dark(rgb(250 252 255 / .2), rgb(255 245 220 / .06));
  --glass-bevel: 16; --glass-depth: 28; --glass-ior: 1.5; --glass-blur: 0.4; --glass-specular: 0.7;
  --glass-shadow: 0 1px 1px rgb(10 20 50 / .1), 0 20px 44px -22px rgb(10 20 50 / .5);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1600" height="1000" style="fill:var(--scene-1)"/><g style="fill:none;stroke:var(--scene-4)" stroke-width="150" stroke-linejoin="round"><path d="M1020-20c10 60 60 70 110 80s60 70 130 66 70-50 130-40 90 40 230 30V-20z"/><path d="M-20 840c70-10 120 20 170 0s90-60 150-40 70 90 120 120 40 60 60 100H-20z"/></g><g style="fill:none;stroke:var(--scene-3)" stroke-width="1.6" stroke-dasharray="2 7" stroke-linecap="round"><path d="M1020-20c10 60 60 70 110 80s60 70 130 66 70-50 130-40 90 40 230 30V-20z" transform="translate(-40 120)"/><path d="M-20 840c70-10 120 20 170 0s90-60 150-40 70 90 120 120 40 60 60 100H-20z" transform="translate(40 -130)"/><path d="M1020-20c10 60 60 70 110 80s60 70 130 66 70-50 130-40 90 40 230 30V-20z" transform="translate(-120 260)" stroke-dasharray="14 6 2 6"/></g><g style="fill:var(--scene-2);stroke:var(--scene-3)" stroke-width="1.6"><path d="M1020-20c10 60 60 70 110 80s60 70 130 66 70-50 130-40 90 40 230 30V-20z"/><path d="M-20 840c70-10 120 20 170 0s90-60 150-40 70 90 120 120 40 60 60 100H-20z"/></g><g style="fill:none;stroke:var(--scene-3)" stroke-width="1.4"><circle cx="1460" cy="910" r="270"/><circle cx="1460" cy="910" r="250" stroke-width="14" stroke-dasharray="1.2 3.163"/><circle cx="1460" cy="910" r="232"/><circle cx="1460" cy="910" r="200" stroke-dasharray="6 6"/><path d="M1460 640v540M1190 910h540M1269 719l382 382M1651 719l-382 382"/><path d="M1460 660l24 226 226 24-226 24M1460 660l-24 226-226 24 226 24" stroke-width="2"/></g><path d="M1453 600h14M1460 600v-18" style="fill:none;stroke:var(--scene-3)" stroke-width="2"/><g style="fill:var(--scene-3);font:italic 18px serif"><text x="850" y="380">18</text><text x="866" y="692">21</text><text x="1083" y="502">17</text><text x="1090" y="657">19<tspan dy="4" font-size="12">9</tspan></text><text x="542" y="224">22</text><text x="1053" y="903">25</text><text x="976" y="295">14</text><text x="1477" y="439">14</text><text x="656" y="225">18<tspan dy="4" font-size="12">2</tspan></text><text x="734" y="612">17<tspan dy="4" font-size="12">8</tspan></text><text x="1171" y="521">15</text><text x="1388" y="297">8<tspan dy="4" font-size="12">2</tspan></text><text x="783" y="93">17</text><text x="1522" y="587">18</text><text x="111" y="767">8</text><text x="231" y="695">11</text><text x="412" y="730">12</text><text x="987" y="737">21</text><text x="337" y="658">11</text><text x="772" y="255">17</text><text x="895" y="536">19</text><text x="1143" y="346">10</text><text x="641" y="456">19</text><text x="1531" y="224">11</text><text x="667" y="367">19</text><text x="703" y="842">17</text><text x="795" y="525">20</text><text x="1153" y="868">25<tspan dy="4" font-size="12">4</tspan></text><text x="780" y="932">19</text><text x="1121" y="740">22</text><text x="1262" y="649">18</text><text x="898" y="859">20</text><text x="1296" y="387">11<tspan dy="4" font-size="12">2</tspan></text><text x="1108" y="244">7</text><text x="801" y="814">18<tspan dy="4" font-size="12">8</tspan></text><text x="457" y="264">21</text><text x="1266" y="241">5</text><text x="110" y="91">26<tspan dy="4" font-size="12">1</tspan></text><text x="81" y="242">22</text><text x="1287" y="501">15</text><text x="738" y="430">20</text><text x="976" y="575">20</text><text x="279" y="274">20</text><text x="452" y="357">18</text><text x="504" y="745">14</text><text x="187" y="241">20</text></g><path d="M-20 690C220 800 440 860 640 1020" style="fill:none;stroke:var(--scene-3)" stroke-width="14" stroke-linecap="round"/><path d="M-20 690C220 800 440 860 640 1020" style="fill:none;stroke:var(--scene-2)" stroke-width="9" stroke-dasharray="7 3"/></svg>
```

Land sits in two corners (top right, bottom left) with its shallow halo and dotted depth lines following the coast; the compass rose is only its outer rings and ticks, cut by the bottom right corner; the rope crosses the bottom left. Soundings fill the open water and thin out at the centre-left so the headline has calm water behind it. Put glass panels on open water, where they magnify soundings.

## Glass

Like the lens of a hand bearing compass: bevel 16, depth 28, index 1.5, a bright rim (specular .7), little blur. Glass carries the nav, the controls and one panel per screen; tide tables, berths and text sit on `--surface`. Corners are 14px on panels and 8px on buttons, like signal flags, not pills.

## Type

Instrument Serif at 400 for heads, large, tight (-0.02em); Instrument Sans 400 and 600 for everything else. Times, depths and coordinates use tabular figures ("06:42", "3.8 m", "50°22′ N"). Italic only for small figures that echo the soundings.

## Controls

The primary is solid flag yellow with navy text and a 1px navy edge in light, so it holds on white water. Segmented controls switch between days or harbours; sliders pick a time with tabular labels. Chips are outlined in `--line` on `--surface`. Switch and checkbox fills take the yellow with a navy mark.

## Motion

Almost still: a tide graph can draw once. Reveals fade with a 10px rise. Under reduced motion nothing sways or draws.

## Voice

A harbour master's notice: times, depths, berths and what to do, in short exact sentences. Nautical words where they are the right words (berth, slack water, chart datum), never as decoration. Avoid "set sail on", "anchor your", "navigate your journey" and "unlock".

## Do-nots

- No anchors, ship wheels, life rings or sailor stripes.
- One yellow element per screen; yellow never as text on white.
- Do not put soundings behind body text: text goes on `--surface`.
- No glass inside glass.
- No sea-blue gradient backgrounds: the chart is white water and lines.
