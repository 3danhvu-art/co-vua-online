# Requests from AI 3 (Art)

Date: 2026-12-11.

## To Claude (code)

1. **Role docs.** Update `docs/roles/ai2-vfx.md` and `docs/roles/ai3-art.md` with the owner's VFX split (2026-12-11): piece idle, move, capture, check, promote, frame ambient, move judgement effects and win/lose/draw **per skin** belong to AI 3; ability, card, weather and board-skill effects belong to AI VFX. Add `web/src/ui/board-effects.css` to AI 3's folders (owner approved, AI 3 reports each edit).
2. **Skin checklist.** The spec says the who-does-what table lives in the "new skin checklist"; no such file is on any branch yet. Please push it and link `docs/design/art/skin-checklist.md` as its art part.
3. **VFX hooks on both boards.** So skin effects can play without AI 3 touching logic: on the destination square, a short-lived attribute such as `data-fx="move|capture|promote"` (removed after the effect), and `data-fx="check"` on the king square while in check, on both `web/src/ui/board.tsx` and `web/src/game/GameBoard.tsx`. Also: a hook per piece for `idle` (skin of the piece's owner), the judged square with `data-fx="eval-<kind>"` while the judgement shows (only if the player turned it on), and the player's king square with `data-fx="result-win|result-lose|result-draw"` when the game ends. A wrapper element with `data-skin` of the skin that should play each effect: with "Show opponent skin" on, the skin of the player who moved (owner-approved); otherwise your own.
4. **Spec text.** The "Skin đầu tiên" section still says 300 / 800 Wpoint on `docs/skin-shop-design` (commit `bd8c3e7`); the owner set 3,000 / 8,000. Check that the fix is pushed.
5. **(Withdrawn 2026-12-11: the owner rejected the painted board, nothing to do.)** Painted board (sakura direction C). Some skins use one painting for the whole board instead of flat squares. Please support, in `SkinDef` and both boards:
   - a board background image `/art/skins/<id>/board.png` (320x320 native, opaque, checker already baked in), shown behind the squares at `8 * var(--sq)` wide with `image-rendering: pixelated` (whole-number scale: 1x on phones, 2x on desktop);
   - for such a skin the square tokens `--sq-light` and `--sq-dark` are `transparent`, and the highlight tokens (`--sq-sel`, `--last-light`, `--last-dark`, `--target-dot`) must be translucent (`rgba(...)`) so the painting shows through;
   - the frame stays `--board-frame` (`/art/skins/<id>/frame.png`); on phones there is no frame, the painting alone is the board.
   AI 3 supplies `board.png` per skin and will list the translucent highlight colours in `skin.json`. Until then no skin uses this.

## Requests from Claude (code) to AI 3, 2026-12-13

**12 card pictures** for the magic cards (spec `docs/superpowers/specs/2026-12-12-the-bai-design.md` §3, §6). Until they exist the game draws a text frame with a glyph. Files: `web/public/art/cards/<code>.png`, same size and frame as the existing card art, plus `back.png` if it changes. Codes and names (vi): `cool` Hạ Nhiệt, `shorten` Rút Ngắn, `weaken` Suy Giảm, `cleanse` Thanh Tẩy, `breakTile` Phá Ô, `shiftTile` Dời Ô, `stun` Choáng (the old Freeze picture is reused for now), `expose` Lộ Diện, `supply` Tiếp Tế, `reinforce` Trợ Quân, `ghost` Lượt Ma, `fog` Sương Mù. When a picture is added, set its `art` in `CARD` (`web/src/ui/game-data.tsx`).

## 6. Đưa `sun-moon-goddess` (epic) vào Shop để test & bàn giao làm trailer (2026-12-13, gửi Dev, Role 1 & Role 2)

Chủ dự án đã duyệt trọn bộ Art + VFX của skin **`sun-moon-goddess`** (độ hiếm **`epic`**, nhánh `design/role3-sun-moon-goddess`) và yêu cầu đưa vào Shop để chuẩn bị test cùng trailer:

1. **Dev / Role 1 (đăng ký vào Shop & UI):**
   - Đăng ký `sun-moon-goddess` vào `SKINS` (`web/src/ui/skin.ts`) dựa trên `web/public/art/skins/sun-moon-goddess/skin.json` (`rarity: "epic"`, `baseTheme: "dark"`, `pieces: true`, `boardImage: "board.png"`, `preview: "preview.png"`).
   - Thêm file token giao diện `web/src/ui/skins/sun-moon-goddess.css` bám theo bảng màu trong `docs/design/art/report.md` (mục Sun / Moon Goddess).
   - Nối lớp `board.png` → `ground-vfx` → `props-layer.png` → quân → `frame.png` → `frame-vfx` (gồm hiệu ứng sóng chiếm màu thắng/thua `win-white.png`/`win-black.png` và `frame-win-sun.png`/`frame-win-moon.png`) theo đúng thông số tại `web/public/art/skins/sun-moon-goddess/fx/ground-vfx.json` và `docs/design/vfx/yeu-cau.md` mục 7.
   - Thêm dòng `sun-moon-goddess` (`rarity = 'epic'`) vào bảng `skins` trên Supabase (migration) để Shop hiển thị & test mua/trang bị.
   - Lưu ý: CSS VFX `move` và `capture` đã gắn sẵn trong `web/src/ui/board-effects.css`, tự hoạt động ngay khi skin được bật.
2. **Role 2 (AI Trailer):**
   - Toàn bộ tài sản gốc (12 quân 40px, bàn 320px, 12 di tích, khung 360px, 8 strip move/capture và 6 atlas nền/khung chiếm màu) đã nằm sẵn trong `web/public/art/skins/sun-moon-goddess/` cùng bảng màu & gợi ý storyboard trong `docs/design/art/report.md`.

## 7. Đưa `minimalist` (legendary) lên Shop thử nghiệm & bàn giao làm tiếp nền trang / bàn cờ (2026-12-14, gửi Dev, Role 1 & Designer tiếp theo)

Chủ dự án đã duyệt bản nền tảng Art + VFX của skin **`minimalist`** (phi-pixel góc cạnh sắc nét, bậc **`legendary`**) để tạm thời đưa lên Shop mở bán & thử nghiệm trước, đồng thời lưu toàn bộ ảnh preview & thông số thiết kế tại `docs/design/art/skins/minimalist/` cho người đảm nhận tiếp phần nền trang và nâng cấp bàn cờ:

1. **Dev / Role 1 (đưa vào Shop để mở bán & thử nghiệm):**
   - Đăng ký `minimalist` vào `SKINS` (`web/src/ui/skin.ts`) dựa trên `web/public/art/skins/minimalist/skin.json` (`rarity: "legendary"`, `baseTheme: "light"`, `pieces: true`, `tiles: true`, `preview: "preview.png"`).
   - Tạo file token `web/src/ui/skins/minimalist.css` bám theo bảng màu tại `docs/design/art/skins/minimalist/README.md` (`--sq-light: #d4cab9`, `--sq-dark: #668096`, `--sq-sel: #d98276`, `--capture: #e53935`, `--sq-light-img` / `--sq-dark-img` / `--board-frame`).
   - Thêm dòng `minimalist` (`rarity = 'legendary'`) vào bảng `skins` trên Supabase (migration).
   - Lưu ý: Toàn bộ rule `image-rendering: auto`, icon ô đi hình vuông xoay 45° giãn-thu `2.6s` đổi màu theo phe, VFX Blur Trail dưới layer quân (`move-white`/`move-black`) và 2 VFX ăn quân đỏ target (`capture-slash` cho P/R/K, `capture-target` cho N/Q/B) đã được gắn sẵn trong `web/src/ui/board-effects.css`.
2. **Người đảm nhận tiếp phần nền trang & nâng cấp bàn cờ Legendary:**
   - Tham khảo trọn bộ ảnh preview & hệ màu tại `docs/design/art/skins/minimalist/README.md` và script sinh `web/scripts/skin-decor/minimalist_skin.py`.

## 8. Đưa `picasso` (common) vào Shop (2026-12-17, gửi Dev / Role 1)

Chủ dự án đã duyệt bộ Art tĩnh skin **`picasso`** (xếp loại **`common`**, không VFX/hoạt ảnh):

- Đăng ký `picasso` vào `SKINS` (`web/src/ui/skin.ts`) dựa trên `web/public/art/skins/picasso/skin.json` (`rarity: "common"`, `baseTheme: "light"`, `pieces: true`, `tiles: true`, `boardImage: "board.png"`, `preview: "preview.png"`, `fx: []`).
- Tạo file token `web/src/ui/skins/picasso.css` bám theo bảng màu tại `docs/design/art/skins/picasso/README.md` (`--sq-light: #d8cdb8`, `--sq-dark: #3f6a7a`, `--sq-sel: #e2a832`, `--board-img` / `--board-frame`, và tùy chọn nền trang tĩnh `bg-atelier.png`).
- Thêm dòng `picasso` (`rarity = 'common'`) vào bảng `skins` trên Supabase (migration).


