---
name: Swiss
slug: swiss
genre: modern-minimal
scheme: light
keywords: swiss, grid, typography, poster, design, studio, agency, portfolio, catalogue, archive, index, directory, list, table, data, report, editorial, magazine, numbers, schedule, timetable, festival, program
material: a Swiss poster on off-white stock: a strict module grid, hairline rules, register crosses, huge grey numerals, one red square
headline: Everything in its place
line: A clear grid, plain words and the numbers that matter, nothing else.
examples: 77, 143, 15, 41
---

# Swiss

A Swiss poster laid flat: twelve columns and square modules drawn in hairlines, a small cross at every module corner, two heavy rules, and huge numerals in pale grey that run off the edge as texture. One red square sits in a module low on the right, and red marks the one action. The glass lies on the grid like a loupe: square-cornered and thin, so every hairline it crosses visibly jumps. It is strict and calm; it is not a brutalist mess, a bento of rounded cards or a red-and-black shout.

## Tokens

```css
:root {
  --bg: light-dark(oklch(96.4% 0.004 95), oklch(20% 0.004 80));
  --surface: light-dark(oklch(99.3% 0.002 95 / .9), oklch(23.5% 0.004 80 / .88));
  --ink: light-dark(oklch(17% 0.005 90), oklch(96% 0.004 95));
  --soft: light-dark(oklch(40% 0.005 90), oklch(76% 0.004 90));
  --line: light-dark(oklch(80% 0.005 90), oklch(36% 0.004 85));
  --accent: light-dark(oklch(56% 0.215 29), oklch(65% 0.21 31));
  --accent-ink: light-dark(oklch(99.5% 0 0), oklch(15% 0.01 30));
  --scene-1: light-dark(oklch(96.4% 0.004 95), oklch(20% 0.004 80));
  --scene-2: light-dark(oklch(79% 0.005 90), oklch(35% 0.004 85));
  --scene-3: light-dark(oklch(88.5% 0.004 90), oklch(27.5% 0.004 82));
  --scene-4: light-dark(oklch(17% 0.005 90), oklch(88% 0.004 90));
  --font-display: "Inter Tight", "Helvetica Neue", Helvetica, Arial, sans-serif;
  --font-body: "Inter Tight", "Helvetica Neue", Helvetica, Arial, sans-serif;
  --radius: 2px; --radius-small: 2px;
  --glass-tint: light-dark(rgb(255 255 252 / .16), rgb(40 40 38 / .2));
  --glass-bevel: 8; --glass-depth: 20; --glass-ior: 1.5; --glass-blur: 0; --glass-specular: .45;
  --glass-shadow: 0 1px 0 rgb(0 0 0 / .14), 0 10px 24px -14px rgb(0 0 0 / .35);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="ix-c" x="20" width="120" height="1000" patternUnits="userSpaceOnUse"><path d="M60 0V1000" style="stroke:var(--scene-2)"/></pattern><pattern id="ix-r" y="20" width="1600" height="120" patternUnits="userSpaceOnUse"><path d="M0 60H1600" style="stroke:var(--scene-2)"/></pattern><pattern id="ix-x" x="20" y="20" width="120" height="120" patternUnits="userSpaceOnUse"><path d="M60 52v16M52 60h16" style="stroke:var(--scene-4)" stroke-width="1.5"/></pattern><pattern id="ix-b" width="1600" height="20" patternUnits="userSpaceOnUse"><path d="M0 10H1600" style="stroke:var(--scene-2)" stroke-width=".6"/></pattern></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><rect x="800" width="800" height="1000" style="fill:url(#ix-b)"/><g style="fill:var(--scene-3);font:700 820px/1 var(--font-display,sans-serif);letter-spacing:-30px"><text x="860" y="860">24</text><text x="40" y="1210" style="font-size:440px">03</text></g><rect width="1600" height="1000" style="fill:url(#ix-c)"/><rect width="1600" height="1000" style="fill:url(#ix-r)"/><rect width="1600" height="1000" style="fill:url(#ix-x)"/><g style="fill:var(--scene-4)"><rect x="80" y="196" width="1440" height="4"/><rect x="800" y="676" width="720" height="4"/></g><rect x="1400" y="800" width="120" height="120" style="fill:var(--accent)"/><g style="fill:var(--scene-4);font:500 14px var(--font-body,sans-serif)"><text x="80" y="230">01</text><text x="200" y="230">02</text><text x="320" y="230">03</text><text x="440" y="230">04</text><text x="560" y="230">05</text><text x="680" y="230">06</text><text x="800" y="230">07</text><text x="920" y="230">08</text><text x="1040" y="230">09</text><text x="1160" y="230">10</text><text x="1280" y="230">11</text><text x="1400" y="230">12</text><text x="800" y="710">Programme</text><text x="1040" y="710">Location</text><text x="1280" y="710">Date</text><text x="800" y="740">Lectures and</text><text x="800" y="758">open studios</text><text x="1040" y="740">Hall 2, level 3</text><text x="1280" y="740">10.12–24.12</text></g></svg>
```

The grid runs edge to edge, so any glass placed anywhere sits on hairlines and register crosses; the right half adds a fine baseline grid and a huge numeral whose edges bend at a glass rim. Keep the left half to columns and crosses so the headline owns it. Align real content to the same 120px modules and the page and the scene line up.

## Glass

Thin, flat and square: bevel 8, depth 20, index 1.5, no frost, no dispersion, corners at 2px. Glass carries the nav bar and one panel per screen, and secondary buttons. Lists, tables and body text sit on `--surface` with hairline `--line` rules between rows. Never round anything beyond 2px.

## Type

Inter Tight 700 for heads at -0.035em, set big and flush left with a ragged right; 400 and 500 for text. Numbers are the texture: large tabular figures for counts, dates and prices, small figures for indices (01, 02). Sentence case only, no tracked capitals. Text aligns to the column grid, not to the centre.

## Controls

The one primary is a solid red rectangle with white text: the only red besides the corner square. Secondary buttons are glass rectangles. Inputs are a bottom hairline and a small label; segmented controls are joined rectangles. Switches and sliders keep the library's glass thumbs on a square-ended rail.

## Motion

Almost none. Rows may reveal with a 40ms stagger, 6px, once. Numbers count up once with `data-count`. Presses use the gel press. Under reduced motion everything is static.

## Voice

Short, declarative, numbered when it helps: fact, then the figure. No adjectives where a number works. No "unlock", "elevate", "seamless", no questions as headlines, no exclamation marks.

## Do-nots

- No rounded cards, pills or soft blobs: corners stay at 2px.
- Red only twice per screen: the corner square and the one action.
- No centred layouts; flush left on the module grid.
- No glass inside glass; a glass panel holds solid rows.
- Do not drop the hairlines in dark; they carry the bend.
