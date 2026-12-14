import { Chess } from 'chess.js';
import { expect, it } from 'vitest';
import { suggestedMoves } from './guide';
import type { Eval } from './judge';
import { bookKey } from './openings';

it('uses move quality for arrows and skips known openings and weak alternatives', () => {
  const chess = new Chess();
  const fen = chess.fen();
  const afterBook = chess.move('e4').after;
  const evaluation: Eval = {
    score: { cp: 0 }, best: 'e2e4',
    lines: [
      { score: { cp: 0 }, moves: ['e2e4'] },
      { score: { cp: -15 }, moves: ['d2d4'] },
      { score: { cp: -35 }, moves: ['g1f3'] },
      { score: { cp: -300 }, moves: ['f2f3'] },
    ],
  };
  const book = new Map([[bookKey(afterBook), { eco: 'B00', name: 'King’s Pawn' }]]);
  const suggestions = suggestedMoves(fen, evaluation, book);
  expect(suggestions.map(({ kind }) => kind)).toEqual(['book', 'excellent', 'good', 'blunder']);
  expect(suggestions.flatMap(({ arrow }) => arrow ? [[arrow.kind, arrow.color, arrow.rank]] : [])).toEqual([
    ['excellent', 'var(--guide-excellent)', 2],
    ['good', 'var(--guide-good)', 3],
  ]);
});

it('marks a sound sacrifice as brilliant and reports black moves in white points', () => {
  const chess = new Chess();
  for (const san of ['e4', 'e5', 'Nf3', 'Nc6']) chess.move(san);
  const [sacrifice] = suggestedMoves(chess.fen(), {
    score: { cp: 0 }, best: 'f3d4', lines: [{ score: { cp: 12 }, moves: ['f3d4', 'e5d4'] }],
  }, null);
  expect(sacrifice.arrow?.kind).toBe('brilliant');
  chess.move('Bb5');
  const [black] = suggestedMoves(chess.fen(), {
    score: { cp: -60 }, best: 'a7a6', lines: [{ score: { cp: 60 }, moves: ['a7a6'] }],
  }, null);
  expect(black.score).toEqual({ cp: -60 });
});

it('shows provisional arrows without move-quality icons until the board search completes', () => {
  const fen = new Chess().fen();
  const evaluation: Eval = {
    score: { cp: 0 }, best: 'e2e4', lines: [{ score: { cp: 0 }, moves: ['e2e4'] }],
  };
  const [partial] = suggestedMoves(fen, { ...evaluation, depth: 14 }, null);
  expect(partial.kind).toBeNull();
  expect(partial.arrow).toMatchObject({ rank: 1, id: 'e2e4' });
  expect(partial.arrow?.kind).toBeUndefined();
  expect(suggestedMoves(fen, { ...evaluation, depth: 20 }, null)[0].kind).toBe('best');
});

it('gợi ý chiếu hết trùng nhãn xem lại kể cả khi nước đó có trong sách', () => {
  const chess = new Chess();
  for (const san of ['f3', 'e5', 'g4']) chess.move(san);
  const fen = chess.fen();
  const book = new Map([fen, chess.move('Qh4#').after].map((f) => [bookKey(f), { eco: 'A00', name: 'Fool’s Mate' }]));
  const [mate] = suggestedMoves(fen, {
    score: { mate: -1 }, best: 'd8h4', depth: 20, lines: [{ score: { mate: 1 }, moves: ['d8h4'] }],
  }, book);
  expect(mate.kind).toBe('best');
  expect(mate.arrow?.kind).toBe('best');
});
