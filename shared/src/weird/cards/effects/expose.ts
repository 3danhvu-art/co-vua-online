import { nameOf, other, parseSquare, reveal } from '../../board';
import type { WeirdEvent } from '../../moves';
import { envOf } from '../../weather/env';
import { decoyAt, dropDecoy } from '../hidden';
import type { CardEffect } from '../play';

/**
 * Lộ Diện: không tính nước; 2 quân địch khác nhau (thấy được, không trên Tường Băng): lộ mọi ability cho cả hai bên, không tiêu. Thứ tự ô tăng dần.
 * Quân Trợ Quân giả dạng: lộ thêm loại thật và số chờ (known). Bóng giả Lượt Ma: bóng tan, không lộ gì (spec 3.5).
 */
export const expose: CardEffect = {
  costsMove: false,
  targets(state, color) {
    // Không nhắm quân đang bị đóng băng (spec 2.4).
    const walls = envOf(state).walls;
    const squares = state.board.flatMap((p, i) => (p && p.color === other(color) && !walls.has(i) ? [i] : []));
    return squares.flatMap((a, i) => squares.slice(i + 1).map((b) => [nameOf(a), nameOf(b)]));
  },
  apply(state, input) {
    let next = state;
    const board = [...state.board];
    const events: WeirdEvent[] = [];
    for (const name of input.targets!) {
      const square = parseSquare(name)!;
      const decoy = decoyAt(next, square);
      if (decoy) {
        next = dropDecoy(next, decoy);
        events.push({ type: 'ghostHit', piece: decoy, square: name });
        continue;
      }
      const piece = board[square]!;
      const shown = reveal(piece, piece.abilities);
      board[square] = piece.masked ? { ...shown, known: true } : shown;
      events.push({ type: 'expose', piece: piece.id, square: name, abilities: piece.abilities });
    }
    return { state: { ...next, board }, events };
  },
};
