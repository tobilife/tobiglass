---
name: Obsidian
slug: obsidian
genre: atmospheric
scheme: dark
keywords: obsidian, black, volcanic, stone, glass, luxury, jewelry, watch, premium, fashion, security, vault, crypto, wallet, private, exclusive, launch, product, sharp, minimal dark, mineral
material: a slab of black volcanic glass, knapped into flat facets with curved ripple marks, one hairline of molten orange
headline: Cut from one dark stone
line: A wallet with nothing to scratch, nothing to fade, nothing to say.
examples: 07, 103, 110, 104
---

# Obsidian

Black volcanic glass after it has been knapped: flat facets that each catch the light a little differently, hard straight ridges where they meet, and the curved ripple lines of a conchoidal fracture fanning out from the strike points. Everything is sharp: small radii, a thin bevel, a bright rim. One molten crack in the lower right is the only colour, and the accent repeats it. The light scheme is the same stone ground thin and held to daylight: smoke grey facets with graphite ridges. It is not a black marble texture, a gold-on-black luxury cliché or a glossy gradient.

## Tokens

```css
:root {
  --bg: light-dark(oklch(93% 0.006 260), oklch(15% 0.008 270));
  --surface: light-dark(oklch(98% 0.004 260 / .86), oklch(19% 0.01 270 / .82));
  --ink: light-dark(oklch(18% 0.01 270), oklch(95% 0.005 270));
  --soft: light-dark(oklch(40% 0.012 265), oklch(76% 0.01 270));
  --line: light-dark(oklch(80% 0.01 265), oklch(33% 0.012 268));
  --accent: light-dark(oklch(54% 0.18 42), oklch(73% 0.17 52));
  --accent-ink: light-dark(oklch(99% 0.005 60), oklch(17% 0.03 40));
  --scene-1: light-dark(oklch(92% 0.006 260), oklch(13% 0.01 270));
  --scene-2: light-dark(oklch(87% 0.009 260), oklch(18% 0.012 265));
  --scene-3: light-dark(oklch(81% 0.012 258), oklch(28% 0.018 258));
  --scene-4: light-dark(oklch(34% 0.015 265), oklch(72% 0.02 250));
  --font-display: "Syne", "Avenir Next", "Segoe UI", sans-serif;
  --font-body: "Manrope", ui-sans-serif, system-ui, sans-serif;
  --radius: 8px; --radius-small: 6px;
  --glass-tint: light-dark(rgb(250 250 255 / .28), rgb(20 20 28 / .28));
  --glass-bevel: 7; --glass-depth: 22; --glass-ior: 1.49; --glass-blur: 0;
  --glass-profile: lip; --glass-specular: 0.9;
  --glass-shadow: 0 0 0 1px rgb(255 255 255 / .06), 0 22px 40px -22px rgb(0 0 0 / .7);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="1600" height="1000" style="fill:var(--scene-1)"/><path d="M-20 -20L202 -20 -20 204zM202 -20L215 193 -20 204zM202 -20L404 -20 397 248zM202 -20L397 248 215 193zM404 -20L615 -20 589 224zM404 -20L589 224 397 248zM813 -20L825 153 589 224zM1049 -20L1205 -20 1185 183zM-20 204L189 448 -20 411zM397 248L443 438 189 448zM397 248L589 224 574 417zM397 248L574 417 443 438zM825 153L765 338 574 417zM955 169L1185 183 1034 467zM1185 183L1412 148 1172 351zM1412 148L1434 379 1172 351zM-20 411L189 448 248 550zM189 448L443 438 449 645zM189 448L449 645 248 550zM443 438L574 417 449 645zM574 417L584 534 449 645zM574 417L765 338 584 534zM765 338L1034 467 1000 604zM765 338L1000 604 741 648zM1034 467L1172 351 1168 600zM1034 467L1168 600 1000 604zM1172 351L1434 379 1168 600zM1434 379L1620 407 1433 542zM1620 407L1620 620 1433 542zM449 645L468 790 192 819zM449 645L584 534 468 790zM741 648L1000 604 989 836zM1168 600L1172 808 989 836zM1168 600L1433 542 1172 808zM468 790L418 1020 147 1020zM595 779L748 1020 617 1020zM989 836L982 1020 748 1020zM1172 808L1183 1020 982 1020zM1172 808L1379 848 1461 1020zM1172 808L1461 1020 1183 1020zM1379 848L1620 752 1461 1020zM1620 752L1620 1020 1461 1020z" style="fill:var(--scene-2)"/><path d="M615 -20L813 -20 589 224zM813 -20L1049 -20 825 153zM1049 -20L955 169 825 153zM1049 -20L1185 183 955 169zM1205 -20L1341 -20 1185 183zM1341 -20L1412 148 1185 183zM1341 -20L1620 -20 1620 214zM1341 -20L1620 214 1412 148zM589 224L825 153 574 417zM825 153L955 169 1034 467zM825 153L1034 467 765 338zM1185 183L1172 351 1034 467zM1412 148L1620 214 1434 379zM1620 214L1620 407 1434 379zM1434 379L1433 542 1168 600zM741 648L989 836 737 833zM1433 542L1379 848 1172 808zM1433 542L1620 620 1379 848zM1620 620L1620 752 1379 848zM989 836L1172 808 982 1020z" style="fill:var(--scene-3)"/><path d="M202 -20L397 248M404 -20L589 224M955 169L1172 351M1185 183L1034 467M1620 214L1434 379M1172 351L1000 604M1620 407L1433 542M1168 600L989 836M1168 600L1379 848M1433 542L1620 752M1620 620L1379 848M192 819L418 1020M468 790L617 1020M595 779L418 1020M989 836L748 1020M989 836L1183 1020M1172 808L1461 1020M1379 848L1183 1020M1379 848L1620 1020" fill="none" stroke-width="1.5" style="stroke:var(--scene-4)"/><path d="M1591 140A140 140 0 0 1 1460 9M1589 174A174 174 0 0 1 1426 11M1587 208A208 208 0 0 1 1392 13M1585 242A242 242 0 0 1 1358 15M1583 275A276 276 0 0 1 1325 17M1581 309A310 310 0 0 1 1291 19M1578 343A344 344 0 0 1 1257 22M1576 377A378 378 0 0 1 1223 24M1574 411A412 412 0 0 1 1189 26M1011 986A90 90 0 0 1 1186 972M981 981A120 120 0 0 1 1214 963M952 977A150 150 0 0 1 1243 954M922 972A180 180 0 0 1 1271 944M893 967A210 210 0 0 1 1300 935M863 962A240 240 0 0 1 1328 926M833 958A270 270 0 0 1 1357 917M80 4A80 80 0 0 1 13 79M108 5A108 108 0 0 1 17 107M136 7A136 136 0 0 1 21 134M164 8A164 164 0 0 1 26 162M192 10A192 192 0 0 1 30 190" fill="none" stroke-width="1.2" style="stroke:var(--scene-4);opacity:.7"/><path d="M1290 1010L1318 930 1302 890 1350 820 1341 778 1388 716" fill="none" stroke-width="2.2" stroke-linejoin="miter" style="stroke:var(--accent)"/></svg>
```

