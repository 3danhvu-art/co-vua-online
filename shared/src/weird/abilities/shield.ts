import { live, nameOf, type Piece, spend, type WeirdState } from '../board';
import type { Draft } from './types';

// Save/replay cũ vẫn giữ wait; bản thử v2 dùng hạn chế riêng, không khóa trọn lượt.
export function spendShield(piece: Piece, guardRules?: WeirdState['guardRules']): Piece {
  const spent = spend(piece, 'shield');
  return guardRules === 2 ? { ...spent, shieldLimited: true } : { ...spent, wait: Math.max(piece.wait, 1) };
}

export function shieldAbsorbs(draft: Draft, square: number, by: string, against: 'capture' | 'boom' | 'fear'): boolean {
  const piece = draft.board[square];
  if (!piece || !live(piece, 'shield')) return false;
  draft.board[square] = spendShield(piece, draft.guardRules);
  const name = nameOf(square);
  draft.events.push(
    { type: 'ability', ability: 'shield', piece: piece.id, square: name },
    { type: 'shield', piece: piece.id, by, square: name, against },
  );
  return true;
}
