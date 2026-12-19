import { nameOf, parseSquare } from '../../board';
import { envOf } from '../../weather/env';
import type { CardEffect } from '../play';

/** Thanh Tẩy: không tính nước; 1 quân mình (không đứng trên Tường Băng) đang choáng/suy yếu/Fear/cháy/Băng Lạnh: xoá sạch, giữ wait và revive. */
export const cleanse: CardEffect = {
  costsMove: false,
  targets(state, color) {
    const walls = envOf(state).walls;
    return state.board.flatMap((p, i) =>
      p && p.color === color && (p.stun > 0 || p.weak > 0 || p.fear > 0 || p.burn > 0 || p.chill > 0 || p.blessed) && !walls.has(i)
        ? [[nameOf(i)]]
        : [],
    );
  },
  apply(state, input) {
    const square = parseSquare(input.targets![0])!;
    const board = [...state.board];
    // Ruleset 4: Thanh Tẩy cũng xoá lượt tự thanh tẩy của Ban Phước.
    const { blessed: _blessed, ...piece } = board[square]!;
    board[square] = { ...piece, stun: 0, weak: 0, fear: 0, burn: 0, chill: 0 };
    return { state: { ...state, board }, events: [] };
  },
};
