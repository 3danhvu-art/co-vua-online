# WeirdChess Art Style Guide

Owner: AI 3 (Art). Status: **final**. Palette A "Antique Gold" and the 40x40 pixel grid were confirmed by the project owner (see `docs/roles/README.md`, section "Đã chốt").
Machine-readable palette: [`docs/design/art/palette.json`](art/palette.json). Everything here is reproducible with `docs/design/art/tools/`.

## 1. Look and feel

Classic, readable chess (Staunton silhouettes) drawn as high-detail pixel art in the spirit of King God Castle: thick dark outline, 5-tone shading, small bright highlights. The game is **black/grey first**; one gold accent makes things pop.

**Colour budget: 60 / 30 / 10**

| Share | Role | Colours |
|---|---|---|
| 60% | Near-black greys: page background, panels, dark squares, frame, black pieces | `#101115` `#1a1c21` `#2f323a` `#1c1e25` |
| 30% | Light greys: light squares, white pieces, text, bevels | `#838995` `#c4c8d2` `#e4e6ec` `#979cab` |
| 10% | Antique gold accent: trim, selection, buttons, gems, card borders | `#c98f1f` `#f0be3a` |

Rule: gold must stay about 10% of any screen. If everything is gold, nothing is.

## 2. Palette (final)

### Greys

| Token | Hex | Use |
|---|---|---|
| `bg` | `#101115` | page / app background |
| `panel` | `#1a1c21` | panels, sheets |
| `panel-raised` | `#2d3039` | card body, buttons (resting) |
| `line` | `#3a3d48` | borders, dividers |
| `square-dark` | `#2f323a` | dark board square (base, see texture) |
| `square-light` | `#838995` | light board square (base) |
| `text` | `#e4e6ec` | main text |
| `text-dim` | `#979cab` | secondary text |
| `outline-w` | `#1b1d23` | outline of white pieces |
| `outline-b` | `#040506` | outline of black pieces |

### Piece ramps (index 0 = deepest shadow, 4 = highlight)

| Ramp | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| White body | `#666b78` | `#979cab` | `#c4c8d2` | `#e4e6ec` | `#fbfbfd` |
| Black body | `#0c0d10` | `#16171c` | `#24262e` | `#383b46` | `#5b606f` |
| Gold | `#4a2f08` | `#8a5a10` | `#c98f1f` | `#f0be3a` | `#fff0a8` |

### UI tokens (suggested for AI 1)

`--accent: #c98f1f` · `--accent-hi: #f0be3a` · `--accent-lo: #8a5a10` · `--on-accent: #1b1d23`.
AI 1 may add semantic colours (error, success, check warning) but they must be small and must not be gold.

### Reserved hues (important for AI 2)

Gold (hue about 40-45 degrees) belongs to the UI and selection. Weather effects use their own hues so they never read as UI:

| Effect | Hue family | Hint (AI 2 decides exact values) |
|---|---|---|
| Ice (`ice`) | cyan / ice-white | around `#7fe3ff`, `#d9f6ff` |
| Lava (`lava`) | red-orange, keep **redder than gold** (hue <= 25 degrees) | around `#ff4a1c`, `#ff8a2a`, dark crust `#2a0d08` |
| Portal (`portal`) | violet / magenta | around `#a24bff`, `#e0a6ff` |

## 3. Pixel grid and sizes (native pixels)

All art is drawn at native size and **only ever scaled by whole numbers** (`image-rendering: pixelated`). No anti-aliasing, no semi-transparent pixels (alpha is 0 or 255), no rotation or sub-pixel offsets.

| Asset | Native size | Notes |
|---|---|---|
| Board square (`light`, `dark`) | 40 x 40 | 1px bevel (light top/left, dark bottom/right) + sparse noise |
| Piece (`wp`...`bk`) | 40 x 40 | same canvas as a square; art sits inside x 8-31, y 2-35; base sits at y 31-35 |
| Frame (`frame`) | 360 x 360 | 20px border, **transparent 320 x 320 hole at (20,20)** |
| Board, **phone** | 320 x 320 | 8 x 40, **no frame** (confirmed). Fits a 360px phone at 1x |
| Board, **desktop** | 360 x 360 | = 20 + 8 x 40 + 20, frame drawn over the board |
| Card (`<code>`, `back`) | 48 x 64 | see section 6 |
| Icon (ability, skill) | 24 x 24 | 1px outline, drawn centred |

