# Public pages: the "summit" look

Overrides [MASTER.md](../MASTER.md) for every public page. The admin area keeps the look in MASTER.md.
Inspired by mont-fort.com/capital: a landscape to scroll through, thin wide capitals, steel blue on white, hairlines, round shapes.
The artwork, text and code are our own.

| | |
|---|---|
| Where | any element with `class="skin"` (`client/src/styles/skin.css`), set once in `Layout.tsx`. It changes the values of the role tokens, not their names |
| Font | **Jost** (variable); headings weight 300, capitals, letter spacing. Hindi: no letter spacing, more line height |
| Colour | `primary` / `heading` / `accent` `#255479`, `ink` `#1C3347`, `muted` `#42586B`, `subtle` `#F3F7FA`, `line` `#CFDDE8`; dark values in the same file |
| Buttons | round. Filled = the main action (book, continue, look up); everything else is outlined |
| Cards | none: open cells on hairlines |

## The landscape

`pages/home/Scene.tsx` shows four pictures (background and foreground, wide and upright) from `components/scene/`.
They are very tall: the top looks at the sky, the bottom straight down at the board. Scrolling slides them, like a camera tilting down.
To change them, edit `client/scripts/scene/scene.glsl` and run `node client/scripts/scene/render.mjs` (needs Chrome and `npm ci` in `e2e/`).
`SEED` gives a different landscape.

- White text lies on the pictures, and axe cannot measure that. After changing the pictures or `.scene__shade`, check contrast by hand
  (last measured: headline at least 3.9:1, needs 3; other text at least 4.9:1, needs 4.5).
- With reduced motion, or without JavaScript, it is one still picture.
- The header is transparent only on pages that contain `.under-header` (CSS `:has`).
- Other pages show a crop of the same picture: `SceneFront`, or `PageBanner` for a title strip.

## Interaction

All of it stops for visitors who ask for reduced motion, and none of it is needed to use the site.

| Effect | Where |
|---|---|
| Light on the copper follows the mouse, pictures drift, a click or tap sends out rings | any `.live-scene` containing a `SceneLight`; `lib/pointer.ts` moves it |
| Thin ring trailing the mouse | `lib/pointer.ts` (mouse only; the normal pointer stays) |
| Lists glide up while scrolling | end of `styles/animations.css`. Movement only, no fading, so contrast always holds |
| The About statement lights up word by word | `pages/home/AboutSection.css` |
| Click the printer to print a page | `BrandHero` |

The light sits behind white text. If you make it stronger, measure contrast again with the mouse on the text (now at least 3.7:1 for headlines, 4.7:1 for other text).

## Music

`lib/ambient.ts` is our own piece, played live by the browser: no audio file and nothing to license. Chords, bells and volume are at the top and in `schedule()`.
It is always off on a first visit, starts only from the round button (`SoundButton`), pauses in a background tab, and is remembered.
Do not replace it with a recording from another website; use one we own or have a licence for.
