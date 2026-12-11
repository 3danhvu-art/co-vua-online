import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { type Book, bookInfo, bookKey, openingNarrationName } from './openings';

const book: Book = new Map();
const chess = new Chess();
for (const [san, eco, name] of [['e4', 'B00', 'King Pawn'], ['e5', 'C20', 'King Pawn Game'], ['Nf3', 'C40', 'King Knight']]) {
  chess.move(san);
  book.set(bookKey(chess.fen()), { eco, name });
}

describe('bookInfo', () => {
  it('đếm số nước liên tiếp còn trong sách', () => {
    expect(bookInfo(book, ['e4', 'e5', 'Nf3', 'a6'])).toEqual({ plies: 3, opening: { eco: 'C40', name: 'King Knight' } });
  });
  it('ván rỗng', () => {
    expect(bookInfo(book, [])).toEqual({ plies: 0, opening: null });
  });
  it('ra khỏi sách thì dừng, không quay lại', () => {
    expect(bookInfo(book, ['d4', 'e5']).plies).toBe(0);
  });
});

it.each([
  ['Sicilian Defense: Myers Attack, with a4', 'Sicilian Defense: Myers Attack'],
  ['French Defense: Classical, 4. Bg5', 'French Defense: Classical'],
  ['English Opening: Agincourt Defense, Neo-Catalan Declined, Early b3', 'English Opening: Agincourt Defense, Neo-Catalan Declined'],
  ["Queen's Gambit Accepted: Normal Variation, .. a6 Sideline", "Queen's Gambit Accepted: Normal Variation"],
  ['English Opening: Fianchetto Line, with .. d6, Be7', 'English Opening: Fianchetto Line'],
  ['Italian Game: Classical Variation', 'Italian Game: Classical Variation'],
])('uses the spoken opening name for %s', (name, expected) => {
  expect(openingNarrationName(name)).toBe(expected);
});
