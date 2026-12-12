# AI 3 (Art) status report

Date: 2026-12-11. Branch: `design/ai3-skin-checklist` (merged with latest `main`). For: Claude (code), AI design (UI), AI VFX, AI sound, project owner.

## TL;DR

- The default art set (template style, night board default, day board in `board/day/`) is **on `main`**. Nothing changes for it.
- Skin shop plan read: `docs/superpowers/specs/2026-12-11-board-skin-shop-design.md` and `docs/superpowers/plans/2026-12-11-skin-foundation.md` (branch `docs/skin-shop-design`).
- New: **[`skin-checklist.md`](skin-checklist.md)**, the art part of the "new skin checklist" (files, sizes, preview, VFX format, fair-play rules, step list). The checklist named in the spec is not on any branch yet; merge this file into it when it exists.
- New: `style.md` sections 8 (skins) and 9 (**VFX style shared by AI 3 and AI VFX**).
- No art drawn for skins yet: the owner will brief each skin first.

## Decisions by the owner (2026-12-11)

1. **VFX split.** AI 3 owns board and piece VFX per skin: piece idle, move, capture, check, promote, board ambient, move judgement effects, win/lose/draw. AI VFX owns ability, card, weather and board-skill effects (the same for every skin) and the playback stage.
2. **AI 3 may edit `web/src/ui/board-effects.css`** for skin effects and reports every edit in this file.
3. Skin prices follow the spec's price table: common 3,000, rare 8,000, epic 15,000 Wpoint; legendary only from events or top-up.
4. **Skin effects are 40x40 per square** (decision 2026-12-11, because the board clips and overlaps neighbouring squares).
5. **VFX tiers:** common = none; rare = piece idle + move + capture; epic = + frame ambient + check + promote; legendary = + move judgement effects (only if the player turned judgement on) + win/lose/draw.
6. **Show opponent skin:** move VFX follow the skin of the player who moved.

## New art (2026-12-11): ability badges and weather icons

Owner asked for the 11 ability v2 badges and the weather icons, in the "sticker" look of the move-judgement icons (`art/analysis/`).

