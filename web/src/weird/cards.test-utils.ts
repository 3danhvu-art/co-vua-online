/** Trợ giúp test thẻ bài Weird (không dùng trong ứng dụng). */
import { type CardCode, type Color, DECK_PRESETS, type Deck, newWeirdGame, PRESETS, presetFor } from 'shared';

export const LOADOUTS = { w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) };
export const DECKS: Record<Color, Deck> = { w: DECK_PRESETS[0].deck, b: DECK_PRESETS[0].deck };

/** Hạt giống đầu tiên mà tay đầu ván của color (bộ Cân bằng cho cả hai bên trừ khi truyền decks) có đủ các lá cần. */
export function seedWith(cards: readonly CardCode[], decks: Record<Color, Deck> = DECKS, color: Color = 'w'): number {
  for (let seed = 1; seed < 2000; seed++) {
    const hand = newWeirdGame(LOADOUTS, { seed, decks }).cards![color].hand;
    if (cards.every((c) => hand.includes(c))) return seed;
  }
  throw new Error('không tìm được hạt giống');
}
