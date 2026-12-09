import { live, nameOf, spend } from '../board';
import type { Draft } from './types';

/**
 * Shield đỡ một nước ăn, hoặc một hiệu ứng Pawn Boom / Fear, nhắm vào quân ở square.
 * Đỡ được thì Shield bị tiêu, lộ, và có sự kiện shield.
 */
export function shieldAbsorbs(draft: Draft, square: number, by: string, against: 'capture' | 'boom' | 'fear'): boolean {
  const piece = draft.board[square];
  if (!piece || !live(piece, 'shield')) return false;
  draft.board[square] = spend(piece, 'shield');
  const name = nameOf(square);
  draft.events.push(
    { type: 'ability', ability: 'shield', piece: piece.id, square: name },
    { type: 'shield', piece: piece.id, by, square: name, against },
  );
  return true;
}
