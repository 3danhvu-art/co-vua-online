import { live, nameOf, type Piece, spend, type WeirdState } from '../board';
import { isV4 } from '../ruleset';
import type { Draft } from './types';

/**
 * Bảo hộ của quân. Ruleset 4: lấy từ kỹ năng thật còn chưa dùng (Khiên, Phản Chấn).
 * Ngoài ruleset 4: giữ trường thử `labWard` của phòng thử luật.
 */
export const wardOf = (state: Pick<WeirdState, 'ruleset'>, piece: Piece): 'shield' | 'rebound' | undefined =>
  isV4(state) ? (live(piece, 'shield') ? 'shield' : live(piece, 'rebound') ? 'rebound' : undefined) : piece.labWard;

/**
 * Shield đỡ một nước ăn, hoặc một hiệu ứng Pawn Boom / Fear, nhắm vào quân ở square.
 * Đỡ được thì Shield bị tiêu, lộ, có sự kiện shield, và quân mang Shield mất lượt kế của chủ nó
 * (đứng yên, quân khác vẫn đi; luật Turn control 2026-12-12).
 */
export function shieldAbsorbs(draft: Draft, square: number, by: string, against: 'capture' | 'boom' | 'fear'): boolean {
  const piece = draft.board[square];
  if (!piece || !live(piece, 'shield')) return false;
  draft.board[square] = { ...spend(piece, 'shield'), ...(draft.ruleset === 4 ? { labQuiet: true as const } : { wait: Math.max(piece.wait, 1) }) };
  const name = nameOf(square);
  draft.events.push(
    { type: 'ability', ability: 'shield', piece: piece.id, square: name },
    { type: 'shield', piece: piece.id, by, square: name, against },
  );
  return true;
}
