import type { Color } from '../../../rules';
import { makePiece, nameOf, parseSquare, rankOf, type WeirdState } from '../../board';
import type { CardEffect } from '../play';
import type { CardInput } from '../types';
import { tileSquares } from './tiles';

type Placed = NonNullable<CardInput['piece']>;
const PLACED: readonly string[] = ['p', 'n', 'b', 'r', 'q'];

/** Số lượt chờ của chủ theo loại quân. */
export const REINFORCE_WAIT: Record<Placed, number> = { p: 1, n: 2, b: 3, r: 3, q: 5 };

/** Hàng (0–7) phía mình được đặt quân; hàng đầu là hàng cuối bàn (Tốt không đặt). */
const ranksOf = (color: Color) => (color === 'w' ? [0, 1, 2] : [7, 6, 5]);

/** Ô không đặt được: tile đang hoạt động và ô đang báo trước (kỹ năng sắp tới, kỹ năng thứ hai). */
function weatherSquares(state: WeirdState): Set<number> {
  const weather = state.weather;
  return new Set([...tileSquares(state), ...(weather?.plan?.squares ?? []), ...(weather?.pending?.squares ?? [])]);
}

/**
 * Trợ Quân: tính nước; 1 loại quân (input.piece) + 1 ô trống trong 3 hàng phía mình, không phải ô thời tiết hay ô báo trước.
 * Mục tiêu `[ô]`; loại quân xét riêng ở `accepts` (Tốt không ở hàng cuối). Quân mới giả dạng Tốt, đứng yên theo loại.
 */
export const reinforce: CardEffect = {
  costsMove: true,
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
    // Ô trông trống nhưng có quân ẩn (vị trí thật của quân Lượt Ma): không đặt được, lá vẫn tính (spec 3.5).
    if (state.board[square]) return { state, events: [] };
    // Lọc mục tiêu (cardTargets) gọi không có loại: quân chờ không chiếu nên loại không đổi kết quả.
    const type = input.piece ?? 'q';
    // Định danh theo số thứ tự lá đã đánh của bên đó (tăng dần): duy nhất trong ván, không trùng ô xuất phát.
    const id = `R${color}${state.cards![color].played}`;
    const pawnHome = rankOf(square) === ranksOf(color)[1];
    const board = [...state.board];
    board[square] = {
      ...makePiece(id, color, type),
      masked: true,
      // +1: bộ đếm cuối lượt đặt (lá tính nước) trừ ngay 1, chờ tính từ lượt sau của chủ.
      wait: REINFORCE_WAIT[type] + 1,
      moved: !(type === 'p' && pawnHome),
    };
    return { state: { ...state, board }, events: [] };
  },
};
