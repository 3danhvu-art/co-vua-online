import { rankOf } from '../board';
import type { WeirdMove } from '../moves';
import { isV4 } from '../ruleset';
import { distance, envOf } from '../weather/env';
import type { AbilityModule } from './types';

/**
 * Dịch Chuyển (ruleset 4): đổi chỗ với một quân mình cách 1–2 ô (Chebyshev), một lần mỗi ván.
 * Không đổi Vua, quân đóng băng (`snowFrozen`) hay quân đứng trên ô tường; Tốt không được đổi vào hàng cuối.
 */
export const swap: AbilityModule = {
  code: 'swap',
  moves(state, from) {
    if (!isV4(state)) return [];
    const { board } = state;
    const piece = board[from]!;
    if (piece.type === 'k' || piece.snowFrozen) return [];
    const { walls } = envOf(state);
    if (walls.has(from)) return [];
    const lastRank = (color: 'w' | 'b') => (color === 'w' ? 7 : 0);
    const out: WeirdMove[] = [];
    for (let to = 0; to < board.length; to++) {
      const other = board[to];
      if (to === from || !other || other.color !== piece.color || other.type === 'k' || other.snowFrozen) continue;
      if (distance(from, to) > 2 || walls.has(to)) continue;
      // Quân Tốt đổi sang ô mới không được rơi vào hàng cuối (không phong cấp bằng đổi chỗ).
      if (piece.type === 'p' && rankOf(to) === lastRank(piece.color)) continue;
      if (other.type === 'p' && rankOf(from) === lastRank(other.color)) continue;
      out.push({ from, to, kind: 'swap' });
    }
    return out;
  },
};