Scaling: **1x** on phones (frameless board 320px, square = 40px), **2x** on desktop (framed board 720px, square = 80px), 3x if the viewport allows. Never use 1.5x or fit-to-width scaling on art; pick the largest whole factor that fits and centre it.

## 4. Light, outline, shading

- **Light direction:** top-left. Left edges and top edges catch light, right and bottom edges fall into shadow.
- **Outline:** 1px, around the whole silhouette. White pieces use `outline-w`, black pieces `outline-b`. Never pure black on white pieces.
- **Shading:** 5 tones per material (ramps above). Rows are shaded left (highlight) to right (deep) like a turned object; the top edge of each part gets a +1 tone rim, the bottom edge where it meets another part gets a contact shadow. Detail stays as flat tone steps, **no dithering on pieces** (dither only in card backgrounds).
- **Black pieces** need the highlight rim so they stay readable on `square-dark`; keep it.
- **Gold** is used for trim only: base band, crown band, cross, gems, knight mane, card borders. Same gold on both sides.

## 5. Piece readability rules

- Recognisable at **40px** (1x phone) on both square colours. Check every new piece at 40px before accepting it.
- Silhouettes are fixed (Staunton): king has a cross, queen a five-point crown with gems, rook crenellations, bishop a mitre with a slit, knight faces **left** (long muzzle, pointed ear, eye, jagged gold mane), pawn a round head.
- **Sides differ by more than colour:** white base has a centre bead (gem), black base has two horns at the ends. Do not remove these cues.
- Ability / buff markers (later) are drawn as small overlays by UI/VFX, **not** baked into piece PNGs, so the 12 piece PNGs stay stable.

## 6. Cards (48 x 64)

Fixed layout so UI can overlay text:

| Region | Rect (x0,y0)-(x1,y1) inclusive | Content |
|---|---|---|
| Whole card | (0,0)-(47,63) | cut 1px corners, 1px outline |
| Art window | (7,8)-(40,41) | 34 x 34 illustration on a dark vertical gradient |
| Title plate | (7,46)-(40,52) | **empty**, UI draws the name |
| Text plate | (7,56)-(40,59) | **empty**, UI draws text / cost |

Gold inner border and gold corner studs on every card. Text is never baked into PNGs (translation, font, accessibility). Illustrations may use their own hues (ice cyan for Freeze, etc.), but the frame stays grey + gold. `back.png` uses a diamond lattice with a nested gold diamond.

## 7. Icons (24 x 24)

Ability icons (`range block slow drag`) and board skill icons (`fur boots blizzard`): 1px dark outline, 4 tones, light from top-left, readable at 24px on `panel` (`#1a1c21`). Colour: grey body + gold for the key part. Skill icons tint the key part with the weather hue they relate to: `fur` = ice blue coat with white fur, `boots` = lava flame, `blizzard` = ice flakes under a grey cloud. These hues exist only inside icons and card art, never in UI chrome.

Meaning of each icon: `range` four arrows leaving a square (extra reach), `block` brick wall (stops a capture), `slow` hourglass, `drag` skull with gold eyes (takes neighbours down with it), plus the three skills above.

## 8. Deliverables and paths

```
web/public/art/pieces/<wp wn wb wr wq wk bp bn bb br bq bk>.png   (40x40)
web/public/art/board/light.png dark.png                            (40x40)
web/public/art/board/frame.png                                     (360x360, hole)
web/public/art/cards/<teleport shield freeze revive>.png back.png  (48x64)
web/public/art/icons/<range block slow drag>.png <fur boots blizzard>.png (24x24)
```

Regenerate everything with `node docs/design/art/tools/gen-final.mjs`, check the files with `node docs/design/art/tools/verify.mjs`, preview at `docs/design/art/preview.html`.

Suggested CSS for whoever integrates: `img.pixel { image-rendering: pixelated; width: calc(var(--px) * 40px); }` where `--px` is a whole number.

## 9. Open decisions

1. **Pixel font** for UI text is not chosen (AI 1). It must support Vietnamese diacritics and be freely licensed; verify both before adopting one.
2. Colour of the "king in check" and error states (AI 1), outside the 60/30/10 budget but small.