Three tones of facet with hard edges, a few bright ridges and three fans of ripple arcs: every part of the frame has a straight or curved hairline for the glass to break. The facets behind the headline stay in the two darkest tones. The orange crack is the one place colour lives; do not add a second.

## Glass

Thin, hard and bright-rimmed: bevel 7, depth 22, index 1.49, the `lip` profile so edges read as a polished chamfer, no frost. Glass carries the nav, one product or form panel and the buttons. Specs, tables and long text sit on `--surface` with square-ish 8px corners.

## Type

Syne at 700 for heads, tight (-0.03em), short lines; Manrope 400/600 for body. Prices and numbers in Manrope with tabular figures. Never all caps, never letter-spaced.

## Controls

One primary: a solid molten-orange button with 6px corners. Secondary buttons are glass with the same corners. Switches and sliders keep the glass thumbs and fill orange; chips are 1px `--line` outlines.

## Motion

Almost none: reveals fade in 8px over 300ms once; hover moves the rim light (`--glass-light`) a few degrees. The crack may pulse its opacity slowly; under reduced motion everything is still.

## Voice

Few words, hard nouns, no adjectives that sell. "Titanium. Twelve grams. Ten years." Avoid "luxury", "premium", "exclusive", "elevate".

## Do-nots

- No gold on black, no marble, no lens flares.
- Only one orange element per screen.
- No large radii: nothing above 8px except pills for chips.
- No glass inside glass; no blur on the scene.
- Do not put bright ridges behind the headline.
