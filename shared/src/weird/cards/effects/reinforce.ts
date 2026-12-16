import type { Color } from '../../../rules';
import { makePiece, nameOf, parseSquare, rankOf } from '../../board';
import type { CardEffect } from '../play';
import type { CardInput } from '../types';
import { hiddenActive } from './fog';
import { weatherSquares } from './tiles';

type Placed = NonNullable<CardInput['piece']>;
const PLACED: readonly string[] = ['p', 'n', 'b', 'r', 'q'];

/** Số lượt chờ của chủ theo loại quân (cũng là số lượt đi nước giả toàn bàn). */
export const REINFORCE_WAIT: Record<Placed, number> = { p: 1, n: 3, b: 5, r: 5, q: 8 };

/** Hàng (0–7) phía mình được đặt quân; hàng đầu là hàng cuối bàn (Tốt không đặt). */
const ranksOf = (color: Color) => (color === 'w' ? [0, 1, 2] : [7, 6, 5]);

/**
 * Trợ Quân: tính nước (đi giả ngay, bắt đầu đếm từ lượt sau); 1 loại quân (input.piece) + 1 ô trống trong 3 hàng phía mình,
 * không phải ô thời tiết hay ô báo trước. Không đánh được khi đang có Sương Mù hoặc Trợ Quân khác đang chờ.
 */
export const reinforce: CardEffect = {
  costsMove: true,
  keepsTurn: true,
  blocked: (state, color) => hiddenActive(state, color, false),
  targets(state, color) {
    const blocked = weatherSquares(state);
    return state.board.flatMap((p, i) => (!p && ranksOf(color).includes(rankOf(i)) && !blocked.has(i) ? [[nameOf(i)]] : []));
  },
  accepts(state, input) {
    const piece = input.piece;
    if (!piece || !PLACED.includes(piece)) return false;
    return !(piece === 'p' && rankOf(parseSquare(input.targets![0])!) === ranksOf(state.turn)[0]);
  },
  apply(state, input) {
    const color = state.turn;
    const square = parseSquare(input.targets![0])!;
    // Ô trông trống nhưng có quân ẩn: không đặt được, lá vẫn tính.
    if (state.board[square]) return { state, events: [] };
    // Lọc mục tiêu (cardTargets) gọi không có loại: quân chờ không chiếu nên loại không đổi kết quả.
    const type = input.piece ?? 'q';
    // Định danh theo số thứ tự lá đã đánh của bên đó (tăng dần): duy nhất trong ván, không trùng ô xuất phát.
    const id = `R${color}${state.cards![color].played}`;
    const pawnHome = rankOf(square) === ranksOf(color)[1];
    const wait = REINFORCE_WAIT[type];
    const board = [...state.board];
    board[square] = {
      ...makePiece(id, color, type),
      masked: true,
      ...(!state.cards!.legacyTiming && { fresh: 'wait' as const }),
      wait,
      moved: !(type === 'p' && pawnHome),
    };
    return {
      state: {
        ...state,
        board,
        cards: { ...state.cards!, ghost: { color, turns: wait, at: {}, pieceId: id } },
      },
      events: [],
    };
  },
};
