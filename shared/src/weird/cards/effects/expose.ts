import { nameOf, other, parseSquare, reveal } from '../../board';
import type { WeirdEvent } from '../../moves';
import type { CardEffect } from '../play';

/** Lộ Diện: không tính nước; 2 quân địch khác nhau (thấy được): lộ mọi ability cho cả hai bên, không tiêu. Thứ tự ô tăng dần. */
export const expose: CardEffect = {
  costsMove: false,
  targets(state, color) {
    const squares = state.board.flatMap((p, i) => (p && p.color === other(color) ? [i] : []));
    return squares.flatMap((a, i) => squares.slice(i + 1).map((b) => [nameOf(a), nameOf(b)]));
  },
  apply(state, input) {
    const board = [...state.board];
    const events: WeirdEvent[] = [];
    for (const name of input.targets!) {
      const square = parseSquare(name)!;
      const piece = board[square]!;
      board[square] = reveal(piece, piece.abilities);
      events.push({ type: 'expose', piece: piece.id, square: name, abilities: piece.abilities });
    }
    return { state: { ...state, board }, events };
  },
};
