---
name: Porcelain
slug: porcelain
genre: modern-minimal
scheme: light
keywords: ceramics, pottery, porcelain, craft, handmade, tea, kitchen, homeware, interior, studio, shop, store, product, calm, quiet, japanese, korean, celadon, slow, wellness, skincare, beauty, maker
material: warm white glaze with a fine celadon crackle running through it, a thrown bowl seen from above, glass like a thick glaze pool
headline: Made slowly, used every day
line: Small batches from one kiln, glazed by hand and fired twice.
examples: 42, 70, 102, 41
---

# Porcelain

A glazed surface up close: warm white porcelain crossed by the fine, irregular network of celadon crackle, with one thrown bowl seen from above at the right, its rim and foot ring drawn as clean circles. The crackle is the point: it is a net of sharp thin lines with no repeat, so every glass edge catches a few of them and bends them. Glass here is thick and soft, like glaze pooled in the well of a bowl. It is crafted and quiet; it is not a marble texture, a wabi-sabi brush stroke or a beige "minimal" page with nothing behind the glass.

## Tokens

```css
:root {
  --bg: light-dark(oklch(96.5% 0.012 85), oklch(27% 0.028 172));
  --surface: light-dark(oklch(98.6% 0.008 85 / .84), oklch(31% 0.028 172 / .82));
  --ink: light-dark(oklch(25% 0.02 160), oklch(95% 0.014 95));
  --soft: light-dark(oklch(45% 0.025 165), oklch(81% 0.025 120));
  --line: light-dark(oklch(85% 0.022 130), oklch(42% 0.03 170));
  --accent: light-dark(oklch(49% 0.065 178), oklch(82% 0.07 170));
  --accent-ink: light-dark(oklch(99% 0.006 90), oklch(24% 0.03 172));
  --scene-1: light-dark(oklch(96.5% 0.012 85), oklch(27% 0.028 172));
  --scene-2: light-dark(oklch(90% 0.03 150), oklch(33% 0.035 170));
  --scene-3: light-dark(oklch(61% 0.06 172), oklch(80% 0.045 130));
  --scene-4: light-dark(oklch(91.5% 0.03 160), oklch(31.5% 0.038 168));
  --font-display: "Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", Georgia, serif;
  --font-body: "Zen Kaku Gothic New", "Hiragino Sans", ui-sans-serif, system-ui, sans-serif;
  --radius: 24px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 252 244 / .2), rgb(200 235 220 / .07));
  --glass-bevel: 26; --glass-depth: 32; --glass-ior: 1.52; --glass-blur: 0.3; --glass-specular: .8;
  --glass-shadow: 0 1px 1px rgb(40 50 40 / .1), 0 22px 44px -22px rgb(40 50 40 / .4);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><path id="pc-c" d="M881-30l211 509 243 551M1630 516l-281-94-343-159M382 1030l-78-537 27-523M1630 758l-221-7-214-48M1294 380l56 181 36 166M1135 562l-380 72-393-9M-30 612l212-5 181 33M719 1030l85-245 65-201M847-30l-76 312-54 314M1157-30l49 182 23 201M346 295l195 64 206 95M1010 272l-95-40-114-40M368 735l-217 66-181 19M590 607l-14-125-16-102M84 620l37 84 32 77M134 1030l-17-115-32-119M951 577l33 222-7 231M945 121l125-43 103-23M1426 1030l54-143 48-142M541-30l73 242 53 210M1630 109l-233 42-208-8M608 1030l-44-219-35-199M292 751l-62 124-42 155M1217 753l-139 56-111 38M957 680l84-51 103-45M1371 411l68-160 90-134M738 495l-90-15-78-21M1199 194l-131-33-109-8M341 182l157 37 132 70M-30 260l166 30 210 5M1630 885l-90 33-83 26M1630 240l-87-6-77 0M785 833l-106 39-96 26M1270 370l16-116 12-119M281 634l-87-198-96-164M-30 488l127-14 110 14M815 123l-124 22-101 2M742-30l-43 90-45 80M-30 941l72 9 77 8M1110 506l107-5 103-24M1606 111l-23 59-26 67M117-30l35 164 22 145M1346 1030l31-141 39-158M1182 672l-122 58-98 37M1439-30l-13 79-10 77M634 603l36 143 6 122M1071 621l8 45 14 44M1101-30l-27 63-25 58M353 423l-78 1-92 15M335 66l-90 16-102 27M359 552l-49 12-59 11M1251 834l71 5 67 4M18 264l40 119 25 105"/></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><circle cx="1400" cy="560" r="330" style="fill:var(--scene-4)"/><g fill="none" stroke-linejoin="round" stroke-linecap="round"><use href="#pc-c" style="stroke:var(--scene-2)" stroke-width="5"/><use href="#pc-c" style="stroke:var(--scene-3)" stroke-width="1.5"/><path style="stroke:var(--scene-3)" stroke-width="1" d="M1630 533l-143 12-140 34M1229 353l-31 74-16 69M559 770l52-1 50 5M1254 138l26-86 9-82M375 877l88-28 109-11M1424 312l-69-37-70-32M1468 915l-47-3-49 7M1033 822l18-58 23-46M1134 1030l-35-96-53-117M-30 698l89 23 85 39M1132 785l19 122 3 123M802 784l75 3 86-13M865 584l-8-162 19-201M1095 470l-117-38-106-61M958 697l66-4 64-3M366 706l89 13 101 35M1630 431l-120-47-94-56M1398 805l50 23 43 20M577 100l-100 48-118 41M611-30l30 87 14 80M526 1030l-36-95-35-74M220 630l2 72 3 63M1174 675l-34 54-30 64M229-30l-7 57 6 63M939 1030l-65-119-66-127M1476 738l48-104 38-90M131 41l49-4 49-5M663 1030l40-82 33-99M374 871l-54-19-57-22M190 280l19 83 26 71M801 194l-80 30-95 50M1531-30l-10 65-2 83M103 883l62 39 55 24M343 230l-91-63-106-41M972 929l-51-29-61-18M592 947l56-4 50 0M819 105l53-28 45-24M1069 85l9 43 9 47M471 616l-18 58-17 50M1535 236l-11-43-9-51M471 858l19-57 20-59M591 941l-65-39-66-29M1428 45l47 4 48 13M-30 77l94 7 77 11M819-30l-29 85-33 74M-30 902l70-5 67 7M1121-30l11 49 14 43M1489 854l76-36 65-24M1092 298l-14-60-8-66M973 956l-37 4-36-2M965 1030l-11-36-20-37M1240 708l11-117 18-107M129 623l5-69-9-66M963 162l-83 2-71-9M461 341l15-48 27-51M1519 471l-6 40-14 43M931 579l33-84 40-66M891 779l42 70 28 75M1172 52l50-13 52 0M763 900l63 13 60 18M1275 330l73-19 62-6M705 135l22 48 11 39M227 284l10-48 4-60M288 289l11 77-2 62M1541 480l-7-46 1-49M126 717l48-9 49 2"/><g style="stroke:var(--scene-3)" stroke-width="2"><circle cx="1400" cy="560" r="330"/><circle cx="1400" cy="560" r="312"/><circle cx="1400" cy="560" r="150"/></g></g></svg>
```

