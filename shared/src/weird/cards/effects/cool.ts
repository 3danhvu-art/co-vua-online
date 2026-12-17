import { nameOf, parseSquare } from '../../board';
import { blockAffliction } from '../../abilities/bless';
import type { WeirdEvent } from '../../moves';
import { envOf } from '../../weather/env';
import { decoyAt, dropDecoy } from '../hidden';
import type { CardEffect } from '../play';

/**
 * Hạ Nhiệt: không tính nước; nhắm 1 quân bất kỳ hai phe kể cả Vua (không đứng trên Tường Băng).
 * Đang cháy: giảm 2 cháy bỏng; không cháy: dính Băng Lạnh 3 lượt (tầm đi tối đa 2 ô).
 */
export const cool: CardEffect = {
  costsMove: false,
  targets(state) {
    const walls = envOf(state).walls;
    return state.board.flatMap((p, i) => (p && !walls.has(i) ? [[nameOf(i)]] : []));
  },
  apply(state, input) {
    const square = parseSquare(input.targets![0])!;
    const decoy = decoyAt(state, square);
    if (decoy) return { state: dropDecoy(state, decoy), events: [{ type: 'ghostHit', piece: decoy, square: input.targets![0] }] };
    const piece = state.board[square]!;
    const board = [...state.board];
    if (piece.burn > 0) {
      board[square] = { ...piece, burn: Math.max(0, piece.burn - 2) };
      return { state: { ...state, board }, events: [] };
    }
    const events: WeirdEvent[] = [];
    if (blockAffliction(board, square, 'chill', events)) return { state: { ...state, board }, events };
    const chill = Math.max(piece.chill, 3);
    board[square] = { ...piece, chill };
    return { state: { ...state, board }, events: [{ type: 'chilled', piece: piece.id, turns: chill }] };
  },
};
