import { type Translate, vietnamese } from '../i18n/locale';
import type { Score } from '../bot/engine';
import type { Facts } from './facts';
import { type MoveKind, scoreLabel } from './judge';
import { PIECE_KIND } from '../ui/game-data';

const POOR: MoveKind[] = ['inaccuracy', 'miss', 'mistake', 'blunder'];
const GOOD_FIND: MoveKind[] = ['best', 'great', 'brilliant', 'excellent'];
const NO_BETTER: MoveKind[] = ['book', 'best', 'great', 'brilliant'];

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
  if (kind === 'brilliant' && f.sacrifice) return t('sacrificeForAdvantage', t(PIECE_KIND[f.sacrifice]));
  if (kind === 'great') {
    const state = f.afterWin >= 60 ? t('advantage') : f.afterWin >= 40 ? t('balance') : t('position');
    return t('onlyMoveMaintains', state);
  }
  if (poor && f.lost) {
    const name = t(PIECE_KIND[f.lost.piece]);
    return f.lost.undefended ? t('undefendedPiece', name, f.lost.square) : t('losesPiece', name);
  }
  if (f.gained) return t('winsPiece', t(PIECE_KIND[f.gained]));
  if (f.missedGain) return t('missedCapture', t(PIECE_KIND[f.missedGain]));
  if (f.evenTrade) return t('tradesPiecesOfEqualValue');
  return poor ? t('positionWorsens', scoreLabel(before), scoreLabel(after)) : t('maintainsAGoodPosition');
}

function betterSentence(f: Facts, kind: MoveKind, t: Translate): string | null {
  if (!f.better || NO_BETTER.includes(kind)) return null;
  const head = t('betterMove', f.better.san, scoreLabel(f.better.score));
  const r = f.better.reason;
  if (!r) return `${head}.`;
  return 'mate' in r ? t('betterMoveMate', head, r.mate) : t('betterMoveCapture', head, t(PIECE_KIND[r.gain]));
}
