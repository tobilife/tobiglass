# Gates

Above the floor are two kinds of check. A **Reflex** is a default a model reaches for without deciding to: fix it, or keep it and write `waive <id>: <reason>` under the stamp. A **Finish** check is craft: answer each one, in a line, before handing back. Neither blocks; both are read.

## Reflex

| id | The reflex | Ask instead |
| --- | --- | --- |
| `eyebrow` | A tracked uppercase label over every heading | Does the heading need a label at all? If yes, sentence case, a step smaller, the body face. |
| `three-cards` | Three icon cards in a row as "features" | What does the product do that can be shown? Show one thing working instead of naming three. |
| `figures` | A band of big round numbers | Are they real and given? A number nobody supplied is removed, not rounded. |
| `quotes` | A testimonial carousel | Is there a real, named quote? Otherwise leave the section out. |
| `logos` | A "trusted by" logo wall | Does the user have logos they may use? Otherwise no wall. |
| `gradient-text` | A gradient on the headline | Does the theme's material call for it? Almost never. |
| `centred` | Every heading group centred | Pick one axis; more left-aligned groups than centred ones. |
| `glass-everywhere` | Every card is glass | Glass where the theme says; the rest is solid `--surface`. Five glass panels on one screen is noise. |
| `blob-scene` | A backdrop of soft blurred blobs | The glass bends nothing in a blur. Use the theme's scene: fine lines, edges, small shapes. |
| `nested-glass` | Glass buttons inside a glass card | Put them beside the card, or make the card solid. |
| `hero-action` | The action below the fold | Move it into the first screen. |
| `words` | Paragraphs where a picture or control would do | Cut to one sentence per idea; show the rest. |
| `container` | Content stretching across 1920 | Cap the container; let the gutters grow. |
| `overflow-hidden` | `overflow-x: hidden` | Use `clip`: `hidden` makes a scroll container and breaks `position: sticky`. |
| `stock-voice` | "Built for teams who move fast" | Say what it does, for whom, in the user's words. |
| `same-skeleton` | Bar, hero, three stat tiles, three cards, CTA, footer | Use the drawn shape; leave out what the draw said to leave out. |

## Finish

Answer each in one line.

1. **Signature.** What is the one thing a visitor remembers, and is it on the first screen?
2. **Scene.** Does every glass surface sit over visible detail in both themes? Does the scene stay out from behind the headline?
3. **Text on glass.** Is every line of text readable (4.5:1) against what is behind it, in both themes, including over the scene's brightest part?
4. **Type.** Two families at most; heads one weight; body 16px or more; figures tabular where they line up.
5. **Rhythm.** One container width, one gap between sections, one radius per nesting level; nothing optically off-centre.
6. **States.** Hover, focus, active, disabled, loading, empty, error and success exist for every control that can have them.
7. **Press.** Pressable glass has `data-glass-press`; solid buttons have an `:active` scale.
8. **Motion.** One reveal at most per section, nothing moves under reduced motion, nothing animates on scroll that hides content without script.
9. **Phone.** At 375px the bar wraps or shortens, touch targets are 44px, nothing overlaps.
10. **Dark is designed.** The dark theme has its own contrast and accent tuning, not the light one inverted.
11. **Cost.** Fewer than about a dozen glass surfaces on any one screen; no glass on elements that scroll in long lists.
12. **Copy.** Every word earns its place; no word from the floor's list; the action label says what happens ("Book a table", not "Get started").
