import { other, type WeirdState } from './board';
import { isGhostActive, legalMoves, playAction, toMoveInput, viewMoves, weirdStatus } from './game';
import { applyMove, inCheck, type WeirdMove } from './moves';
import { envOf } from './weather/env';

// A forced defense can leave the king exposed to a quiet rook/queen move.
// Select checks cheaply, then verify the actual view, weather, hand and outcome.
// Return undefined for no confirmed mate and null on interruption.
export function mateAfterDefense(s: WeirdState, visit: () => boolean): WeirdMove | null | undefined {
  if (s.extra !== null || s.cards?.pendingRevive || isGhostActive(s) || weirdStatus(s).over) return;
  const enemy = other(s.turn);
  const env = envOf(s);
  const visible = viewMoves(s);
  for (const m of legalMoves(s)) {
    if (!inCheck(applyMove(s, m).state.board, enemy, env)) continue;
    if (!visible.some(v => v.from === m.from && v.to === m.to && v.kind === m.kind && v.promotion === m.promotion)) continue;
    if (!visit()) return null;
    const step = playAction(s, toMoveInput(m));
    if (!step || step === 'forbidden') continue;
    const end = weirdStatus(step.state);
    if (end.over && end.reason === 'checkmate' && end.winner === s.turn) return m;
  }
}
