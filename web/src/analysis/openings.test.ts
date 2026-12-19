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

  it('giới hạn 10 nước mỗi bên, kể cả với FEN ở giữa ván', () => {
    const line = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4'.split(' ');
    const spanish = new Chess();
    const repertoire: Book = new Map();
    const positions = line.map((san) => {
      spanish.move(san);
      repertoire.set(bookKey(spanish.fen()), { eco: 'C97', name: 'Spanish' });
      return spanish.fen();
    });
    expect(bookInfo(repertoire, line).plies).toBe(20);
    expect(bookInfo(repertoire, line.slice(19), positions[18]).plies).toBe(1);
    expect(bookInfo(repertoire, line.slice(20), positions[19]).plies).toBe(0);
  });

  it('nhận lại thế chuyển vị từ thế sách khác nhưng không từ FEN tùy ý', () => {
    const repertoire: Book = new Map();
    const add = (line: string) => {
      const game = new Chess();
      for (const san of line.split(' ')) {
        game.move(san);
        repertoire.set(bookKey(game.fen()), { eco: 'D00', name: 'Transposition' });
      }
      return game.fen();
    };
    add('d4 Nf6 c4 d5 Nf3');
    const second = add('Nf3 d5 d4 Nf6');
    expect(bookInfo(repertoire, ['c4'], second).plies).toBe(1);
    repertoire.delete(bookKey(second));
    expect(bookInfo(repertoire, ['c4'], second).plies).toBe(0);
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
