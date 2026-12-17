import { live, rankOf, step, type Piece, type WeirdState } from '../board';
import type { WeirdMove } from '../moves';
import type { Env } from '../weather/types';

const canTranspose = (piece: Piece, square: number, env: Env) =>
  piece.type !== 'k' && !piece.masked && !piece.shieldLimited && !piece.recoilStun &&
  piece.wait === 0 && piece.stun === 0 && piece.weak === 0 && piece.fear === 0 && !env.walls.has(square);
const canLand = (piece: Piece, square: number) =>
  piece.type !== 'p' || rankOf(square) !== (piece.color === 'w' ? 7 : 0);

/** Phạm vi vuông 2 ô; đây là hoán đổi nên không xét đường giữa hay gọi luật ăn. */
export function transposeMoves(state: WeirdState, from: number, env: Env): WeirdMove[] {
  const actor = state.board[from];
  if (state.swapRules !== 1 || !actor || !live(actor, 'transpose') || !canTranspose(actor, from, env)) return [];
  const moves: WeirdMove[] = [];
  for (let dr = -2; dr <= 2; dr++) for (let df = -2; df <= 2; df++) {
    if (!dr && !df) continue;
    const to = step(from, df, dr);
    if (to < 0) continue;
    const ally = state.board[to];
    // Vua / bất động / phong cấp là giới hạn an toàn của bản thử, chưa phải luật phát hành.
    if (ally?.color === actor.color && canTranspose(ally, to, env) && canLand(actor, to) && canLand(ally, from)) {
      moves.push({from, to, kind: 'transpose'});
    }
  }
  return moves;
}
