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

## Sun / Moon Goddess (`sun-moon-goddess`, epic) — Bàn giao sản xuất (2026-12-13)

Chủ dự án đã duyệt trọn bộ Art (v6 dáng quân cờ đường cong mềm mại + Thánh Điện Song Giới + 12 di tích + khung 360px) và VFX (di chuyển, ăn quân, khung sống + nền/khung chiếm màu thắng/thua). Độ hiếm chốt: **`epic`**.

- **Thư mục tài sản:** `web/public/art/skins/sun-moon-goddess/` (`verify-skin.mjs` **17/17 PASS**: chênh sáng 6 cặp quân **30–36 L\***, ô sáng/tối **37 L\***, alpha nhị phân 0/255).
  - `pieces/{wk,wq,wr,wb,wn,wp,bk,bq,br,bb,bn,bp}.png` (40×40px, đường cong chữ S mềm, đế tiện tròn; Sun = Trắng, Moon = Đen).
  - `board.png` (320×320px, Đài Thiên Văn Song Giới: nửa trên Nguyệt Giới xanh bạc + vi sao đêm, nửa dưới Nhật Giới cẩm thạch ấm + chỉ vàng) + `light.png`, `dark.png` (40×40 fallback).
  - `props/` (8 mẫu di tích 36×36px) + `props-layer.png` (320×320px) + `placements.json` (12 vị trí lệch tâm ô có `vfxAnchorOnBoardPx`).
  - `frame.png` (360×360px, viền 20px, lỗ trong suốt 320×320 tại `(20,20)`, chuyển sắc bạc lam Moon ↔ đồng vàng Sun, 4 góc phù điêu + 4 Vương Miện/Giao Điểm Nhật Thực).
  - `preview.png` (180×180px shop card).
  - `fx/`: 8 strip move/capture (`piece-vfx.json`, đã gắn CSS `.wc-fx` trong `web/src/ui/board-effects.css`) + 6 atlas cảnh nền & khung (`frame-vfx.png`, `frame-win-sun.png`, `frame-win-moon.png`, `idle-ground.png`, `win-white.png`, `win-black.png`, `ground-vfx.json`).
- **Bảng màu bàn giao (cho Role 1 UI & Role 2 Trailer):**
  - **Sun (Trắng — Nhật Điện):** viền `#2e1b13`, bóng `#8a5c36` → `#c7995e`, thân đá cẩm thạch `#ebd2a2` → `#f7e8c6` → `#fff8e2`, lõi vàng nắng `#cf7920` → `#f5ae32` → `#ffda64` → `#fff9cc`.
  - **Moon (Đen — Nguyệt Điện):** viền `#060914`, bóng `#0e162b` → `#192745`, thân hắc diệu `#283d63` → `#476999` → `#84a7d1`, lõi ánh trăng `#1a4c8c` → `#3786db` → `#6eb9fa` → `#e8f9ff`.
  - **Mặt bàn Song Giới:** Nguyệt Giới `#636c89` / `#11182f`, Nhật Giới `#7a6b65` / `#211823`, giao thoa fallback `#6e6b78` / `#171929`.
  - **Token bàn (`skin.json`):** `baseTheme: "dark"`, `--sq-light: #6e6b78`, `--sq-dark: #171929`, `--sq-sel: rgb(245 196 105 / 40%)`, `--last-light: rgb(232 184 96 / 34%)`, `--last-dark: rgb(122 178 240 / 30%)`, `--board-frame: url('/art/skins/sun-moon-goddess/frame.png')`.
- **Gợi ý cho Role 2 (AI Trailer):** lưu trailer vào `web/public/art/skins/sun-moon-goddess/trailer/` (không chạm tài sản bàn/quân/FX). Điểm nhấn cao trào gợi ý: đối lập Song Giới Nhật–Nguyệt, các quân v6 tiêu biểu (`wq`, `bq`, `wk`, `bk`, `wb`, `bb`), nhát chém Trăng Khuyết / Bùng Nổ Mặt Trời (`fx/capture-*.png`), và khoảnh khắc sóng Nhật Quang / Nguyệt Thực tràn chiếm màu toàn bàn (`fx/win-white.png`, `fx/win-black.png`, `fx/frame-win-*.png`).
- **Script tái tạo:** `web/scripts/skin-decor/sun_moon_v6.py`, `sun_moon_board.py`, `sun_moon_vfx.mjs`, `sun_moon_scene_vfx.py`.

## Edits to `board-effects.css`

