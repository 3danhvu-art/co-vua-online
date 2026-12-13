# Final whole-branch review: fix report

Branch feat/the-bai, base 9505821.

## Changes per item

1. **VFX leaks (Critical).** `WeirdBoard.tsx`: `<WeirdVfx state={shown}>` (the viewer's `weirdView`, real state only when `reveal`), so status loops and wall/chill sprites follow the view. `gameView.tsx`: new `shownShots(before, after, move, events, viewer)` drops events hidden by `eventHidden` before `shotsOf`; `useWeirdGame` uses it.
2. **Check on a hidden King.** Shared `weirdCheckHidden(state, viewer)`: the enemy King is in real check and its square is in `hiddenFrom(state, viewer)`. Web: `actionNotation` strips '+' (engine notation is unchanged), `shownStatus` sets `check: false` (useWeirdGame returns the masked status, so WeirdBot and WeirdLocal status lines and check frames are masked), and the check sound is skipped for the listener (the mover in hot-seat, the fixed viewer vs bot). **Ruling U:** `cardTargets(state, card, real = false)` keeps targets whose check lands on a King hidden from the player. `cardBlock(…, real)`, and `cardsCanAct` uses `real = true`, so end-of-game and "can act" logic still use real targets (no hung games). `playCard` returns `'forbidden'` via the new `cardGivesCheck`.
3. **§3.4.1 message.** Shared `weirdForbiddenReason(state, action)`: `'controlled'` for card actions, and for moves that are legal once the hidden pieces are removed (King onto a hidden-controlled square, pinned by a hidden piece). Otherwise `'effect'`. `ForbiddenDialog` takes `reason`. New keys `weirdLocal.cannotMove` / `weirdLocal.controlledWarning` in all 5 locales (English outside vi). The old "Không thể ăn…" text stays for `'effect'`.
4. **Ruling V.** In `shiftTile.apply`, a real King on the destination means no effect. The card still counts as played (hand −1, played +1, turn passes).
5. **§2.4.** `expose.targets` filters `envOf(state).walls`.
6. **viewStuck.** It now checks the view's non-pass moves first and returns early. Only after that does it generate real moves and run `cardsCanAct`. The boolean result is identical.
7. **Card names in the move list.** `actionNotation` gives `[Choáng g8]`, `[Trợ Quân d3]`, `[Đổi bài]`, `[Lượt Ma]` / `[Lượt Ma e2-e4]` (owner only), all through i18n (`CARD[...].name`, `cards.swapTitle`).
8. **Known Trợ Quân.** The tag shows `⌛n` when `p.known`. `pieceInfo(…, viewer)` shows "Trợ Quân chờ n lượt" to the owner, or to both sides when known (replay shows the real info).
9. **Hint.** In WeirdLocal the hint button and panel are hidden during the side-to-move's own Lượt Ma turn. WeirdBot has no hint panel.
10. **Jump over a decoy.** `jumpsDecoy` sends a jump whose path crosses a decoy through `onDecoy`, so it becomes a real move. The decoy stays.
11. **Bot fallback.** `useWeirdBot.applyBotActions`: if `applyBotTurn` throws (no real move), `realCardAction` tries the costsMove cards in hand with real targets (Trợ Quân tries q, r, b, n, p). A Lượt Ma fallback is followed by an empty ghost move.

Spec: added Ruling U (§2.4) and Ruling V (§3.5), both "(Claude, khi làm)". Replaced the "chỉ khi" hand-off sentence in §4 with the Ruling R wording ("mỗi lần đổi lượt" in card games) and removed the now-redundant duplicate bullet.

## Tests (RED → GREEN)

- Shared: `shared/src/weird/cards/rulings.test.ts` (items 2-U, 3, 4, 5, 10, plus weirdCheckHidden).
  - RED: `cd shared && npx vitest run src/weird/cards/rulings.test.ts`: `Tests  6 failed | 1 passed (7)`. Failures: cardTargets `[]` vs `[['e2']]`; `weirdForbiddenReason is not a function` (×2); Dời Ô tiles `[[43]]` vs `[[27]]`; expose targets include b8; `jump: forbidden`.
  - GREEN: `Tests  8 passed (8)`. The weirdCheckHidden test was written right after its implementation, so it has no recorded RED.
- Web: `web/src/weird/hiddenLeaks.test.tsx` (items 1, 1b, 2 notation/status, 3, 7, 8) and `WeirdLocal.cards.test.tsx` (item 7 in UI, item 9).
  - RED (web sources stashed to HEAD): `npx vitest run src/weird/hiddenLeaks.test.tsx src/weird/WeirdLocal.cards.test.tsx`: `Tests  10 failed | 13 passed (23)`.
  - GREEN: `Tests  23 passed` (after fixing a test fixture id, so `sideOf` sees a white starting square).
- Web: `useWeirdBot.test.tsx` (item 11). RED: `Error: Weird bot: không có nước đi được (ván đã xong?)`, `1 failed | 32 passed (33)`. GREEN: `33 passed (33)`.

## Full verification

- `npx tsc -p shared --noEmit && npx tsc -p web --noEmit && npx tsc -p server --noEmit`: OK.
- `cd shared && npx vitest run` (run alone): `Tests  1 failed | 347 passed (348)`. The single failure is the known load-only timeout `weather/replay.test.ts` "ván tự chơi 400 nước…" (`expected 10011 to be less than 10000`). Re-run alone it passes: `Tests  4 passed (4)`, 8.07s. standard/levels did not time out this run.
- `cd web && npx vitest run --testTimeout=180000`: `Test Files  64 passed (64)`, `Tests  596 passed (596)`.
- `cd web && npm run build`: built. Only the existing chunk-size warning.

## Concerns

- Hot-seat check sound: the "listener" is taken to be the mover, because the hand-off screen comes after the sound. Notation and status use the side to move as the viewer, as before.
- `weirdForbiddenReason` classifies by "legal once hidden pieces are removed". A forbidden move caused by both a hidden piece and a capture effect gets 'effect'.
