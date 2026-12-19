import type { Color } from '../../../rules';
import { makePiece, nameOf, parseSquare, rankOf } from '../../board';
import type { CardEffect } from '../play';
import type { CardInput, CardRulesVersion } from '../types';
import { hiddenActive } from './fog';
import { weatherSquares } from './tiles';

type Placed = NonNullable<CardInput['piece']>;
const PLACED: readonly string[] = ['p', 'n', 'b', 'r', 'q'];

/** Số lượt chờ của chủ theo loại quân (cũng là số lượt đi nước giả toàn bàn). */
export const REINFORCE_WAIT: Readonly<Record<Placed, number>> = { p: 0, n: 2, b: 3, r: 3, q: 5 };
const V2_WAIT: Readonly<Record<Placed, number>> = { p: 1, n: 3, b: 5, r: 5, q: 8 };
export const reinforceWait = (piece: Placed, rules?: CardRulesVersion) =>
  (rules === 2 ? V2_WAIT : REINFORCE_WAIT)[piece];

/** Hàng (0–7) phía mình được đặt quân; hàng đầu là hàng cuối bàn (Tốt không đặt). */
const ranksOf = (color: Color) => (color === 'w' ? [0, 1, 2] : [7, 6, 5]);

/**
 * Trợ Quân: tính nước (nhưng vào ngay lượt 1 đi nước giả toàn bàn); 1 loại quân (input.piece) + 1 ô trống trong 3 hàng phía mình,
 * không phải ô thời tiết hay ô báo trước. Không đánh được khi đang có Sương Mù hoặc Trợ Quân khác đang chờ.
 */
export const reinforce: CardEffect = {
  costsMove: true,
  keepsTurn: (state, input) => state.cards?.rules === 2 || input.piece !== 'p',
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
    const wait = reinforceWait(type, state.cards?.rules);
    const board = [...state.board];
    board[square] = {
      ...makePiece(id, color, type),
      ...(wait > 0 && { masked: true as const }),
      wait,
      moved: !(type === 'p' && pawnHome),
    };
    return {
      state: {
        ...state,
        board,
        cards: { ...state.cards!, ghost: wait > 0 ? { color, turns: wait, at: {}, pieceId: id } : null },
      },
      events: [],
    };
  },
};
