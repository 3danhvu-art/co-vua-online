import { nameOf, other, parseSquare } from '../../board';
import { envOf } from '../../weather/env';
import { decoyAt, dropDecoy } from '../hidden';
import type { CardEffect } from '../play';

/**
 * Choáng: tính nước; 1 quân địch thấy được, không phải Vua, không đứng trên Tường Băng. Shield không đỡ (khống chế).
 * Trúng bóng giả Lượt Ma: không tác dụng, bóng tan (spec 3.5).
 */
export const stun: CardEffect = {
  costsMove: true,
  targets(state, color) {
    const walls = envOf(state).walls;
    return state.board.flatMap((p, i) =>
      p && p.color === other(color) && p.type !== 'k' && !walls.has(i) ? [[nameOf(i)]] : [],
    );
  },
  apply(state, input) {
    const square = parseSquare(input.targets![0])!;
    const decoy = decoyAt(state, square);
    if (decoy) return { state: dropDecoy(state, decoy), events: [{ type: 'ghostHit', piece: decoy, square: input.targets![0] }] };
    const piece = state.board[square]!;
    const hit = { ...piece, stun: Math.max(piece.stun, 1) };
    const board = [...state.board];
    board[square] = hit;
    return { state: { ...state, board }, events: [{ type: 'stunned', piece: piece.id, turns: hit.stun }] };
  },
};
