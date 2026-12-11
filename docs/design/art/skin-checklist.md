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
| `light.png`, `dark.png` | 40x40 | no | textured square tiles (set `"tiles": true` in `skin.json`); plain squares are tokens only |
| `preview.png` | 180x180 | yes | shop card art, see section 3 |
| `fx/<name>.png` + `fx/fx.json` | see section 4 | by rarity | board and piece VFX |
| `board.png` | 320x320 | no | **painted board**: one painting for the whole board with the checker baked in (opaque); replaces `light/dark`. Needs the board-image support asked in `yeu-cau.md` item 5 |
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

| Name | When | Where | Frames | Layer |
|---|---|---|---|---|
| `idle` | always, on every piece of the skin | the piece's own 40x40 cell | loop, 8 frames at 6 fps, desynced per piece | over the piece, outside its silhouette |
| `move` | a piece lands | destination square | max 6 at 12 fps (0.5 s) | under the piece |
| `capture` | a piece is taken | destination square | max 8 at 12 fps (0.67 s) | over the piece |
| `ambient` | always, idle | frame only (desktop) | loop, 8-16 frames at 8 fps | frame layer |
| `check` | king in check | king square | max 8 at 12 fps, plays twice | under the piece |
| `promote` | pawn promotes | promotion square | max 12 at 12 fps (1.0 s) | over the piece |
| `eval-<kind>` | move judgement shown (only if the player turned it on) | the judged move's square | max 12 at 12 fps | over the piece, beside the default icon |
| `result-win`, `result-lose`, `result-draw` | game over | the player's king square | max 24 at 12 fps (2.0 s) | over the piece, under the result dialog |

`<kind>` is one of the judge levels in `web/src/analysis/judge.ts`: `book brilliant great best excellent good inaccuracy miss mistake blunder`.

### Tiers by rarity (owner-approved 2026-12-11)

| Rarity | Board and pieces | VFX added |
|---|---|---|
| common | own squares, frame, pieces | none (uses the default juice) |
| rare | as common | `idle`, `move`, `capture` |
| epic | as rare | `ambient`, `check`, `promote` |
| legendary | as epic | `eval-<kind>` (all 10), `result-win`, `result-lose`, `result-draw` |

### Extra rules for the new effects

- `idle`: only pixels outside the piece silhouette or on its highlight band change; at most 6 pixels change per frame; the silhouette and outline never move. Pieces start at different frames so the board does not pulse in sync. Off in reduced motion.
- `eval-<kind>`: each level keeps its default colour (`--guide-*` tokens) and its default icon; the skin only changes the motion and the decoration. It plays only where and when the default judgement shows, so it adds no information.
- `result-*`: plays once after the game ends, so it is the one exception to the 1.2 s limit (max 2.0 s). The result dialog (AI design) stays on top and is never delayed by it. Reduced motion: one still frame.

### Sprite format

- Horizontal strip, one row. **Every frame is 40x40 native, the size of one square** (owner decision 2026-12-11): the hook layer `.wc-fx` fills exactly one square and the board clips and overlaps neighbours, so nothing may spill outside the cell. `ambient` uses small particle frames of **8x8** placed by code in the board-wide layer.
- Same pixel grid as the art: 1 art pixel = 1 board pixel at 1x (phones), 2x on desktop. Never scale by fractions.
- Alpha 0 or 255. No blur, no soft glow; light uses the 3-tone ramps of `style.md`.
- At most 4 colours from the skin palette plus the outline colour.
- Timing is `steps(n)` at 12 fps. Effects start **after** the 180 ms slide, as the default juice does.

### Fair play and readability

- Effects never delay a move, never change timing between skins, and never show information the default skin does not show.
- Layer `over` frames keep the centre 20x20 of the cell transparent from frame 3 on, so the piece is never hidden for more than 2 frames.
- `check` adds to the core red ring (`--danger`); it never replaces or hides it.
- Opponent skins (owner-approved): the opponent's pieces and squares show only when "Show opponent skin" is on. With it on, the VFX of a move (`move`, `capture`, `check`, `promote`) and the `idle` of the opponent's pieces follow the skin of the player who moved or owns the piece; with it off, everything uses your own skin. `ambient`, `eval-*` and `result-*` always use your own skin.
- Reduced motion (`prefers-reduced-motion` or `data-motion='reduce'`) and `data-move-effects='off'`: one-shot effects show their `still` frame for 300 ms or nothing; `idle` and `ambient` are off.

### `fx/fx.json`

```json
{
  "move":    { "file": "move.png",    "frame": 40, "frames": 6,  "fps": 12, "layer": "under", "still": 2 },
  "capture": { "file": "capture.png", "frame": 40, "frames": 8,  "fps": 12, "layer": "over",  "still": 1 },
  "idle":    { "file": "idle.png",    "frame": 40, "frames": 8,  "fps": 6,  "layer": "over",  "loop": true },
  "ambient": { "file": "ambient.png", "frame": 8,  "frames": 12, "fps": 8,  "layer": "frame", "max": 6 },
  "result-win": { "file": "result-win.png", "frame": 40, "frames": 24, "fps": 12, "layer": "over", "still": 12 }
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