The crackle runs edge to edge with no large shape on the left, so a headline reads on plain glaze broken only by thin lines; the bowl sits right, where a glass card can cover its rim and show the circles bend. Each crack is drawn twice, a soft halo and a sharp line, the way real crackle stains. Do not scale the scene up: the cells should stay about a thumb wide.

## Glass

Thick, soft-edged and clear, like a pool of glaze: bevel 26, depth 32, index 1.52, a little frost (0.3), bright rim light, no dispersion. Glass carries the nav, one product or detail panel and the secondary buttons. Prices, descriptions and care notes sit on `--surface` with no border. Panels round to 24px; buttons are full pills, like a rolled clay coil.

## Type

Shippori Mincho 500 for heads, generous size and normal tracking, with room around it. Zen Kaku Gothic New 400 and 500 for text and controls, 1.7 line height. Numbers (prices, sizes, batch numbers) in the body face with tabular figures. No italics, no all-caps.

## Controls

The one primary is a solid deep celadon pill with white text (pale celadon with dark text in dark). Secondary buttons are glass pills. Inputs are `--surface` with a soft `--line` underline only. Segmented controls choose glaze, size or quantity; switches keep the library's glass thumbs.

## Motion

Almost none: reveals fade and rise 10px once, 500ms, eased out. Presses use the gel press. The scene never moves. Under reduced motion reveals are instant.

## Voice

Quiet and concrete: what it is made of, how it was made, how many there are, how to care for it. Short sentences. No "artisanal", "curated", "elevate", "unlock" or exclamation marks.

## Do-nots

- No marble, terrazzo or brush-stroke textures; the crackle is the only texture.
- No beige-on-beige page with soft blobs: the glass needs the sharp lines.
- Never more than one celadon button per screen.
- No glass inside glass; a glass panel holds solid rows.
- Do not tint the crackle green on green in dark; it stays pale bone on deep glaze.
