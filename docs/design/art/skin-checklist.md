# Skin checklist: art and board VFX (AI 3)

Owner: AI 3 (Art). Date: 2026-12-11. Status: **draft for the project owner and Claude (code)**.
This is the art part of the "new skin checklist" named in `docs/superpowers/specs/2026-12-11-board-skin-shop-design.md`. Merge it into that checklist when it is created; until then this file is the reference for art.

## Who does what (owner-approved, 2026-12-11)

| Role | Per skin |
|---|---|
| **AI 3 (Art)** | board squares, frame, 12 pieces, shop preview, **board and piece VFX** (move, capture, check, promote, board ambient), board tokens of the skin |
| AI VFX | ability, card, weather and board-skill effects (shared by every skin), and the playback stage those effects run on |
| AI design (UI) | web UI tokens of the skin (`[data-skin='<id>']` block outside the board tokens), shop pages |
| AI sound | 13 WAV files per skin |
| Claude (code) | registry entry, wiring, tests, `active` flag, shop data |

AI 3 may edit `web/src/ui/board-effects.css` (owner-approved) and **reports every edit** in `report.md` (what, why, which skin).

## 1. Files per skin

Folder: `web/public/art/skins/<id>/`. `<id>` is the shop id, for example `sakura-blossom`, and never changes after release.

| File | Size | Required | Notes |
|---|---|---|---|
| `pieces/<wp wn wb wr wq wk bp bn bb br bq bk>.png` | 40x40 | yes | same template silhouettes as the default set (see below) |
| `frame.png` | 360x360 | yes | 20px border, transparent 320x320 hole at (20,20); used as `border-image` slice 20 |
| `light.png`, `dark.png` | 40x40 | no | only if the squares have a pattern; plain squares are tokens |
| `preview.png` | 180x180 | yes | shop card art, see section 3 |
| `fx/<name>.png` + `fx/fx.json` | see section 4 | by rarity | board and piece VFX |
| `skin.json` | - | yes | manifest, see section 5 |

Generator: one script per skin in `docs/design/art/tools/skins/<id>.mjs`, using `vector.mjs`, writing only into that skin's folder. `verify.mjs` gets a skin mode that checks every file above.

## 2. Rules for pieces and board

- **Same silhouettes as the default set.** A skin changes materials, colours, trims and small ornaments, not the shape a player reads. King cross, queen balls, rook merlons, bishop slot, knight head and pawn head must stay where they are. Reason: players recognise pieces at 40px by shape; a skin must not make the board harder or easier to read (no pay-to-win).
- Pieces stay inside x 1-38, y 1-38; alpha only 0 or 255; 2px outline.
- The two sides must differ strongly in **lightness**, not only hue. Check: the base tones of white and black pieces differ by at least 35 points of L* (CIELAB).
- Squares: light and dark must differ by at least 12 points of L*; both pieces must read on both squares (same check against the piece outline).
- Selected square `--sq-sel` must stand out from both squares and must not be the check colour.
- **Reserved hues**: weather VFX uses ice blue, lava orange, portal violet; check and danger use red. A skin may use these hues in pieces and frame, but its squares and its board VFX must not look like a weather square or a check. If a skin is built on one of these hues (for example `royal-crimson`), its board VFX shifts tone (deep wine or gold) and the check ring keeps the core red.
- Phone has no frame, so the skin must be recognisable from squares + pieces alone.

## 3. Shop preview

`preview.png`, 180x180: the top-left corner of the board with the frame on the top and left edges (20px) and 4x4 squares (160px), showing `bk` on a light square, `bq`, `wn` and `wp`. Shown at 1x on phones and 2x on desktop. It is rendered by the skin's script from the same files, so it always matches the real skin.

## 4. Board and piece VFX (AI 3)

### Effects

| Name | When | Where | Max frames at 12 fps | Layer |
|---|---|---|---|---|
| `move` | a piece lands | destination square | 6 (0.5 s) | under the piece |
| `capture` | a piece is taken | destination square | 8 (0.67 s) | over the piece |
| `check` | king in check | king square | 8, plays twice | under the piece |
| `promote` | pawn promotes | promotion square | 12 (1.0 s) | over the piece |
| `ambient` | always, idle | frame only (desktop) | loop, 8-16 frames | frame layer |

