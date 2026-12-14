/** Kiểm tra ngoại tuyến các ván kẹt. Không gửi nước thật cho phía đang chơi. */
import assert from 'node:assert/strict';
import { cardBlocked, legalMoves, weirdHintPosition, weirdInCheck, withSeen } from '../../../src/weird/game';
import { toMoveInput } from '../../../src/weird/engine';
import { endGhost } from '../../../src/weird/cards/effects/ghost';
import { read, step, start } from './games';

for (const g of read(process.argv[2])) {
  if (g.reason !== 'blocked') continue;
  let s = start(g.id).state;
  for (const a of g.actions) s = step(s, a)!.state;
  const view = weirdHintPosition(s), choices = legalMoves(view).map(toMoveInput);
  const hand = s.cards![s.turn].hand;
  assert(s.cards!.ghost && choices.length && legalMoves(s).length);
  assert(!choices.some(m => step(s, m)));
  assert(hand.every(card => cardBlocked(s, card) !== null));
  // Thử tắt riêng hiệu ứng đi giả, không sửa lịch sử, đồng hồ hoặc thời gian chờ quân.
  const released = withSeen(endGhost(s).state, s.seen.slice(0, -1));
  const recovered = legalMoves(weirdHintPosition(released)).map(toMoveInput).filter(m => step(released, m));
  assert(recovered.length);
  console.log(JSON.stringify({ id: g.id, ply: g.actions.length, actualCheck: weirdInCheck(s),
    visibleCheck: weirdInCheck(view), real: legalMoves(s).length, visible: choices.length,
    turns: s.cards!.ghost.turns, afterRelease: recovered.length }));
}
