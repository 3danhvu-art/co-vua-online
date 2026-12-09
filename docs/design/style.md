# WeirdChess Art Style Guide

Owner: AI 3 (Art). Status: **final, approved by the project owner on 2026-12-09.**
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
| **Day** (default) | `board/` | cream `#f3e9d6` | `#b9d68f` | `#84b664` | warm wood |
| **Night** (option) | `board/night/` | near-black brown `#17120f` | `#8a8692` | `#5b5865` | dark wood, brass edge |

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
web/public/art/board/light.png dark.png frame.png                  day theme (default)
web/public/art/board/night/light.png dark.png frame.png            night theme
web/public/art/cards/<teleport shield freeze revive back>.png      48x64
web/public/art/icons/<range block slow drag fur boots blizzard>.png 24x24
```

## 8. Open decisions

1. Which theme is the default in the game (day is assumed). Both are exported.
2. Pixel font for UI text (AI 1): free licence, Vietnamese diacritics.
3. Check / error colours (AI 1).
