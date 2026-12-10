---
name: Marbles
slug: marbles
genre: playful
scheme: dark
keywords: game, games, play, toy, toys, board game, puzzle, kids, family, club, league, tournament, score, scoreboard, leaderboard, quiz, arcade, hobby, collect, collection, sport, primary colours
material: glass marbles on green baize: cobalt, yellow and red swirls, cat's eyes, a chalk ring, glass with a hard bright edge
headline: Knuckle down and take your shot
line: Weekly games, a fair ranking and a table that remembers every round.
examples: 55, 127, 67
---

# Marbles

A game of marbles on a felt table: dark green baize with a fine diagonal nap, a chalk ring, and marbles in hard primary colours. Each marble is a sharp disc with white swirl lines and a bright glint, and a few are clear cat's eyes with a coloured vane, so the glass always has crisp curves and points of light to bend. Glass is a big clear marble: high index, a bright rim. In the light scheme the same marbles lie on pale schoolyard concrete with a painted ring. It is not a ball pit, a pool table, confetti, or a casino.

## Tokens

```css
:root {
  --bg: light-dark(oklch(93% 0.01 95), oklch(31% 0.065 158));
  --surface: light-dark(oklch(97.5% 0.006 95 / .86), oklch(25% 0.055 158 / .84));
  --ink: light-dark(oklch(24% 0.03 160), oklch(96% 0.015 120));
  --soft: light-dark(oklch(43% 0.035 160), oklch(85% 0.04 140));
  --line: light-dark(oklch(85% 0.014 95), oklch(36% 0.065 158));
  --accent: light-dark(oklch(53% 0.2 27), oklch(67% 0.2 28));
  --accent-ink: light-dark(oklch(99% 0.006 60), oklch(18% 0.03 30));
  --scene-1: light-dark(oklch(100% 0 0), oklch(98% 0.01 100));
  --scene-2: light-dark(oklch(47% 0.19 262), oklch(53% 0.2 262));
  --scene-3: light-dark(oklch(86% 0.17 95), oklch(88% 0.17 95));
  --scene-4: light-dark(oklch(57% 0.21 27), oklch(61% 0.21 27));
  --font-display: "Bricolage Grotesque", ui-sans-serif, system-ui, "Segoe UI", sans-serif;
  --font-body: "DM Sans", ui-sans-serif, system-ui, "Segoe UI", sans-serif;
  --radius: 24px; --radius-small: 999px;
  --glass-tint: light-dark(rgb(255 255 255 / .22), rgb(230 255 240 / .07));
  --glass-bevel: 24; --glass-depth: 44; --glass-ior: 1.6; --glass-blur: 0.3; --glass-specular: 0.85;
  --glass-shadow: 0 2px 2px rgb(0 20 10 / .18), 0 24px 44px -20px rgb(0 20 10 / .6);
}
```

## Scene

