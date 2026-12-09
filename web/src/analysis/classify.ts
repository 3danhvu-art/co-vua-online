import type { Facts } from './facts';
import { VALUE } from './material';
import type { MoveKind } from './judge';

export function classify(f: Facts): MoveKind {
  if (f.book) return 'book';
  if ((f.isBest || f.drop < 2) && f.sacrifice && f.afterWin >= 50 && f.beforeWin < 90) return 'brilliant';
  if (f.isBest && f.secondGap !== null && f.secondGap >= 10 && f.beforeWin > 10 && f.beforeWin < 90) return 'great';
  if (f.isBest) return 'best';
  if (f.drop < 2) return 'excellent';
  if (f.drop < 5) return 'good';
  if (f.drop < 10) return 'inaccuracy';
  if ((f.mateMissed !== null || (f.missedGain !== null && VALUE[f.missedGain] >= 3)) && f.lost === null) return 'miss';
  if (f.drop < 20) return 'mistake';
  return 'blunder';
}
