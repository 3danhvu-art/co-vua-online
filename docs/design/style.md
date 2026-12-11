# WeirdChess Art Style Guide

Owner: AI 3 (Art). Status: **final, approved by the project owner on 2026-12-09.** Sections 8-9 (skins, VFX style) added 2026-12-11.
This replaces the earlier "Antique Gold" guide. Machine-readable values: [`art/palette.json`](art/palette.json).
Generator: `node docs/design/art/tools/gen-final.mjs`, check: `node docs/design/art/tools/verify.mjs`, preview: `docs/design/art/preview.html`.

## 1. Look and feel

Chunky, rounded, friendly chess pieces with a thick dark outline, in a **light pixel** finish: drawn at 40x40 so pixels only show on curves. The piece shapes follow the owner's template:

| Piece | Shape |
|---|---|
| King | round body split by a vertical seam (like the letter Φ), big cross on top |
| Queen | cup crown with five round balls |
| Rook | slightly tapered tower, three merlons |
| Bishop | teardrop with a diagonal slot |
| Knight | solid horse head facing left, ear and eye |
| Pawn | round head, collar, bell body |

All pieces share one short base. Heights differ (pawn lowest, king tallest).

Sides: **ivory** white pieces and **dark grey** black pieces. The two differ strongly in lightness, so they read apart without relying on hue.

## 2. Themes

| Theme | Use | Background | Light square | Dark square | Frame |
|---|---|---|---|---|---|
| **Day** (option in settings) | `board/day/` | cream `#f3e9d6` | `#b9d68f` | `#84b664` | warm wood |
| **Night** (default) | `board/` | near-black brown `#17120f` | `#8a8692` | `#5b5865` | dark wood, brass edge |

Pieces, cards and icons are the same in both themes.

## 3. Palette

Outline for every illustration: `#3a2a1c` (ink brown). Pieces use their own outline: white `#35302a`, black `#141518`.

Every material has three tones, highlight / base / shadow:

| Material | H | B | S | Used for |
|---|---|---|---|---|
| Ivory (white pieces) | `#fffdf6` | `#f0e6cc` | `#d2c3a0` | white pieces, skull, pawns in card art |
| Dark grey (black pieces) | `#7a7e88` | `#4a4d55` | `#34363c` | black pieces |
| Honey (accent) | `#ffe9a6` | `#f2c14e` | `#c8902a` | arrows, rims, studs, halos, highlights in UI |
| Wood | `#c99a66` | `#9a6a3e` | `#6e4627` | frame, card back, hourglass caps, boot |
| Ice | `#f2fbff` | `#a9daf2` | `#6fb4d8` | Freeze, Fur, Blizzard |
| Lava | `#ffd27a` | `#ff8a2a` | `#e0521a` | Boots flame |
| Stone | `#eee6d6` | `#cfc3ae` | `#a89a82` | Block wall |
| Cloud | `#ffffff` | `#eef2f6` | `#c8d2dc` | snow, cloud, fur trim |

Card colours (illustration window): teleport `#cfeccf`, shield `#ffe7a3`, freeze `#d3ebf7`, revive `#f9d8c4`. Card body `#fbf3e1`, plates `#f3e3c3`.

**Reserved for weather VFX (AI 2):** ice = blue, lava = orange, portal = violet. Honey is the UI accent; keep weather effects away from it. No art uses violet, so portal stays unique.

## 4. Sizes (native pixels)

| Asset | Size | Notes |
|---|---|---|
| Square `light`, `dark` | 40 x 40 | flat colour, opaque |
| Piece | 40 x 40 | same canvas as a square; 3px margin; 2px outline |
| Frame | 360 x 360 | 20px border, transparent 320 x 320 hole at (20,20); desktop only |
| Phone board | 320 x 320 | no frame |
| Card | 48 x 64 | art window (7,8)-(40,41); title plate (7,46)-(40,52); text plate (7,56)-(40,59); plates are empty |
| Icon | 24 x 24 | 1px outline |

Scale only by whole numbers with `image-rendering: pixelated`: 1x on phones (square 40px), 2x on desktop (square 80px). Alpha is always 0 or 255. No drop shadows are baked in; if the UI wants one under pieces, add it in CSS (for example `filter: drop-shadow(2px 2px 0 rgba(0,0,0,.18))`).

## 5. Light and outline

- Light from the left: a highlight band at 14-36% of each row's width, shadow on the right 22% and on bottom edges.
- Outline: 2px on pieces and large card shapes, 1px on icons and small details. Detail lines (king seam, rook and queen bands, knight eye) are drawn in the outline colour.
- Shapes are geometry (circles, rounded rectangles, polygons) rasterised at pixel centres, so the same definitions can be re-rendered at another size if ever needed.

## 6. Icons

`range` four honey arrows out of a square · `block` stone wall · `slow` hourglass with honey sand · `drag` ivory skull · `fur` ice-blue coat with white fur · `boots` wooden boot with a lava flame · `blizzard` cloud over ice flakes.

## 7. Deliverables

```
web/public/art/pieces/<wp wn wb wr wq wk bp bn bb br bq bk>.png   40x40
web/public/art/board/light.png dark.png frame.png                  night theme (default)
web/public/art/board/day/light.png dark.png frame.png              day theme (option in settings)
web/public/art/cards/<teleport shield freeze revive back>.png      48x64
web/public/art/icons/<range block slow drag fur boots blizzard>.png 24x24
```

## 8. Skins

Skins (shop) reuse this guide: same silhouettes, sizes, outline and light rules; only materials, colours, trims and the frame change. Full spec and per-skin checklist: [`art/skin-checklist.md`](art/skin-checklist.md). Files go to `web/public/art/skins/<id>/`. The default set above is the `default` skin.

## 9. VFX style (shared by AI 3 and AI VFX)

AI 3 draws board and piece VFX per skin (move, capture, check, promote, board ambient). AI VFX draws ability, card, weather and board-skill effects. Both follow these rules so every effect looks like the same game:

| Rule | Value |
|---|---|
| Pixel grid | 1 art pixel = 1 board pixel at 1x (40px squares), whole-number scaling only; in CSS use `--px` |
| Alpha | 0 or 255; no blur, no soft glow, no gradients; fades are done by dithering or by removing pixels |
| Colour | 3-tone ramps from section 3 (H/B/S) + outline; at most 4 colours per effect |
| Light | from the left, as on the pieces |
| Timing | `steps(n)` at 12 fps (8 fps for idle loops); one-shot effects max 1.2 s; start after the 180 ms slide |
| Size | box centred on the square, max 80x80 (spills 20px into neighbours); board-wide effects only for weather and ambient |
| Readability | never hide a piece for more than 2 frames; never cover coordinates for long; check keeps the red `--danger` ring |
| Hues | ice blue, lava orange, portal violet are weather only; red is check and danger; honey is UI accent |
| Reduced motion | one still frame for 300 ms or nothing; loops off |
| Fair play | an effect never adds information and never changes game timing; all skins get the same timing |

Existing default "juice" in `web/src/ui/board.css` (slide 180 ms in 6 steps, capture burst in 5 steps, check tremble) is the baseline: skin effects replace or add to it, never slow it down.

## 10. Open decisions

1. Pixel font for UI text (AI 1): free licence, Vietnamese diacritics.
2. Check / error colours (AI 1).
3. VFX tiers by skin rarity (proposal in `art/skin-checklist.md`, waiting for the owner).
