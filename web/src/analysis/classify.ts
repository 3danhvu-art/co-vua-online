import type { Facts } from './facts';
import { VALUE } from './material';
import { type MoveKind, winChance } from './judge';

export function classify(f: Facts): MoveKind {
  if (f.mate) return 'best';
  if (f.book) return 'book';
  if (f.legalMoves <= 1) return 'best';
  const afterWin = f.comparisonScore ? winChance(f.comparisonScore) : f.afterWin;
  const soundSacrifice = afterWin >= 50 || (f.beforeWin < 32 && afterWin >= 46);
  if (!f.trivialRecapture && (f.isBest || f.drop < 2) && f.sacrifice && soundSacrifice && f.beforeWin < 90) return 'brilliant';
  if (f.isBest && !f.trivialRecapture && f.secondGap !== null && f.secondGap >= 15 &&
      f.beforeWin > 10 && f.beforeWin < 90 && afterWin >= 45) return 'great';
  if (f.isBest) return 'best';

  if (f.mateAllowed !== null && f.beforeWin >= 20) return 'blunder';
  if (f.mateMissed !== null) {
    if (afterWin < 50) return 'blunder';
    return afterWin < 85 ? 'miss' : 'inaccuracy';
  }
  if (f.beforeWin <= 6 && afterWin <= 6) return f.drop < 2 ? 'good' : 'inaccuracy';

  if (f.drop < 2) return 'excellent';
  if (f.drop < 5) return 'good';
  if (f.drop < 10) return 'inaccuracy';
  if (f.missedGain !== null && VALUE[f.missedGain] >= 3 && f.lost === null) return 'miss';
  if (f.drop < 20) return 'mistake';
  return 'blunder';
}
