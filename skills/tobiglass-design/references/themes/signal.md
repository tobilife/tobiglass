---
name: Signal
slug: signal
genre: atmospheric
scheme: dark
keywords: oscilloscope, signal, measurement, instrument, lab, engineering, hardware, electronics, audio engineering, synth, sensor, monitoring, telemetry, latency, uptime, observability, metrics, devtools, api, performance, data
material: the faceplate of a bench oscilloscope: a graticule of fine divisions, phosphor-green traces, a frequency sweep on graphite
headline: Every millisecond, measured
line: Latency traces from every region, sampled each second and kept for a year.
examples: 144, 79, 143, 137
---

# Signal

A bench oscilloscope, not a hacker terminal: a graphite screen ruled into 100px divisions with finer ticks on the centre axes, a green chirp that tightens from left to right, a damped ring, a dimmer square wave and a dashed cursor. The ruling is the material: an even, precise grid is the clearest thing glass can bend, and the traces add curves. The green is the colour of phosphor, used for traces and one primary action, nothing else. The light scheme is the same instrument on chart-recorder paper: cream stock, olive ruling, ink-green traces. The ground is warm olive graphite, never blue-grey or black. It is not green-on-black code rain, a matrix, scanlines or glow everywhere.

## Tokens

```css
:root {
  --bg: light-dark(oklch(95% 0.022 92), oklch(21% 0.01 130));
  --surface: light-dark(oklch(98.5% 0.012 92 / .86), oklch(25% 0.012 130 / .84));
  --ink: light-dark(oklch(22% 0.02 130), oklch(95% 0.015 120));
  --soft: light-dark(oklch(42% 0.03 130), oklch(78% 0.025 125));
  --line: light-dark(oklch(84% 0.03 100), oklch(36% 0.015 130));
  --accent: light-dark(oklch(47% 0.13 148), oklch(86% 0.18 140));
  --accent-ink: light-dark(oklch(99% 0.01 100), oklch(20% 0.04 140));
  --scene-1: light-dark(oklch(94.5% 0.024 92), oklch(20% 0.01 130));
  --scene-2: light-dark(oklch(81% 0.05 125), oklch(33% 0.02 135));
  --scene-3: light-dark(oklch(45% 0.13 148), oklch(86% 0.18 140));
  --scene-4: light-dark(oklch(50% 0.03 100), oklch(62% 0.09 140));
  --font-display: "Space Grotesk", "Avenir Next", "Segoe UI", sans-serif;
  --font-body: "IBM Plex Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace;
  --radius: 10px; --radius-small: 8px;
  --glass-tint: light-dark(rgb(255 255 250 / .3), rgb(200 255 220 / .05));
  --glass-bevel: 10; --glass-depth: 22; --glass-ior: 1.52; --glass-blur: 0;
  --glass-specular: 0.7;
  --glass-shadow: 0 1px 1px rgb(0 20 10 / .18), 0 20px 40px -22px rgb(0 10 5 / .6);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="g" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke-width="2.4" style="stroke:var(--scene-2)"/></pattern><path id="c" d="M0 850L8 848 16 845 24 843 32 840 40 838 48 835 56 832 64 829 72 826 80 823 88 820 96 817 104 815 112 812 120 810 128 807 136 806 144 804 152 803 160 802 168 802 176 802 184 803 192 805 200 807 208 810 216 814 224 818 232 823 240 828 248 834 256 841 264 848 272 855 280 862 288 869 296 876 304 882 312 888 320 893 328 897 336 900 344 901 352 901 360 900 368 897 376 892 384 886 392 879 400 870 408 861 416 851 424 840 432 830 440 821 448 812 456 805 464 800 472 797 480 796 488 798 496 802 504 809 512 818 520 829 528 841 536 854 544 867 552 879 560 890 568 898 576 904 584 906 592 905 600 900 608 891 616 880 624 866 632 851 640 836 648 821 656 809 664 799 672 794 680 792 688 796 696 804 704 817 712 832 720 849 728 867 736 883 744 896 752 905 760 909 768 907 776 899 784 886 792 869 800 850 808 830 816 813 824 799 832 791 840 790 848 795 856 808 864 825 872 846 880 868 888 888 896 903 904 911 912 911 920 903 928 887 936 866 944 843 952 820 960 801 968 790 976 787 984 794 992 809 1000 831 1008 857 1016 881 1024 901 1032 912 1040 914 1048 904 1056 885 1064 859 1072 832 1080 807 1088 791 1096 784 1104 791 1112 808 1120 834 1128 863 1136 890 1144 909 1152 917 1160 911 1168 892 1176 865 1184 834 1192 806 1200 788 1208 783 1216 792 1224 815 1232 846 1240 878 1248 904 1256 918 1264 915 1272 897 1280 867 1288 833 1296 803 1304 784 1312 782 1320 797 1328 826 1336 862 1344 895 1352 916 1360 919 1368 904 1376 873 1384 836 1392 802 1400 782 1408 781 1416 800 1424 834 1432 873 1440 905 1448 922 1456 916 1464 890 1472 851 1480 812 1488 784 1496 778 1504 794 1512 829 1520 872 1528 907 1536 923 1544 915 1552 884 1560 842 1568 801 1576 778 1584 780 1592 807 1600 850"/></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><rect width="1600" height="1000" style="fill:url(#g)"/><path d="M0 500H1600M1100 0V1000" fill="none" stroke-width="12" stroke-dasharray="1.4 18.6" style="stroke:var(--scene-2)"/><path d="M0 500H1600M1100 0V1000" fill="none" stroke-width="1.4" style="stroke:var(--scene-2)"/><g fill="none" stroke-linejoin="round" style="stroke:var(--scene-3)"><use href="#c" stroke-width="9" style="opacity:.2"/><use href="#c" stroke-width="2.2"/><path d="M1100 420L1106 370 1112 334 1118 318 1124 324 1130 347 1136 383 1142 422 1148 458 1154 482 1160 493 1166 488 1172 471 1178 445 1184 417 1190 392 1196 375 1202 368 1208 372 1214 384 1220 403 1226 423 1232 441 1238 453 1244 458 1250 454 1256 445 1262 431 1268 417 1274 404 1280 396 1286 393 1292 396 1298 403 1304 412 1310 423 1316 432 1322 437 1328 439 1334 437 1340 432 1346 425 1352 418 1358 411 1364 407 1370 406 1376 408 1382 412 1388 417 1394 422 1400 426 1406 429 1412 430 1418 429 1424 426 1430 422 1436 418 1442 415 1448 413 1454 413 1460 414 1466 416 1472 419 1478 421 1484 423 1490 425 1496 425 1502 424 1508 423 1514 421 1520 419 1526 417 1532 417 1538 416 1544 417 1550 418 1556 419 1562 421 1568 422 1574 423 1580 423 1586 422 1592 421 1598 420" stroke-width="2"/></g><path d="M0 230H80V150H160V230H240V150H320V230H400V150H480V230H560V150H640V230H720V150H800V230H880V150H960V230H1040V150H1120V230H1200V150H1280V230H1360V150H1440V230H1520V150H1600V230" fill="none" stroke-width="2" style="stroke:var(--scene-4)"/><path d="M1300 0V1000" fill="none" stroke-width="1.4" stroke-dasharray="6 6" style="stroke:var(--scene-4)"/></svg>
```

