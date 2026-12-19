import { Chess, type Move } from 'chess.js';
import { STANDARD_CHESS_ADAPTER } from '../analysis/adapter';

/** A cheap prerequisite only. The deep judge, not this filter, decides the grade. */
export function couldBeLiveBrilliant(move: Move | undefined): boolean {
  if (!move) return false;
  const before = new Chess(move.before);
  const after = new Chess(move.after);
  return !after.isCheckmate() &&
    STANDARD_CHESS_ADAPTER.countLegalMoves(before) > 1 &&
    STANDARD_CHESS_ADAPTER.detectSacrifice(before, after, move) !== null;
}
