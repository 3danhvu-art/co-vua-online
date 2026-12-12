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
