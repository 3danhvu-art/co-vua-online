import type { Color } from '../../../rules';
import type { WeirdState } from '../../board';
import type { CardEffect } from '../play';
import type { CardBlock } from '../types';

/** Thời hạn sương tính bằng nước (3 lượt); nước đánh lá là nước thứ nhất. */
export const FOG_PLIES = 6;

/**
 * Chỉ một hiệu ứng ẩn lớn trên bàn (spec 3.6): đang có Lượt Ma (bất kỳ bên) hoặc sương của bên kia thì bị chặn.
 * ownFog: được đánh khi sương đang chạy là của chính color (Sương Mù gia hạn).
 */
export function hiddenActive(state: WeirdState, color: Color, ownFog: boolean): CardBlock | null {
  const { fog, ghost } = state.cards!;
  if (ghost || (fog && !(ownFog && fog.color === color))) return 'hiddenActive';
  return null;
}

/** Sương Mù: tính nước, không mục tiêu; phủ sương 4 hàng phía mình FOG_PLIES nước, đánh lại khi còn sương thì đặt lại. */
export const fog: CardEffect = {
  costsMove: true,
  blocked: (state, color) => hiddenActive(state, color, true),
  targets: () => [[]],
  apply(state) {
    return { state: { ...state, cards: { ...state.cards!, fog: { color: state.turn, left: FOG_PLIES } } }, events: [] };
  },
};
