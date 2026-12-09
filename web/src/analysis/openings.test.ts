import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { type Book, bookInfo, bookKey } from './openings';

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
