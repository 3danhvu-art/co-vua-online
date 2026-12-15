import { type Translate, vietnamese } from '../i18n/locale';
import type { Score } from '../bot/engine';
import type { Facts } from './facts';
import { type MoveKind, scoreLabel, toWhite } from './judge';

const POOR: MoveKind[] = ['inaccuracy', 'miss', 'mistake', 'blunder'];
const GOOD_FIND: MoveKind[] = ['best', 'great', 'brilliant', 'excellent'];
const NO_BETTER: MoveKind[] = ['book', 'best', 'great', 'brilliant', 'excellent'];

/** Câu giải thích theo mẫu. `before`/`after` là điểm theo phía trắng. */
export function explain(
  f: Facts, kind: MoveKind, opening: string | null, before: Score, after: Score, t: Translate = vietnamese,
): { main: string; better: string | null } {
  const poor = POOR.includes(kind);
  return { main: mainSentence(f, kind, poor, opening, before, after, t), better: betterSentence(f, kind, t) };
}

function mainSentence(
  f: Facts, kind: MoveKind, poor: boolean, opening: string | null, before: Score, after: Score, t: Translate,
): string {
  if (f.mate) return t('checkmate');
  if (f.mateFound !== null && GOOD_FIND.includes(kind)) return t('mateFound', f.mateFound);
  if (poor && f.mateMissed !== null) return t('mateMissed', f.mateMissed);
  if (poor && f.mateAllowed !== null) return t('mateAllowed', f.mateAllowed);
  if (kind === 'book') return opening ? t('namedBookMove', opening) : t('bookMove');
  if (kind === 'brilliant' && f.sacrifice) return t('sacrificeForAdvantage');
  if (kind === 'great') {
    if (f.afterWin >= 60) return t('greatKeepsAdvantage');
    if (f.afterWin >= 40) return t('greatKeepsBalance');
    return t('greatResistsPressure');
  }
  if (poor && f.lost) return t(f.lost.undefended ? 'undefendedPiece' : 'losesPiece');
  if (f.gained) return t('winsPiece');
  if (poor && f.missedGain) return t('missedCapture');
  if (f.evenTrade) return t('tradesPiecesOfEqualValue');
  if (poor) {
    const compared = f.comparisonScore ? toWhite(f.comparisonScore, f.mover) : after;
    return t('positionWorsens', scoreLabel(before), scoreLabel(compared));
  }
  if (kind === 'best') return t('bestEngineChoice');
  if (kind === 'excellent') return t('excellentNearBest');
  return t('maintainsAGoodPosition');
}

function betterSentence(f: Facts, kind: MoveKind, t: Translate): string | null {
  if (!f.better || NO_BETTER.includes(kind)) return null;
  const reason = f.better.reason;
  if (!reason) return t('betterMove');
  return t('mate' in reason ? 'betterMoveMate' : 'betterMoveCapture');
}
