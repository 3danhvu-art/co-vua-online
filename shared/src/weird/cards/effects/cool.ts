import { nameOf, parseSquare } from '../../board';
import { envOf } from '../../weather/env';
import type { CardEffect } from '../play';

/** Hạ Nhiệt: không tính nước; 1 quân mình đang cháy (không đứng trên Tường Băng), cháy giảm 2. */
export const cool: CardEffect = {
  costsMove: false,
  targets(state, color) {
    const walls = envOf(state).walls;
    return state.board.flatMap((p, i) => (p && p.color === color && p.burn > 0 && !walls.has(i) ? [[nameOf(i)]] : []));
  },
  apply(state, input) {
    const square = parseSquare(input.targets![0])!;
    const piece = state.board[square]!;
    const board = [...state.board];
    board[square] = { ...piece, burn: Math.max(0, piece.burn - 2) };
    return { state: { ...state, board }, events: [] };
  },
};
