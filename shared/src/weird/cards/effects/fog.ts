import type { Color } from '../../../rules';
import type { WeirdState } from '../../board';
import type { CardEffect } from '../play';
import type { CardBlock } from '../types';

/** Sương chỉ giảm cuối lượt tiếp theo của chủ lá. */
export const FOG_TURNS = 5;

/**
 * Chỉ một hiệu ứng ẩn lớn trên bàn (spec 3.6): đang có Lượt Ma (bất kỳ bên) hoặc sương của bên kia thì bị chặn.
 * ownFog: được đánh khi sương đang chạy là của chính color (Sương Mù gia hạn).
 */
export function hiddenActive(state: WeirdState, color: Color, ownFog: boolean): CardBlock | null {
  const { fog, ghost } = state.cards!;
  if (ghost || (fog && !(ownFog && fog.color === color))) return 'hiddenActive';
  return null;
}

/** Sương Mù: tính nước, không mục tiêu; phủ sương 4 hàng phía mình trong 5 lượt tiếp theo của mình, đánh lại khi còn sương thì đặt lại. */
export const fog: CardEffect = {
  costsMove: true,
  blocked: (state, color) => hiddenActive(state, color, true),
  targets: () => [[]],
  apply(state) {
    const fog = state.cards!.legacyTiming
      ? { color: state.turn, left: 6 }
      : { color: state.turn, left: FOG_TURNS, fresh: true as const };
    return { state: { ...state, cards: { ...state.cards!, fog } }, events: [] };
  },
};
