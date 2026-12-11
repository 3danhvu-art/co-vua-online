import type { Status } from 'shared';
import { REASONS } from '../online/state';
import type { Translate } from './locale';

export function chessStatus(status: Status, t: Translate): string {
  if (!status.over) return t(status.check ? 'sideInCheck' : 'sideToMove', t(status.turn === 'w' ? 'white' : 'black'));
  if (status.reason === 'checkmate') return t('sideWins', t(status.winner === 'w' ? 'white' : 'black'));
  return t('resultWithReason', t('draw'), t(REASONS[status.reason]));
}