The graticule is one pattern; the axis ticks are a dash array on two lines, so the grid stays crisp at any size. The chirp sits low and the square wave high, leaving a clean band for the headline between them. If a page needs a chart, draw it on `--surface` in the same green; do not add more traces to the scene.

## Glass

The faceplate: bevel 10, depth 22, index 1.52, no frost, a clear rim. Glass carries the nav, one reading panel (a live value, a status) and the controls. Tables, logs and charts sit on `--surface`: grid lines under numbers make them unreadable.

## Type

Space Grotesk 500 for heads, tight (-0.02em). IBM Plex Sans 400/500 for text. Every number, unit and timestamp in IBM Plex Mono with tabular figures: "12.4 ms", "99.98 %". No uppercase labels; units in lowercase as written.

## Controls

The primary is solid phosphor green with dark ink, used once. Everything else is glass. Segmented controls choose ranges (1 h, 24 h, 7 d); sliders set thresholds and fill green.

## Motion

The chirp may scroll left slowly, like a sweep, and a live value may count; both stop under reduced motion. Reveals fade only, no rise. No blinking cursor, no typing effect.

## Voice

Exact and modest, like a datasheet: a number, a unit, what it means. "p95 under 40 ms in 31 regions." No "lightning fast", "real-time insights", "supercharge" or "next-gen".

## Do-nots

- No black background with neon green; the ground is graphite or paper.
- No scanlines, glitch, code rain or terminal prompts.
- Green only for traces and the one primary.
- No glass inside glass; charts and logs never on clear glass.
- Do not blur or fade the graticule.
