import { live, type Piece, step } from '../board';
import type { Env } from '../weather/types';

/** Jump, Quick Feet, Bash cho nước ăn xa / chéo / đẩy: không dùng chung với Trinh Thám. */
export const SCOUT_BLOCKED: readonly string[] = ['jump', 'quick', 'bash'];

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Quân đang đi theo Trinh Thám (chỉ ruleset 4, env.v4; kỹ năng không bao giờ bị tiêu). */
export const scouts = (piece: Piece, env: Env): boolean => env.v4 === true && live(piece, 'scout');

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
