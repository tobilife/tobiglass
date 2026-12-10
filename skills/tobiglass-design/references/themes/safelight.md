---
name: Safelight
slug: safelight
genre: editorial
scheme: dark
keywords: photo, photography, film, analog, darkroom, camera, portfolio, photographer, gallery, exhibition, print, prints, archive, contact sheet, negative, studio, zine, documentary, magazine, editing, lab
material: strips of film negative on a contact sheet, sprocket holes, a red grease-pencil loop, glass like a loupe
headline: Shot on film, chosen by hand
line: A contact sheet for your work: mark the keepers, print the rest later.
examples: 51, 82, 117
---

# Safelight

A darkroom at work. In the dark scheme the room is near black and lit by one red safelight: film strips lie across the table, their sprocket holes and frame edges catching the red. In the light scheme the same work is a printed contact sheet on warm paper: black strips, paper showing through the holes, a red grease-pencil loop around the keeper. The glass is a loupe laid on the sheet, so it bends frame edges and holes, which are sharp and regular. It is not a camera icon, a polaroid stack, a film-grain overlay or a moody photo behind everything.

## Tokens

```css
:root {
  --bg: light-dark(oklch(94% 0.022 78), oklch(14% 0.012 25));
  --surface: light-dark(oklch(97.5% 0.015 78 / .84), oklch(19% 0.02 25 / .8));
  --ink: light-dark(oklch(22% 0.02 40), oklch(93% 0.018 45));
  --soft: light-dark(oklch(42% 0.03 40), oklch(75% 0.035 35));
  --line: light-dark(oklch(80% 0.03 60), oklch(33% 0.04 25));
  --accent: light-dark(oklch(47% 0.17 27), oklch(64% 0.2 28));
  --accent-ink: light-dark(oklch(98% 0.012 60), oklch(14% 0.02 25));
  --scene-1: light-dark(oklch(93% 0.025 78), oklch(13% 0.012 25));
  --scene-2: light-dark(oklch(21% 0.012 40), oklch(21% 0.03 25));
  --scene-3: light-dark(oklch(95% 0.02 78), oklch(62% 0.2 28));
  --scene-4: light-dark(oklch(52% 0.17 30), oklch(44% 0.17 27));
  --font-display: "Newsreader", "Iowan Old Style", "Palatino Linotype", Georgia, serif;
  --font-body: "IBM Plex Sans", ui-sans-serif, system-ui, "Segoe UI", sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  --radius: 10px; --radius-small: 6px;
  --glass-tint: light-dark(rgb(255 250 240 / .4), rgb(255 110 90 / .07));
  --glass-bevel: 12; --glass-depth: 30; --glass-ior: 1.52; --glass-blur: 0.3; --glass-specular: 0.75;
  --glass-shadow: 0 1px 0 rgb(255 255 255 / .06) inset, 0 18px 40px -18px rgb(10 0 0 / .6);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="g"><stop offset="0" style="stop-color:var(--scene-4);stop-opacity:.45"/><stop offset="1" style="stop-color:var(--scene-4);stop-opacity:0"/></radialGradient><pattern id="h" width="37" height="160" patternUnits="userSpaceOnUse" style="fill:var(--scene-3)"><rect x="10" y="9" width="17" height="12" rx="2.5"/><rect x="10" y="139" width="17" height="12" rx="2.5"/></pattern><pattern id="f" width="222" height="160" patternUnits="userSpaceOnUse" style="fill:none;stroke:var(--scene-3)"><rect x="8" y="31" width="206" height="98" rx="3" stroke-width="2"/><path d="M8 100h206M40 129l58-56 34 30 22-18 54 44" stroke-width="1.5"/><circle cx="164" cy="60" r="10" stroke-width="1.5"/></pattern></defs><rect width="1600" height="1000" style="fill:var(--scene-1)"/><circle cx="1320" cy="160" r="760" style="fill:url(#g)"/><g style="fill:none;stroke:var(--scene-4)" stroke-width="1.5"><path d="M60 280V740H720"/><path d="M60 280V740H720" stroke-width="12" stroke-dasharray="1.5 18.5"/><path d="M90 250h24M102 238v24M690 770h24M702 758v24"/><path d="M0 150H1600M0 150H1600" stroke-dasharray="60 8 4 8"/><path d="M0 150H1600" stroke-width="16" stroke-dasharray="1.5 38.5"/></g><g transform="translate(-40 -46) rotate(-1)"><rect width="1720" height="160" style="fill:var(--scene-2)"/><rect width="1720" height="160" style="fill:url(#h)"/><rect width="1720" height="160" style="fill:url(#f)"/></g><g transform="translate(930 330) rotate(-1.2)"><rect width="760" height="160" style="fill:var(--scene-2)"/><rect width="760" height="160" style="fill:url(#h)"/><rect width="760" height="160" style="fill:url(#f)"/></g><g transform="translate(980 520) rotate(.8)"><rect width="760" height="160" style="fill:var(--scene-2)"/><rect width="760" height="160" style="fill:url(#h)"/><rect width="760" height="160" style="fill:url(#f)"/></g><g transform="translate(-60 790) rotate(1.4)"><rect width="1760" height="160" style="fill:var(--scene-2)"/><rect width="1760" height="160" style="fill:url(#h)"/><rect width="1760" height="160" style="fill:url(#f)"/></g><g style="fill:none;stroke:var(--scene-4);stroke-linecap:round" stroke-width="6"><path d="M1150 568c4-52 84-74 160-68s122 34 116 72-78 60-150 56-128-26-124-64 30-30 56-34"/><path d="M366 836l150 76M516 832l-148 82"/><path d="M1440 420l22 26 44-58"/></g><g style="fill:var(--scene-4);font:600 15px monospace"><text x="1336" y="410">14A</text><text x="1240" y="976">22</text><text x="120" y="226">7</text><text x="1060" y="236">36 EXP</text></g></svg>
```

