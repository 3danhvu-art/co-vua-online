import type { CardEffect } from '../play';
import { drawInto } from '../state';

/** Tiếp Tế: không tính nước, không mục tiêu; rút 1 lá theo luật tay bài. Bộ hết lá thì không đánh được. */
export const supply: CardEffect = {
  costsMove: false,
  blocked: (state, color) => (state.cards![color].deck.length === 0 ? 'deckEmpty' : null),
  targets: () => [[]],
  apply(state) {
    const cards = state.cards!;
    const color = state.turn;
    return {
      state: { ...state, cards: { ...cards, [color]: drawInto(cards[color], 1) } },
      events: [{ type: 'draw', color, count: 1 }],
    };
  },
};
