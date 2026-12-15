import type { Color } from '../../rules';
import { fileOf, rankOf, type PieceType, type WeirdState } from '../board';
import { evaluateWeirdBaseline, type WeirdEvaluator } from '../engine';

const VALUE: Record<PieceType, number> = { p: 100, z: 65, n: 310, b: 330, r: 500, q: 900, k: 900 };
const BURN = [0, 20, 50, 100, 250];

function squaresOf(state: WeirdState, skill: string): Set<number> {
  return new Set(state.weather?.tiles.filter((tile) => tile.skill === skill).flatMap((tile) => [...tile.squares]));
}

/** Điểm baseline cộng phần thời tiết (theo quân: cộng cho bên mình, trừ cho đối thủ). */
export const evaluateWeirdBot: WeirdEvaluator = (state: WeirdState, side: Color): number => {
  let score = evaluateWeirdBaseline(state, side);
  const frozen = squaresOf(state, 'wall');
  const carpet = squaresOf(state, 'carpet');
  const holes = squaresOf(state, 'collapse');
  for (const [square, piece] of state.board.entries()) {
    if (!piece) continue;
    let penalty = Math.round((BURN[Math.min(4, Math.max(0, piece.burn))] * VALUE[piece.type]) / 100);
    penalty += 15 * Math.max(0, piece.stun) + (piece.weak > 0 ? 10 : 0) + (piece.chill > 0 && piece.type !== 'k' ? 12 : 0) - (piece.revive > 0 ? 15 : 0);
    if (frozen.has(square) && piece.type !== 'k') penalty += 20;
    if (carpet.has(square)) penalty += 30;
    if (piece.type === 'k') {
      for (const hole of holes) {
        if (Math.max(Math.abs(fileOf(hole) - fileOf(square)), Math.abs(rankOf(hole) - rankOf(square))) <= 1) {
          penalty += 40;
          break;
        }
      }
    }
    score += piece.color === side ? -penalty : penalty;
  }
  return score;
};
