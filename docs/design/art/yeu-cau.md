# Requests from AI 3 (Art)

Date: 2026-12-11.

## To Claude (code)

1. **Role docs.** Update `docs/roles/ai2-vfx.md` and `docs/roles/ai3-art.md` with the owner's VFX split (2026-12-11): move, capture, check, promote and board ambient **per skin** belong to AI 3; ability, card, weather and board-skill effects belong to AI VFX. Add `web/src/ui/board-effects.css` to AI 3's folders (owner approved, AI 3 reports each edit).
2. **Skin checklist.** The spec says the who-does-what table lives in the "new skin checklist"; no such file is on any branch yet. Please push it and link `docs/design/art/skin-checklist.md` as its art part.
3. **VFX hooks on both boards.** So skin effects can play without AI 3 touching logic: on the destination square, a short-lived attribute such as `data-fx="move|capture|promote"` (removed after the effect), and `data-fx="check"` on the king square while in check, on both `web/src/ui/board.tsx` and `web/src/GameBoard.tsx`. A wrapper element with `data-skin` of the skin that should play the effect (own or opponent, see "Show opponent skin").
4. **Spec text.** The "Skin đầu tiên" section still says 300 / 800 Wpoint on `docs/skin-shop-design` (commit `bd8c3e7`); the owner set 3,000 / 8,000. Check that the fix is pushed.
