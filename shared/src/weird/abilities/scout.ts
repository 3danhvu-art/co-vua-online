import { live, type Piece, step } from '../board';
import type { Env } from '../weather/types';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Quân đang đi theo Trinh Thám (ruleset 4; kỹ năng không bao giờ bị tiêu). */
export const scouts = (piece: Piece): boolean => live(piece, 'scout');

/**
 * Các ô trống Trinh Thám đi tới được: 8 hướng như Hậu, tối đa `range` ô, dừng trước quân hoặc tường,
 * không xuyên quân. Ăn quân xa không có ở đây: ăn chỉ qua `attacks` (4 ô kề).
 */
export function scoutMoves(board: readonly (Piece | null)[], from: number, range: number, env: Env): number[] {
  const out: number[] = [];
  for (const [df, dr] of DIRS) {
    for (let d = 1, t = step(from, df, dr); d <= range && t >= 0 && !board[t] && !env.walls.has(t); d++, t = step(t, df, dr)) out.push(t);
  }
  return out;
}