- 2026-12-13 (Role 3): thêm block `.wc-fx[data-skin='sun-moon-goddess']` cho `move` (7 khung, 750ms) và `capture` (9 khung, 1000ms), tách phe Sun/Moon & nhóm quân nặng/nhẹ bằng `:has()`, ẩn khi `prefers-reduced-motion` / `data-motion='reduce'` / `data-move-effects='off'`.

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

## Cập nhật skin Hoàng Gia (`royal-crimson`, Epic)

- **Lý do chỉnh sửa:** Sửa bảng màu ô cờ cũ (trắng kem trùng quân Trắng, đỏ thẫm trùng phụ kiện Đen), bỏ dải thảm đỏ ở 2 cột giữa gây khó nhìn, thay họa tiết ô cờ và đồng bộ độ sáng phụ kiện 12 quân.
- **Bảng màu bàn cờ mới (`skin.json`):**
  - `--sq-light`: `#b59f88` (nâu cát ấm, `L* ~67`)
  - `--sq-dark`: `#a33f44` (đỏ Hoàng Gia ấm sáng vừa, `L* ~40`; chênh **25 L\*** giữa ô sáng/tối, tách rõ thân quân Đen)
- **Nền bàn cờ & Pattern (`light.png`, `dark.png`, `board.png`):**
  - Bỏ hoàn toàn thảm đỏ giữa; `board.png` (320×320) đồng bộ 8×8 từ `light.png` & `dark.png` (40×40).
  - Pattern **Tứ Diệp (Quatrefoil) + khung thoi ogee nhạt** (pha 12–17% so với nền) để dịu mắt, không tranh nổi bật với quân.
- **12 quân cờ (`pieces/{wk..bp}.png`):**
  - Cả phe Trắng và phe Đen đều dùng phụ kiện **tông sáng đồng nhất**: đỏ Hoàng Gia rõ sắc sáng hơn gốc 1 bậc (`#b81e3a` / `#e02d4c` / `#ff5e78`) và vàng hoàng kim sáng (`#d8a438` / `#f8d878` / `#fff4c2` bên Trắng; `#b88628` / `#f2ca60` / `#fff0b3` bên Đen).
- **Ảnh preview Shop & Script:** Xuất mới `preview.png` (180×180px), script tái tạo `web/scripts/skin-decor/royal_crimson_rework.py` (PNG filter=0).
- **Kiểm định `verify-skin.mjs royal-crimson`:** **17/17 PASS** (`k: 29`, `q: 35`, `r: 34`, `b: 42`, `n: 32`, `p: 38 L*`; ô sáng/tối `25 L*`).

## Nâng cấp UI hiển thị ô đi của quân (toàn bộ skin + Ngày/Đêm)

- **Kích thước & kỹ thuật:** Thay chấm vuông `8×8px` cũ thành **8 sprite pixel art `16×16px`** (`calc(var(--px) * 16)`, viền tối 1px, alpha nhị phân 0/255, PNG filter=0), gắn trực tiếp cho PixelBoard qua `.wcb-sq.tgt::after` trong `web/src/ui/board-effects.css` (script sinh: `web/scripts/skin-decor/move_indicators.py`).
- **Danh sách sprite theo từng skin:**
  - Mặc định Ngày (`[data-theme='light']`): `web/public/art/board/target-day.png` — Ngọc thoi vàng cam (`#ffb82e` / viền `#3d1b0a`).
  - Mặc định Đêm (`[data-theme='dark']`): `web/public/art/board/target-night.png` — Sao 4 cánh xanh ngọc (`#5ceeff` / viền `#101e36`).
  - `sakura-blossom`: `web/public/art/skins/sakura-blossom/target.png` — Lá anh đào xanh tươi (`#36c25b` / viền `#143d22`), xử lý lỗi tàng hình trên ô trắng hồng.
  - `pet-board`: `web/public/art/skins/pet-board/target.png` — Dấu chân thú cưng cam san hô (`#f26344` / viền `#3d1810`).
  - `royal-crimson`: `web/public/art/skins/royal-crimson/target.png` — Hoa bách hợp / Vương miện mini vàng kim (`#ffdc5e` / viền `#331018`).
  - `horrorfic-chess`: `web/public/art/skins/horrorfic-chess/target.png` — Đầu lâu ngà trắng (`#ede4cf` / viền `#0b0810`).
  - `sun-moon-goddess`: tách theo miền bàn cờ qua `[data-sq]` — nửa **Sun** (hàng 1–4) dùng `target-sun.png` (Mặt Trời cam vàng sáng `#ffbe2e` / `#e87814`), nửa **Moon** (hàng 5–8) dùng `target-moon.png` (Trăng Khuyết thon mảnh xanh lam đậm `#20b2e8` / `#0e72b8` kèm 2 chấm sao 1px trắng).
