import type { Color } from '../../rules';
import { other, type WeirdState } from '../board';
import { inCheck, shieldForecast, type WeirdEvent } from '../moves';
import { weirdView } from '../view';
import { hiddenFrom } from './hidden';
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
import { reinforce } from './effects/reinforce';
import { fog } from './effects/fog';
import { revive } from './effects/revive';
import type { CardBlock, CardCode, CardInput } from './types';

/** Mô-đun của một lá. state luôn là trạng thái thật, trừ targets: nhận góc nhìn của người đánh. */
export type CardEffect = {
  costsMove: boolean;
  /** Lá tính nước nhưng chưa kết thúc lượt khi đánh (Trợ Quân: lượt kết thúc bằng nước giả). */
  keepsTurn?: true | ((state: WeirdState, input: CardInput) => boolean);
  /** Lý do riêng của lá, xét sau các điều kiện chung. */
  blocked?: (state: WeirdState, color: Color) => CardBlock | null;
  /** Mọi bộ mục tiêu theo góc nhìn `state` của color, chưa lọc luật chiếu. */
  targets(state: WeirdState, color: Color): readonly (readonly string[])[];
  /** Kiểm tra phần đầu vào ngoài mục tiêu (Trợ Quân: loại quân), trên trạng thái thật trước khi đánh. */
  accepts?: (state: WeirdState, input: CardInput) => boolean;
  /** Hiệu ứng của lá (lá đã rời tay); không đổi lượt. */
  apply(state: WeirdState, input: CardInput): { state: WeirdState; events: WeirdEvent[] };
};

export const EFFECTS: Record<CardCode, CardEffect> = {
  cool,
  shorten,
  weaken,
  cleanse,
  breakTile,
  shiftTile,
  stun,
  expose,
  reinforce,
  fog,
  revive,
};

/**
 * Mọi bộ mục tiêu hợp lệ của lá cho bên đang đi: lấy theo góc nhìn người đánh,
 * rồi lọc theo luật thật: không được tạo chiếu Vua đối thủ; lá "tính nước" khi đang bị chiếu phải giải chiếu.
 * Phán quyết U: chiếu Vua đối thủ đang ẩn với người đánh thì không lọc (lọc là lộ vị trí Vua) — mục tiêu vẫn hiện,
 * đánh thì bị cấm (game.ts). real: lọc hết theo luật thật (xét còn hành động được, hết ván).
 */
export function cardTargets(state: WeirdState, card: CardCode, real = false, piece?: CardInput['piece']): readonly (readonly string[])[] {
  if (!state.cards) return [];
  const color = state.turn;
  const effect = EFFECTS[card];
  const enemyKing = state.board.findIndex((p) => p?.color === other(color) && p.type === 'k');
  const ghost = state.cards.ghost;
  const kingUncertain = state.cards.rules !== 2 && ghost?.color === other(color) && !ghost.paused;
  const kingHidden = !real && enemyKing >= 0 && (kingUncertain || hiddenFrom(state, color).has(enemyKing));
  return effect.targets(weirdView(state, color), color).filter((targets) => {
    const input = { card, hand: -1, targets, piece };
    if (piece && effect.accepts && !effect.accepts(state, input)) return false;
    const after = effect.apply(state, input).state;
    const afterEnv = envOf(after);
    if (!kingHidden && inCheck(after.board, other(color), afterEnv)) return false;
    // A paid card replaces a real move. Its resulting board must stand up
    // to the opponent's recovered range, even when there is no current check.
    // Evaluate the effect first: a real interposition is a legal reply. Do not
    // predict the next weather event, advance RNG, or consume the card here.
    return !effect.costsMove || (!inCheck(after.board, color, afterEnv) && !shieldForecast(after));
  });
}

/** Lá đánh vào targets tạo chiếu Vua đối thủ theo luật thật (phán quyết U: bị cấm khi đánh). */
export function cardGivesCheck(state: WeirdState, input: CardInput): boolean {
  const after = EFFECTS[input.card].apply(state, input).state;
  return inCheck(after.board, other(state.turn), envOf(after));
}

/**
 * Lý do lá không đánh được, không xét ván đã hết (game.ts: cardBlocked xét thêm).
 * Lá "không tính nước" chỉ đánh trước nước đi: nước đi đổi lượt (turnCard về false cho bên kia),
 * nên bên vừa đi không còn lượt để đánh — 'afterMove' không phát sinh ở đây.
 */
export function cardBlock(state: WeirdState, card: CardCode, real = false): CardBlock | null {
  const cards = state.cards;
  if (!cards) return 'notYourTurn';
  if (cards.pendingRevive !== null) return 'pendingRevive';
  if (cards.turnCard) return 'turnCardUsed';
  if (cards[state.turn].played >= MAX_PLAYED) return 'maxPlayed';
  if (state.extra !== null) return 'extraMove';
  // Trong pha đi giả đang chạy (không bị ngắt vì chiếu) chỉ đánh được lá không tính nước.
  if (cards.ghost?.color === state.turn && cards.ghost.turns > 0 && !cards.ghost.paused && CARD_INFO[card].costsMove) {
    return 'hiddenActive';
  }
  const own = EFFECTS[card].blocked?.(state, state.turn);
  if (own) return own;
  return cardTargets(state, card, real).length === 0 ? 'noTarget' : null;
}

/** Bên đang đi còn lá "tính nước" trên tay đánh được (thay cho nước đi), theo luật thật. */
export function cardsCanAct(state: WeirdState): boolean {
  const cards = state.cards;
  if (!cards) return false;
  return [...new Set(cards[state.turn].hand)].some((card) => CARD_INFO[card].costsMove && cardBlock(state, card, true) === null);
}
