import type { Color } from '../../rules';
import type { WeirdState } from '../board';
import { withSeen } from '../game';
import { DECK_PRESETS } from './catalog';
import { initCards } from './state';
import type { CardCode, CardSide, Cards } from './types';

export const TEST_DECK = DECK_PRESETS[0].deck;

/** Gắn bài (bộ TEST_DECK hai bên, hạt giống 7) vào thế cờ chưa có bài rồi sửa; tính lại khoá thế cờ. */
export function withCards(state: WeirdState, patch: (c: Cards) => Cards = (c) => c): WeirdState {
  const { seen: _seen, ...rest } = state;
  return withSeen({ ...rest, cards: patch(state.cards ?? initCards({ w: TEST_DECK, b: TEST_DECK }, 7)) });
}

/** Đặt tay bài của color (bộ vẫn còn đủ lá), có thể sửa thêm phần bài của bên đó. */
export function withHand(state: WeirdState, color: Color, hand: readonly CardCode[], side: Partial<CardSide> = {}): WeirdState {
  return withCards(state, (c) => ({ ...c, [color]: { ...c[color], hand, ...side } }));
}
