import { CARD_CODES, DECK_SIZE, MAX_COPIES } from './catalog';
import type { CardCode, Deck } from './types';

/** Lỗi của bộ bài, viết cho người chơi đọc; mảng rỗng là hợp lệ. */
export function deckErrors(deck: Deck): string[] {
  const errors: string[] = [];
  if (deck.length !== DECK_SIZE) errors.push(`Bộ bài phải có đúng ${DECK_SIZE} lá (đang có ${deck.length}).`);
  const count = new Map<CardCode, number>();
  let unknown = false;
  for (const code of deck) {
    if (!CARD_CODES.includes(code)) unknown = true;
    else count.set(code, (count.get(code) ?? 0) + 1);
  }
  if (unknown) errors.push('Bộ bài có lá không tồn tại.');
  for (const [code, n] of count) {
    if (n > MAX_COPIES) errors.push(`Lá ${code} có ${n} bản, tối đa ${MAX_COPIES} bản mỗi loại.`);
  }
  return errors;
}