- **Lưu ý cho Role 1:** PixelBoard đã tự nhận toàn bộ 8 sprite mới qua `web/src/ui/board-effects.css`; nếu muốn đồng bộ thêm màu fallback `--target-dot` trên `GameBoard.tsx` (react-chessboard), bám theo mã màu chính ở bảng trên.

## Skin mới: Minimalist (`minimalist`, Legendary — Phi-pixel góc cạnh sắc nét)

- **Trạng thái & định hướng:** Bản nền tảng đã được chủ dự án duyệt đưa lên Shop mở bán & thử nghiệm trước ở bậc **`legendary`** (sẽ tiếp tục phát triển thêm nền trang và nâng cấp bàn cờ bởi người đảm nhận tiếp; toàn bộ ảnh preview & tài liệu bàn giao đã lưu tại `docs/design/art/skins/minimalist/`).
- **Ngoại lệ kỹ thuật (phi-pixel):** Xuất ảnh **vector-sharp** độ phân giải cao (12 quân `256×256px` supersampled 4×, ô `128×128px`, icon ô đi `128×128px`, VFX `128px`/`288px` mỗi frame) kèm `image-rendering: auto` trong `web/src/ui/board-effects.css` (không chạy `verify-skin.mjs` bản 40px pixel art). Khung `frame.png` vẫn giữ đúng `360×360px` (viền `20px`) để khớp `border-image-slice: 20`.
- **Bảng màu (`web/public/art/skins/minimalist/skin.json`):**
  - `--sq-light`: `#d4cab9` (cát ấm Bắc Âu, `L* 81.7`)
  - `--sq-dark`: `#668096` (xanh phiến Bắc Âu sáng vừa, `L* 52.4`; chênh **29.3 L\***)
  - `--sq-sel`: `#d98276` | `--last-light`: `#c9b69a` | `--last-dark`: `#55768f`
  - `--target-dot` & `--capture`: `#e53935` (đỏ kiểu target)
  - 6 cặp quân Concept A (Geometric Faceted): Trắng `#ffffff`/`#e0e6ee`/`#bec8d6` vs Đen `#2b313a`/`#1c2027`/`#0e1116` — chênh **78.3 – 78.8 L\***.
- **Icon ô đi (`target-white.png` & `target-black.png`):** Hình vuông 4 cạnh đều nhau xoay 45°, 2 lớp tách rời không viền (lõi đặc + khung ngoài không nền, màu tương phản theo phe), tự giãn-thu chậm `2.6s` và tự đổi màu theo phe đang chọn trên cả `PixelBoard` & `GameBoard`.
- **Script tái tạo:** `web/scripts/skin-decor/minimalist_skin.py`.

## Skin mới: Picasso (`picasso`, Common — Pixel Art 40×40 + Lập thể Cubism, Art-only)

- **Phạm vi:** Art tĩnh (nền/bàn cờ, 12 quân, khung tranh, ảnh nền trang tĩnh, Shop preview), **không VFX / hoạt ảnh** (`fx: []`). Ảnh preview & tài liệu bàn giao lưu tại `docs/design/art/skins/picasso/`.
- **Bảng màu (`web/public/art/skins/picasso/skin.json`, `rarity: "common"`, `baseTheme: "light"`):**
  - `--sq-light`: `#d8cdb8` (vải toan ngà) | `--sq-dark`: `#3f6a7a` (xanh lam-mòng két trầm; chênh **38 L\***)
  - `--sq-sel`: `#e2a832` | `--last-light`: `#cfc096` | `--last-dark`: `#34787d`
  - Phe Trắng: `#fffaf0`/`#f5edd8`/`#f4cb66`/`#a8d1e7`/`#f2a68d` (viền `#1c1726`); Phe Đen: `#21385e`/`#152238`/`#8f2c36`/`#235463`/`#3e244a` (viền `#0a080f`).
- **Tài sản:** 12 quân `40×40px` (mảng bất đối xứng 2 góc nhìn, Mã *Guernica*, chữ thập Vua tách viền), `light.png`/`dark.png` (`40×40px`), `board.png` (`320×320px`, 6 biến thể cắt mảng lập thể nhạt + hạt vải toan), `frame.png` (`360×360px`, viền `20px` ghép mảng hình thang cắt chéo), `bg-atelier.png` (`480×270px` nền trang tĩnh), `preview.png` (`180×180px`). Script: `web/scripts/skin-decor/picasso_skin.py`.
- **Kiểm định `verify-skin.mjs picasso`:** **17/17 PASS** (`k: 40`, `q: 42`, `r: 45`, `b: 41`, `n: 44`, `p: 43 L*`; ô sáng/tối `38 L*`).



