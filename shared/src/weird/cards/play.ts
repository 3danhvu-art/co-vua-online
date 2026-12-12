import type { Color } from '../../rules';
import { other, type WeirdState } from '../board';
import { inCheck, type WeirdEvent } from '../moves';
import { weirdView } from '../view';
import { envOf } from '../weather/env';
import { CARD_INFO, MAX_PLAYED } from './catalog';
import { breakTile } from './effects/breakTile';
import { cleanse } from './effects/cleanse';
import { cool } from './effects/cool';
import { shiftTile } from './effects/shiftTile';
import { shorten } from './effects/shorten';
import { stun } from './effects/stun';
import { expose } from './effects/expose';
import { weaken } from './effects/weaken';
import { supply } from './effects/supply';
import { reinforce } from './effects/reinforce';
import { fog, hiddenActive } from './effects/fog';
import type { CardBlock, CardCode, CardInput } from './types';

/** Mô-đun của một lá. state luôn là trạng thái thật, trừ targets: nhận góc nhìn của người đánh. */
export type CardEffect = {
  costsMove: boolean;
  /** Lý do riêng của lá (ví dụ bộ hết lá), xét sau các điều kiện chung. */
  blocked?: (state: WeirdState, color: Color) => CardBlock | null;
  /** Mọi bộ mục tiêu theo góc nhìn `state` của color, chưa lọc luật chiếu. */
  targets(state: WeirdState, color: Color): readonly (readonly string[])[];
  /** Kiểm tra phần đầu vào ngoài mục tiêu (Trợ Quân: loại quân), trên trạng thái thật trước khi đánh. */
  accepts?: (state: WeirdState, input: CardInput) => boolean;
  /** Hiệu ứng của lá (lá đã rời tay); không đổi lượt. */
  apply(state: WeirdState, input: CardInput): { state: WeirdState; events: WeirdEvent[] };
};

/** Lá chưa làm (Task 4–8): không có mục tiêu nên không đánh được, apply ném lỗi. */
const todo = (code: CardCode): CardEffect => ({
  costsMove: CARD_INFO[code].costsMove,
  targets: () => [],
  apply() {
    throw new Error('chưa làm');
  },
});

export const EFFECTS: Record<CardCode, CardEffect> = {
  cool,
  shorten,
  weaken,
  cleanse,
  breakTile,
  shiftTile,
  stun,
  expose,
  supply,
  reinforce,
  // Lượt Ma (Task 8): tạm chỉ có luật chồng hiệu ứng ẩn.
  ghost: { ...todo('ghost'), blocked: (state, color) => hiddenActive(state, color, false) },
  fog,
};

/**
 * Mọi bộ mục tiêu hợp lệ của lá cho bên đang đi: lấy theo góc nhìn người đánh,
 * rồi lọc theo luật thật: không được tạo chiếu Vua đối thủ; lá "tính nước" khi đang bị chiếu phải giải chiếu.
 */
export function cardTargets(state: WeirdState, card: CardCode): readonly (readonly string[])[] {
  if (!state.cards) return [];
  const color = state.turn;
  const effect = EFFECTS[card];
  const env = envOf(state);
  const mustEscape = effect.costsMove && inCheck(state.board, color, env);
  return effect.targets(weirdView(state, color), color).filter((targets) => {
    const after = effect.apply(state, { card, hand: -1, targets }).state;
    const afterEnv = envOf(after);
    if (inCheck(after.board, other(color), afterEnv)) return false;
    return !mustEscape || !inCheck(after.board, color, afterEnv);
  });
}

/**
 * Lý do lá không đánh được, không xét ván đã hết (game.ts: cardBlocked xét thêm).
 * Lá "không tính nước" chỉ đánh trước nước đi: nước đi đổi lượt (turnCard về false cho bên kia),
 * nên bên vừa đi không còn lượt để đánh — 'afterMove' không phát sinh ở đây.
 */
export function cardBlock(state: WeirdState, card: CardCode): CardBlock | null {
  const cards = state.cards;
  if (!cards) return 'notYourTurn';
  if (cards.turnCard) return 'turnCardUsed';
  if (cards[state.turn].played >= MAX_PLAYED) return 'maxPlayed';
  if (state.extra !== null) return 'extraMove';
  const own = EFFECTS[card].blocked?.(state, state.turn);
  if (own) return own;
  return cardTargets(state, card).length === 0 ? 'noTarget' : null;
}

/** Bên đang đi còn lá "tính nước" trên tay đánh được (thay cho nước đi). */
export function cardsCanAct(state: WeirdState): boolean {
  const cards = state.cards;
  if (!cards) return false;
  return [...new Set(cards[state.turn].hand)].some((card) => CARD_INFO[card].costsMove && cardBlock(state, card) === null);
}