| File | Size | Content |
|---|---|---|
| `web/public/art/icons/<code>.png` | 24x24 | `shield break jump boom confident zombie castle struggle quick fear bash` (desktop) |
| `web/public/art/icons/small/<code>.png` | 12x12 | the same 11 (phone; answers AI 1's request for 12x12 icons) |
| `web/public/art/icons/<ice lava portal>.png` | 24x24 | weather icons (`lava` = volcano, `portal` = violet ring, `ice` = snowflake) |

- Style: ink outline `#251a28` + cream ring `#f6e8c5`, 3-tone fills, light from the left; details in `style.md` section 6. Preview: `docs/design/art/badges/index.html`. Generator: `tools/gen-badges.mjs`. `verify.mjs` passes (52 files).
- Colour = ability category (buff green, turn blue, attack red, range gold), matching `--chip-*`. The **shape** names the ability, so no icon relies on colour alone.
- **For Dev / AI 1:** replace the letter chips (`.wc-badge`) with `<img>`: desktop `/art/icons/<code>.png` shown at **24px (1x)**, phone `/art/icons/small/<code>.png` at **12px (1x)**, `image-rendering: pixelated`, keep the ability name in `title`/`aria-label`. Weather panel can use `/art/icons/<ice|lava|portal>.png` at 24px (Ice Age may stop borrowing `blizzard`). The old v1 icons `range block slow drag` are no longer used by the rules and stay only until Dev removes them.
- Not done: a separate logo (AI 1 marked it optional).

## Sakura Blossom: final art set (2026-12-11), ready for hand-off

Owner's final pick: pieces = direction C (redrawn), squares = texture option one (washi paper + linen), frame = relief frame with twining cherry branches, **soft deep-plum** palette (owner round 3: the soft layout of demo frame two, in the deep colours of demo frame one). Branches and flowers now stay inside the wood, clear of the outer margin: the centre line moved inward, the swing and shadow offset shrank, the outer edge is mid plum with a mauve margin so dark ink no longer merges with it, shadows are a soft plum instead of near-black.

- Files: `web/public/art/skins/sakura-blossom/` = `pieces/<12>.png` (40x40), `light.png`, `dark.png` (40x40 textured tiles), `frame.png` (360x360), `preview.png` (180x180 for the shop card), `skin.json`. Generator `tools/gen-sakura-final.mjs`; check `node docs/design/art/tools/verify-skin.mjs sakura-blossom` passes (17 files).
- Checks printed by the script: white/black pieces differ by 30-41 L* per pair (rendered, outline included; base body tones differ by 64), light/dark squares differ by 21 L*, frame hole transparent, alpha binary, pieces keep column 0 and 39 clear.
- Changes since the demo: the king got a gold crown rim so it no longer reads like the queen; petal colours were widened between the two sides (white petals lighter, black petals darker) for the contrast above.
- `skin.json`: id `sakura-blossom`, rarity `common`, `baseTheme` `light`, `pieces: true`, `tiles: true` (use `light.png`/`dark.png` as the square background; the `--sq-*` tokens are their flat averages for places that need a colour), highlight tokens `--sq-sel` `#8fd4a8` (leaf green: gold would vanish on pink), `--last-light` `#fff0a8`, `--last-dark` `#e9c46a`. No VFX (common tier).
- **For Claude (code):** add `sakura-blossom` to `SKINS` (`baseTheme: 'light'`, `pieces: true`) and the tile images to the board CSS (the skin needs `light.png`/`dark.png` as square backgrounds, not only colours: please confirm the boards can take a tile background per colour; if not, say so and I will bake an average colour instead). Name and description strings are yours. Keep the skin inactive until sound and UI tokens exist.
- **For AI design:** your tokens for `[data-skin='sakura-blossom']` should come from the same palette: plum `#5a2a3e` / `#1f0e1d`, petal pink `#ffbcd0`, cream `#fff0f5`, leaf green `#8fd4a8`, honey `#ffd56f` for gold details. Light base theme.
- **For AI sound:** mood is dreamy and healing, a calm contrast to the battle feel of the game: soft bells, kalimba or koto-like plucks, light wind; avoid hard impacts.
- Reference files (not for release): demo directions in `docs/design/art/skins/sakura/`, painted board in `.../board/`, texture options in `.../texture/`.

## Sakura direction C, round 2 (2026-12-11): textured squares + relief frame

The painted board was **rejected** by the owner (files under `skins/sakura/board/` are kept only as reference, not for release). New direction: textured squares and a frame where cherry branches and blossoms twine around the rail with a raised feel.

- Frame (`frame.png`, 360x360, hole transparent, checked in the generator): two branches (thick and thin) twine around the whole rail and cross over and under each other, five-petal blossoms, leaves and buds with drop shadows, light from the top-left, big blossoms on the four corners.
- Squares: smooth textures with no motif, so repetition is not noticeable; a 1px raised bevel on every tile. Option one: washi paper + linen, plum wood frame. Option two: pearl + rose quartz, ivory wood frame. Light/dark squares differ by 21 / 28 L* (need 12).
- Preview: `docs/design/art/skins/sakura/texture/index.html`; files per option in `texture/<one|two>/` (`light.png`, `dark.png`, `frame.png`, `preview.png`). Generator: `tools/gen-sakura-texture.mjs`.
- Phone: textures only (no frame). No code change needed: this uses the existing tile and frame slots.

## Sakura direction C chosen (2026-12-11): painted board, two scene options (REJECTED, reference only)

Owner chose direction C (redrawn pieces) and asked for the board to be **one miniature painting**, not a repeated tile pattern, under a soft wash so the squares still read.

- Scene 1 `lake`: spring lake at dusk (mountain, sun, pagoda island echoing the rook, torii, big cherry tree on the left).
- Scene 2 `pond`: koi pond seen from above like a map (pond, koi, lilies, stepping stones, cherry canopies over two corners).
- Preview: `docs/design/art/skins/sakura/board/index.html`. Files per scene in `board/<lake|pond>/`: `board.png` (320x320, painting + wash + **checker baked in**, opaque), `scene.png` (painting + wash only), `frame.png` (plum frame with blossom corners), `preview.png` (framed board with the C pieces). Generator: `tools/gen-sakura-board.mjs` (shared code in `tools/sakura-lib.mjs`).
- Readability: mean L* of light vs dark squares differs by 25 (need 12); hues of the painting are kept (light squares are lifted toward white, dark squares dimmed with a violet tint).
- Phone: the same 320x320 painting, no frame. Desktop: 2x.

**Needs code (see `yeu-cau.md`)**: a painted board is a new kind of skin asset. The board needs a background image behind transparent squares.

## Sakura skin: three demo directions (2026-12-11, no effects yet)

Mood: dreamy and healing, a calm contrast to the battle and survival feel of the game. Light base theme, pink on plum, reference: the pixel cherry tree the owner sent.

- **A. Blossom pieces:** pieces carry the detail (pink blossoms, petal collar, flowered crown balls); board plain pink on plum wood.
- **B. Blossom board:** petals on every square, a flowering branch around the frame, blossom corners; pieces only recoloured, with a pink collar and one petal dot.
- **C. Redrawn pieces:** flower pawn, pagoda rook, bud bishop, horse with a blossom mane, bloom queen, cherry-tree king; plain board.

Preview: `docs/design/art/skins/sakura/index.html` (files per direction in `a/ b/ c/`). Generator: `tools/gen-sakura.mjs` (writes only under `docs/design/art/skins/sakura/`, nothing goes to `web/public/art` until the owner picks). Piece silhouettes moved to `tools/shapes.mjs` (shared with `gen-final.mjs`, output unchanged). Contrast: white/black piece bodies differ by 64 L* (need 35); light/dark squares by 17 / 20 / 23 L* (need 12).

## Plan for skins (art)

1. Owner briefs a skin; AI 3 makes 2-3 colour directions; owner picks one.
2. AI 3 draws squares, frame, 12 pieces, preview, and the VFX of the skin's tier, into `web/public/art/skins/<id>/`, with `skin.json` and `fx/fx.json`.
3. AI 3 adds the skin's hooks to `board-effects.css`, logs it here, pushes `design/ai3-skin-<id>`.
4. Claude (code) wires the registry and sets `active` when every part (art, UI tokens, sound) is in.

First skins: `sakura-blossom` (common) and `royal-crimson` (rare).

## For Claude (code)

- Per skin you get `web/public/art/skins/<id>/skin.json`: `id`, `rarity`, `baseTheme`, `pieces`, board tokens (`--sq-light`, `--sq-dark`, `--sq-sel`, `--board-frame`), list of VFX. Copy `id/baseTheme/pieces` into `SKINS` and the board tokens into the skin's CSS block.
- Requests (also in [`yeu-cau.md`](yeu-cau.md)): update `docs/roles/ai2-vfx.md` and `ai3-art.md` with the VFX split; hooks on both boards so skin VFX can play (idle, move, capture, check, promote, judgement, result); push the skin checklist and link this file.

## For AI design (UI)

- Legendary skins play `result-win/lose/draw` (max 2 s, centred on the player's king) when a game ends. Your result dialog stays on top and must not wait for it.
- Move judgement effects keep your `--guide-*` colours and the default icons.

- You own every token of `[data-skin='<id>']` except the board tokens listed above.
- The shop card uses `preview.png` (180x180 native: board corner with frame and 4 pieces), shown at 1x on phones and 2x on desktop.

## For AI VFX

- Read `style.md` section 9 before drawing: 12 fps `steps()`, binary alpha, 3-tone ramps, max 1.2 s, max 80x80 per square, weather hues reserved, never hide a piece for more than 2 frames, reduced-motion fallback.
- Move, capture, check and promote **per skin** are AI 3's. The default juice in `board.css` stays as the baseline for every skin. If your playback stage (`web/src/vfx/index.ts`) can also play sprite strips with `fx.json` (format in `skin-checklist.md` section 4), skin effects can run on it instead of CSS; tell AI 3 and Claude (code).

## For AI sound

- Each skin has its own 13 WAV files (spec). Ask the owner for the mood brief of each skin; AI 3's colour direction page for that skin (`docs/design/art/skins/<id>/`) can be the shared reference.

## Edits to `board-effects.css`

None yet.

## Files

| Path | Content |
|---|---|
| `web/public/art/{pieces,board,board/day,cards,icons}/` | default set (on `main`) |
| `docs/design/art/skin-checklist.md` | art part of the skin checklist |
| `docs/design/style.md` | style guide; sections 8-9 new |
| `docs/design/art/yeu-cau.md` | requests to other roles |

## Risks

0. `ambient` is a board-wide layer placed after the grid on both boards, while the wooden frame is a `border-image` on the wrapper. Whether the layer can reach the frame area (and whether it shows at all on phones, where there is no frame) must be measured in the browser before the first epic skin; if not, ambient moves onto the squares' edges.

1. Two board components (`board.tsx` pixel board and `GameBoard.tsx` react-chessboard) need the same VFX hooks; effects may look different until both are wired.
2. Phone has no frame, so `ambient` (frame only) does not show on phones; a skin's identity on phones is squares + pieces + one-shot VFX.
3. `royal-crimson` sits close to the check/danger red; its board VFX must shift toward wine or gold.

## Logo demos (2026-12-12, awaiting owner pick)

Three directions in `docs/design/art/logo/`, generated by `node docs/design/art/tools/gen-logo.mjs`. Overview: `logo/overview.png`.

- **A, vector minimal** (`a-vector/`): a W drawn as four knight L-hops over a 5x3 board patch. SVG, stroke-based (expand strokes for the final master).
- **B, pixel logo** (`b-pixel/`): ivory knight from the default set + honey sparks + 5x7 pixel wordmark on two lines (`logo.png`, 72x68), and a 48x48 `icon.png`. Native size, scale by whole numbers only.
- **C, classic badge** (`c-badge/`): knight silhouette in a round honey badge with the wordmark. SVG.

Demo only: nothing here is wired into `web/`. Wordmark letters in A and C are constructed stroke paths, not a licensed font. No trademark search done.

### Pixel logo round 2 (owner chose direction B)

`node docs/design/art/tools/gen-logo-pixel.mjs`, overview `logo/overview-pixel.png`. Each folder has `logo.png` (72x68) and `icon.png` (48x48), native size, whole-number scaling only.

- `b2-rook/`: rook piece with a lit honey window.
- `b3-board/`: no piece; a 3x3 board whose centre square floats out of place (the "weird" idea), with a knight-hop L on it.
- `b4-letter/`: chunky honey W on a checker strip.

### Pixel logo round 3 (owner: B2/B3/B4 did not fit)

Critique of round 2 (logo-design skill, critique pass): rook = generic, no "weird"; board = too many parts, the L read as a clock; W = glossy candy letter, repeats the W of the wordmark. Round 3 keeps one idea per mark, fewer parts, bigger shapes. Same generator (`gen-logo-pixel.mjs`), overview `logo/overview-r3.png`.

- `r3-wizard/`: rook tower in a honey wizard hat, one lit window.
- `r3-jump/`: 2x2 board, one honey square leaps out and leaves a hole.
- `r3-hops/`: the W of the name as five landing squares joined by four knight hops (the pixel version of vector concept A).

Owner decision (2026-12-12): the **wizard rook** (`logo/r3-wizard/`) is kept on file as a candidate; the current logo stays unchanged for now. Nothing here is wired into `web/`.

## Royal Crimson: base art set (2026-12-12, rare)

Owner brief: royal court, crimson velvet + gold. `node docs/design/art/tools/gen-royal.mjs`, check with `verify-skin.mjs royal-crimson` (OK, 17 files).

- Pieces (round 5, owner feedback on round 4): `tools/royal-v5.mjs`, a different outfit and material per piece on the default structure, drawn a little larger (margin 2). Pawn = the default pawn in its side colour with a steel kettle helm (gold brim), a crimson scarf, holding a short spear (no body armour); rook = brass fortress armour with battlement helm and crimson tower tabard; bishop = hooded mage (teardrop hood with the crimson slit, shadowed face, gold stole); knight = default head with a narrow steel chanfron on the nose, black dot eye set back clear of it, crimson mane, caparison; king = royal silk robe, a big gold crown growing straight out of the body with a cross, gold belt with a crimson brooch, crimson hem panel (no armour, no hat line); queen = the default queen form (cup crown, five gold balls) in silk, with a crimson mantle hanging from gold clasps at mid-height, a gemmed gold crown band and a gold necklace with a crimson pendant. Every piece now stands on one seamless foot in its own material that flares into the plinth like the default set, with a thin gold inlay (no separate rim). White side = light materials and bright crimson; black side = dark materials with bright gold and bright crimson accents (owner: easier to see); the black knight's eye is white. White/black differ by 28+ L* per pair. Rounds 2-4 (`piece()`, `royal-chars.mjs`, `royal-armor.mjs`) are kept for reference only.
- Squares (round 2, owner: royal carpet, a runner carpet from the black king and queen to the white ones): `board.png` (320x320) = carpet squares (woven ground and a fine diamond lattice, no dots) with a red-carpet runner down the d and e files after the owner's reference: red woven field (light/dark reds keep the checker), an ogee lattice under the checker after the owner's second reference (one lantern and one quatrefoil medallion with spikes per square, lines meeting the neighbours' at the square edges so the pattern flows from square to square), a slim gold-and-dot border on both long sides, and a gold acanthus flourish at both ends (fleur-de-lis centre with a crimson knot, scrolls rolling into spirals, small leaves, an end bar); still checkered so moves read; symmetric under a 180 degree turn. Needs board-image support (`yeu-cau.md` item 5, reopened); until then `light.png` / `dark.png` are the plain carpet tiles (no runner). Light/dark 54 L* apart.
- Frame (round 2, owner: richer and bolder, heavy top-left and bottom-right): deep wine-mahogany rail with gold inner line; straight runs carry a raised gold rod and a gold lozenge with a crimson centre on every square centre; top-left and bottom-right corners carry a gold crest plate with four lobes and a big gem, plus scrolling gold vines with curls, leaves, two gems and a spear tip running ~120 px along both edges; top-right and bottom-left carry a single gem stud. Pieces confirmed by the owner (2026-12-12). Frame and carpet board approved by the owner (2026-12-12). Still to do for the rare tier: VFX idle, move, capture. Desktop only, as the other frames.
- Manifest: `rarity: rare`, `baseTheme: dark`, `fx: []`. **Rare tier still needs its VFX (idle, move, capture); not drawn yet.**
- Colour note: board VFX must avoid check/danger red; use gold and wine.
- Same open points as sakura: Claude (code) registers the skin in `SKINS` and confirms tile-image support.