The strips are the material: four bands of negative with two rows of sprocket holes and ruled frame edges, so a glass panel almost anywhere lies over hard little rectangles. The centre-left holds only the easel blade and its ruler ticks, which is where the headline goes. Keep the red marks (loop, cross, tick) to one or two per screen. In the dark scheme the glow sits top right, like the lamp; do not add a second.

## Glass

Glass is a loupe: thin rim (bevel 12), deep enough to magnify (depth 30), index 1.52, a sharp specular edge and almost no blur. It carries the nav, the controls and at most one panel, usually laid over a strip. Captions, prices and long text sit on `--surface`, a solid sheet, never on clear glass over the holes. Corners are small (10px): prints and loupes are not pills.

## Type

Newsreader for heads at 500, optical size large, tight (-0.015em); a single italic word in a head is allowed. IBM Plex Sans 400 for body. IBM Plex Mono at 12-13px for frame numbers, dates, exposure and counts, the way film edges are printed; numbers are tabular.

## Controls

The primary is a solid red rectangle with small corners and the only red on the screen besides the grease-pencil marks. Secondary buttons are glass. Chips are mono, outlined in `--line`. Switch and slider fills take the accent; the slider can read as an exposure scale with mono stops under it.

## Motion

Nothing glows or pulses. Under normal motion the safelight glow can fade in over 600ms once on load, and panels rise 8px. A hovered frame can get the grease loop drawn in (`stroke-dashoffset`, 400ms). Under reduced motion all of it is present from the start, with no drawing.

## Voice

Practical and specific, like a lab notebook: what was shot, on what, how many frames, what is kept. Numbers and nouns over adjectives. Avoid "stunning", "capture the moment", "timeless", "unlock" and "elevate".

## Do-nots

- No camera or aperture icons as decoration, no film-grain or scratch overlays on text.
- Do not make the whole page red in dark: red is the lamp and the marks, the room stays near black.
- No glass inside glass; a loupe panel holds solid rows.
- Do not blur or soften the strips: the loupe needs the edges sharp.
- No tracked uppercase eyebrows; frame numbers in mono replace them.
