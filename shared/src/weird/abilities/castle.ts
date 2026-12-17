import { type Castling, live, nameOf, type WeirdState } from '../board';
import { inCheck } from '../moves';
import type { WeirdMove } from '../moves';
import { type Env, NO_ENV } from '../weather/types';

/**
 * Force Castle: nhập thành dù các ô Vua đi qua bị khống chế (ability nằm trên Xe).
 * Vẫn cần quyền nhập thành, đường trống, Vua không đang bị chiếu; Vua không được dừng ở ô bị chiếu
 * (bộ lọc hợp lệ chung lo việc đó).
 */
export function forceCastleMoves(state: WeirdState, kingSquare: number, env: Env = NO_ENV): WeirdMove[] {
  const { board, turn, castling } = state;
  const king = board[kingSquare]!;
  const home = turn === 'w' ? 4 : 60;
  if (kingSquare !== home || king.id !== nameOf(home) || inCheck(board, turn, env)) return [];
  const out: WeirdMove[] = [];
  for (const [side, rookSquare, path] of [
    ['k', home + 3, [home + 1, home + 2]],
    ['q', home - 4, [home - 1, home - 2, home - 3]],
  ] as const) {
    const rook = board[rookSquare];
    if (!castling[`${turn}${side}` as keyof Castling] || !rook || rook.id !== nameOf(rookSquare)) continue;
    if (rook.color !== turn || rook.type !== 'r' || !live(rook, 'castle')) continue;
    if (rook.stun > 0 || rook.recoilStun || rook.shieldLimited || env.walls.has(rookSquare)) continue;
    if (path.some((t) => board[t])) continue;
    out.push({ from: kingSquare, to: side === 'k' ? home + 2 : home - 2, kind: 'forceCastle' });
  }
  return out;
}
