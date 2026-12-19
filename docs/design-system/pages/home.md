# Home page, header and footer: the "summit" look

Overrides [MASTER.md](../MASTER.md) for the home page, and for the header and footer on every public page.
Inspired by mont-fort.com/capital: a landscape to scroll through, thin wide capitals, steel blue on white, hairlines, round shapes.
The artwork, text and code are our own.

| | |
|---|---|
| Where | any element with `class="skin"` (`client/src/styles/skin.css`). It changes the values of the role tokens, not their names |
| Font | **Jost** (variable); headings weight 300, capitals, letter spacing. Hindi: no letter spacing, more line height |
| Colour | `primary` / `heading` / `accent` `#255479`, `ink` `#1C3347`, `muted` `#42586B`, `subtle` `#F3F7FA`, `line` `#CFDDE8`; dark values in the same file |
| Buttons | round. Filled = booking only; everything else is outlined |
| Cards | none: open cells on hairlines |

## The landscape

`pages/home/Scene.tsx` shows four pictures (background and foreground, wide and upright) from `pages/home/scene/`.
They are very tall: the top looks at the sky, the bottom straight down at the board. Scrolling slides them, like a camera tilting down.
To change them, edit `client/scripts/scene/scene.glsl` and run `node client/scripts/scene/render.mjs` (needs Chrome and `npm ci` in `e2e/`).
`SEED` gives a different landscape.

- White text lies on the pictures, and axe cannot measure that. After changing the pictures or `.scene__shade`, check contrast by hand
  (last measured: headline at least 3.9:1, needs 3; other text at least 4.9:1, needs 4.5).
- With reduced motion, or without JavaScript, it is one still picture.
- The header is transparent only on pages that contain `.scene` (CSS `:has`).

## Rolling it out to another page

Add `class="skin"` to the page's outer element, then adjust that page's own CSS. When every page has it, move the values into `theme.css`.