### Proposed tiers by rarity (waiting for owner sign-off)

| Rarity | Board and pieces | VFX |
|---|---|---|
| common | own squares, frame, pieces | none (uses the default juice) |
| rare | as common | + `move`, `capture` |
| epic | as rare | + `ambient` |
| legendary | as epic | + `check`, `promote` |

### Sprite format

- Horizontal strip, one row. Frame size **80x80** native (a 2x2-square box centred on the target square, so an effect may spill 20px into neighbours). `ambient` uses small particle frames of **8x8** placed by code.
- Same pixel grid as the art: 1 art pixel = 1 board pixel at 1x (phones), 2x on desktop. Never scale by fractions.
- Alpha 0 or 255. No blur, no soft glow; light uses the 3-tone ramps of `style.md`.
- At most 4 colours from the skin palette plus the outline colour.
- Timing is `steps(n)` at 12 fps. Effects start **after** the 180 ms slide, as the default juice does.

### Fair play and readability

- Effects never delay a move, never change timing between skins, and never show information the default skin does not show.
- Layer `over` frames keep the centre 20x20 of the target cell transparent from frame 3 on, so the piece is never hidden for more than 2 frames.
- `check` adds to the core red ring (`--danger`); it never replaces or hides it.
- Opponent skins: the opponent's pieces and squares show only when "Show opponent skin" is on. Proposal: with that setting on, the VFX of a move follow the skin of the player who moved; with it off, your own skin.
- Reduced motion (`prefers-reduced-motion` or `data-motion='reduce'`) and `data-move-effects='off'`: one-shot effects show their `still` frame for 300 ms or nothing; `ambient` is off.

### `fx/fx.json`

```json
{
  "move":    { "file": "move.png",    "frame": 80, "frames": 6,  "fps": 12, "layer": "under", "still": 2 },
  "capture": { "file": "capture.png", "frame": 80, "frames": 8,  "fps": 12, "layer": "over",  "still": 1 },
  "ambient": { "file": "ambient.png", "frame": 8,  "frames": 12, "fps": 8,  "layer": "frame", "max": 6 }
}
```

Only effects that exist are listed. Missing name = default juice.

## 5. `skin.json`

```json
{
  "id": "sakura-blossom",
  "rarity": "common",
  "baseTheme": "light",
  "pieces": true,
  "board": { "--sq-light": "#...", "--sq-dark": "#...", "--sq-sel": "#...", "--board-frame": "url('/art/skins/sakura-blossom/frame.png')" },
  "fx": ["move", "capture"],
  "preview": "preview.png"
}
```

Claude (code) copies `board` into the skin's CSS block and `id`, `baseTheme`, `pieces` into the registry in `web/src/ui/skin.ts`. AI design owns every other token of the block.

## 6. Checklist for one skin (art part)

- [ ] Owner brief for the skin (mood, references) received
- [ ] 2-3 colour directions as a preview page in `docs/design/art/skins/<id>/`; owner picks one
- [ ] Board tokens, frame, 12 pieces drawn; `verify.mjs --skin <id>` passes
- [ ] Contrast checks in section 2 pass (script prints the L* numbers)
- [ ] `preview.png` rendered
- [ ] VFX for the skin's tier drawn, `fx.json` written, preview page plays every effect at 1x and 2x, with and without reduced motion
- [ ] `board-effects.css` hooks for the skin added, edit logged in `report.md`
- [ ] `skin.json` written; `report.md` updated with the hand-off note for Claude (code), AI design and AI sound
- [ ] `npm test` and `npm run build` pass; pushed on `design/ai3-skin-<id>`

## First skins

`sakura-blossom` (common, 3,000 Wpoint) and `royal-crimson` (rare, 8,000 Wpoint). The owner will brief each drawing; no art is started before that.