```html
<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="f" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 6h12" style="stroke:var(--line)" stroke-width="1.4"/></pattern><radialGradient id="s" cx=".35" cy=".3" r=".75"><stop offset="0" style="stop-color:var(--scene-1);stop-opacity:.6"/><stop offset=".55" style="stop-color:var(--scene-1);stop-opacity:0"/></radialGradient><g id="m"><circle r="40"/><g style="fill:none;stroke:var(--scene-1);stroke-linecap:round"><path d="M-33 12c16-26 34 6 52-14s10-26 16-30" stroke-width="3.5" opacity=".9"/><path d="M-22 30c12-16 30-6 42-28" stroke-width="2" opacity=".6"/></g><circle r="40" style="fill:url(#s)"/><ellipse cx="-14" cy="-20" rx="10" ry="6" transform="rotate(-35 -14 -20)" style="fill:var(--scene-1)"/></g><g id="c"><circle r="40" style="fill:var(--scene-1);fill-opacity:.22;stroke:var(--scene-1)" stroke-width="2.5"/><path d="M0-32c9 18 9 46 0 64c-9-18-9-46 0-64zM-32 0c18-9 46-9 64 0c-18 9-46 9-64 0z"/><ellipse cx="-14" cy="-20" rx="9" ry="5" transform="rotate(-35 -14 -20)" style="fill:var(--scene-1)"/></g></defs><rect width="1600" height="1000" style="fill:var(--bg)"/><rect width="1600" height="1000" style="fill:url(#f);opacity:.8"/><g style="fill:none;stroke:var(--soft)" stroke-width="4" stroke-linecap="round"><circle cx="1200" cy="540" r="430" stroke-dasharray="70 9 30 7 110 8 40 6"/><path d="M-20 790H700" stroke-dasharray="90 8 40 7"/></g><use href="#m" transform="translate(1120 420) scale(1.5)" style="fill:var(--scene-2)"/><use href="#m" transform="translate(1300 560) scale(1.1)" style="fill:var(--scene-4)"/><use href="#m" transform="translate(1010 640) scale(0.9)" style="fill:var(--scene-3)"/><use href="#c" transform="translate(1220 300) scale(0.9)" style="fill:var(--scene-2)"/><use href="#m" transform="translate(1420 380) scale(0.8)" style="fill:var(--scene-3)"/><use href="#m" transform="translate(1380 760) scale(1.3)" style="fill:var(--scene-2)"/><use href="#c" transform="translate(1160 640) scale(0.75)" style="fill:var(--scene-4)"/><use href="#m" transform="translate(960 280) scale(0.6)" style="fill:var(--scene-4)"/><use href="#m" transform="translate(1540 560) scale(0.9)" style="fill:var(--scene-2)"/><use href="#m" transform="translate(1530 250) scale(1.1)" style="fill:var(--scene-4)"/><use href="#c" transform="translate(860 250) scale(0.8)" style="fill:var(--scene-3)"/><use href="#m" transform="translate(1196 494) scale(0.55)" style="fill:var(--scene-3)"/><use href="#m" transform="translate(1052 512) scale(0.5)" style="fill:var(--scene-4)"/><use href="#m" transform="translate(700 60) scale(0.6)" style="fill:var(--scene-2)"/><use href="#m" transform="translate(250 20) scale(0.9)" style="fill:var(--scene-3)"/><use href="#c" transform="translate(80 980) scale(1.3)" style="fill:var(--scene-2)"/><use href="#m" transform="translate(330 890) scale(1)" style="fill:var(--scene-4)"/><use href="#m" transform="translate(560 960) scale(0.7)" style="fill:var(--scene-3)"/><use href="#m" transform="translate(860 880) scale(1.1)" style="fill:var(--scene-2)"/><use href="#m" transform="translate(1080 960) scale(0.6)" style="fill:var(--scene-3)"/><use href="#m" transform="translate(1600 980) scale(1.2)" style="fill:var(--scene-3)"/><use href="#m" transform="translate(780 540) scale(0.45)" style="fill:var(--scene-4)"/><use href="#m" transform="translate(560 180) scale(0.4)" style="fill:var(--scene-3)"/><use href="#m" transform="translate(40 300) scale(0.5)" style="fill:var(--scene-4)"/></svg>
```

Two symbols do the work: a swirl marble (`#m`) and a cat's eye (`#c`), placed with `<use>` and coloured by the `fill` on each use (cobalt, yellow or red). They gather inside the chalk ring on the right and scatter along the top and bottom edges; the centre-left has only the nap and a couple of small marbles behind the headline. The ground is `--bg` with a nap of `--line`, and the chalk is `--soft`, so both schemes follow the tokens. Keep a few marbles touching: the clusters are where glass looks best.

## Glass

A big clear marble: bevel 24, depth 44, index 1.6, a bright specular rim, almost no blur. It carries the nav, buttons and one scoreboard or game card. Tables, scores and rules sit on `--surface`. Panels round to 24px, buttons are pills; a round glass button is fine, a page of round glass buttons is not.

## Type

Bricolage Grotesque at 700 for heads, large and tight (-0.025em); DM Sans 400 and 600 for body. Scores, ranks and times in DM Sans with tabular figures, big where they matter.

## Controls

The primary is a solid red pill. Secondaries are glass. Segmented controls switch rounds or leagues; switch and slider fills take the red. Rank badges can use the three marble colours, one each, small; nothing else on the page is cobalt or yellow.

## Motion

Things land, they do not float: reveals drop 8px with a short settle, a scored point counts up (`data-count`). A marble in the scene may roll a few pixels on hover. Under reduced motion counts show their final value and nothing rolls.

## Voice

A club noticeboard: who played, who won, when the next game is, said plainly and a bit cheekily. Short lines, real numbers. Avoid "game-changer", "level up", "epic", "unlock" and "elevate".

## Do-nots

- No casino felt, chips or cards; it is a schoolyard game, not gambling.
- No confetti or rainbow; three primaries only, in the scene and badges.
- No glass inside glass; a scoreboard holds solid rows.
- Do not blur the scene or drop the swirls: the glass needs them sharp.
- Do not set text on clear glass over a marble cluster.
