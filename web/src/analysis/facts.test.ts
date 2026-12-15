import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { classify } from './classify';
import { explain } from './explain';
import { suggestedMoves } from './guide';
import { moveFacts } from './facts';
import { winChance } from './judge';
import type { Eval } from './judge';
import type { Line } from '../bot/engine';

const at = (sans: string) => {
  const c = new Chess();
  for (const s of sans.split(' ').filter(Boolean)) c.move(s);
  return c;
};
const ev = (cp: number, lines: Line[] = [], best: string | null = lines[0]?.moves[0] ?? null): Eval => ({ score: { cp }, best, lines });
const line = (cp: number, ...moves: string[]): Line => ({ score: { cp }, moves });

describe('moveFacts', () => {
  const opening = at('e4 e5 Nf3 Nc6');
  it('detects a sacrifice', () => {
    const before = ev(0, [line(0, 'f1b5'), line(-10, 'd2d4')]);
    const after = ev(0, [line(0, 'e5d4')]);
    expect(moveFacts(opening.fen(), 'f3d4', before, after, false).sacrifice).toBe('n');
    expect(moveFacts(opening.fen(), 'f1c4', before, after, false).sacrifice).toBeNull();
  });
  it('detects a lost piece', () => {
    const chess = at('e4 e5 Qh5 Nc6');
    const before = ev(300, [line(300, 'f1c4')]);
    const after = ev(-600, [line(-600, 'e8f7')]);
    const f = moveFacts(chess.fen(), 'h5f7', before, after, false);
    expect(f.lost?.piece).toBe('q');
  });
  it('detects a missed capture', () => {
    // Black rook on d4 hangs to the white queen on d1.
    const fen = '4k3/8/8/8/3r4/8/8/3QK3 w - - 0 1';
    const before = ev(500, [line(500, 'd1d4', 'e8d8')]);
    const after = ev(0, [line(0, 'd4d1')]);
    const f = moveFacts(fen, 'e1e2', before, after, false);
    expect(f.missedGain).toBe('r');
    expect(f.better?.reason).toEqual({ gain: 'r' });
    expect(f.better?.lan).toBe('d1d4');
  });
  it('detects checkmate', () => {
    const chess = at('f3 e5 g4');
    const before = ev(-900, [line(900, 'd8h4')]);
    const after: Eval = { score: { mate: -1 }, best: null, lines: [] };
    const f = moveFacts(chess.fen(), 'd8h4', before, after, false);
    expect(f.mate).toBe(true);
    expect(f.mateFound).toBeNull();
  });
  it('rates a real checkmate as best even when the engine listed another mate', () => {
    const fen = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';
    const before: Eval = { score: { mate: 1 }, best: 'g6g7', lines: [{ score: { mate: 1 }, moves: ['g6g7'] }] };
    const after: Eval = { score: { mate: 1 }, best: null, lines: [] };
    const facts = moveFacts(fen, 'g6g8', before, after, false);
    expect(facts.isBest).toBe(false);
    expect(facts.mate).toBe(true);
    expect(classify(facts)).toBe('best');
  });
  it('one legal line gives no secondGap', () => {
    const f = moveFacts(opening.fen(), 'f1c4', ev(0, [line(0, 'f1c4')]), ev(0, [line(0, 'g8f6')]), false);
    expect(f.secondGap).toBeNull();
    expect(f.isBest).toBe(true);
  });

  it('an equal trade is not a sacrifice', () => {
    const chess = at('d4 Nf6 Bg5 e6');
    const before = ev(0, [line(0, 'g5f6')]);
    const after = ev(0, [line(0, 'g7f6')]);
    const f = moveFacts(chess.fen(), 'g5f6', before, after, false);
    expect(f.sacrifice).toBeNull();
    expect(f.evenTrade).toBe(true);
  });
  it('a normal castle is not a sacrifice', () => {
    const chess = at('e4 e5 Nf3 Nc6 Bc4 Bc5');
    const f = moveFacts(chess.fen(), 'e1g1', ev(0, [line(0, 'e1g1')]), ev(0, [line(0, 'g8f6')]), false);
    expect(f.sacrifice).toBeNull();
  });
  it('computes win chances from the mover point of view for Black', () => {
    const chess = at('e4');
    const before = ev(100, [line(-100, 'e7e5'), line(-300, 'c7c5')]);
    const after = ev(300, [line(300, 'g1f3')]);
    const f = moveFacts(chess.fen(), 'a7a6', before, after, false);
    expect(f.mover).toBe('b');
    expect(f.beforeWin).toBeCloseTo(winChance({ cp: -100 }), 5);
    expect(f.afterWin).toBeCloseTo(winChance({ cp: -300 }), 5);
    expect(f.drop).toBeCloseTo(winChance({ cp: -100 }) - winChance({ cp: -300 }), 5);
    expect(f.secondGap).toBeCloseTo(winChance({ cp: -100 }) - winChance({ cp: -300 }), 5);
    expect(f.better?.lan).toBe('e7e5');
    expect(f.better?.score).toEqual({ cp: 100 });
  });
  it('khóa mức tụt điểm của PV2/PV3 cùng độ sâu nhưng giữ Win% sau nước thực', () => {
    const fen = at('e4').fen();
    const before = ev(100, [line(-100, 'e7e5'), line(-101, 'c7c5'), line(-140, 'e7e6')]);
    const after = ev(400);
    const second = moveFacts(fen, 'c7c5', before, after, false);
    const third = moveFacts(fen, 'e7e6', before, after, false);
    expect(second.isBest).toBe(false);
    expect(second.drop).toBeLessThan(0.1);
    expect(third.drop).toBeCloseTo(winChance({ cp: -100 }) - winChance({ cp: -140 }));
    expect(third.afterWin).toBeCloseTo(winChance({ cp: -400 }));
    const intoMate = moveFacts(fen, 'c7c5', before, { score: { mate: 2 }, best: null, lines: [] }, false);
    expect(classify(intoMate)).toBe('blunder');
    expect(intoMate.drop).toBeCloseTo(winChance({ cp: -100 }));
  });
  it('cập nhật nhãn PV3 khi phát hiện đòn chiếu hết sau Kf2 ở tàn cuộc Xe', () => {
    const fen = '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1';
    const before = { ...ev(-620, [line(-620, 'e1d1'), line(-620, 'e1d2'), line(-762, 'e1f2')]), depth: 19 };
    const after: Eval = { score: { mate: -12 }, best: null, lines: [], depth: 18 };
    expect(suggestedMoves(fen, before, null)[2].kind).toBe('good');
    const facts = moveFacts(fen, 'e1f2', before, after, false);
    expect(facts.mateAllowed).toBe(12);
    expect(facts.drop).toBeCloseTo(winChance(before.score));
    expect(classify(facts)).toBe('inaccuracy');
  });

  it('giữ cùng nhãn và điểm PV2 cho Đen khi thế tiếp theo được đánh giá khả quan hơn', () => {
    const fen = at('e4').fen();
    const before = ev(0, [line(0, 'e7e5'), line(-80, 'c7c5')]);
    const after = ev(10, [line(10, 'g1f3')]);
    const second = moveFacts(fen, 'c7c5', before, after, false);
    const suggestion = suggestedMoves(fen, before, null)[1];
    expect(suggestion.kind).toBe('inaccuracy');
    expect(classify(second)).toBe(suggestion.kind);
    expect(second.drop).toBeCloseTo(50 - winChance({ cp: -80 }));
    expect(second.afterWin).toBeCloseTo(winChance({ cp: -10 }));
    expect(explain(second, classify(second), null, before.score, after.score).main).toContain('+0.8');
  });

  it('không trừ điểm nước đồng hạng được xác nhận có đòn chiếu hết', () => {
    const fen = '8/7P/k7/8/8/8/8/4K3 w - - 0 1';
    const before = ev(950, [line(950, 'e1e2'), line(950, 'h7h8q')]);
    const after: Eval = { score: { mate: 7 }, best: 'a6b5', lines: [] };
    const promotion = moveFacts(fen, 'h7h8q', before, after, false);
    expect(promotion).toMatchObject({ isBest: true, drop: 0, mateFound: 7 });
    expect(classify(promotion)).toBe('best');
  });

  it('dùng kết quả hòa thật khi PV2 gây hết nước đi', () => {
    const fen = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';
    const before = ev(500, [line(500, 'g6g7'), line(490, 'g6f5')]);
    const after: Eval = { score: { cp: 0 }, best: null, lines: [], terminal: true };
    const board = new Chess(fen);
    board.move('g6f5');
    expect(board.isStalemate()).toBe(true);
    const draw = moveFacts(fen, 'g6f5', before, after, false);
    expect(draw.drop).toBeCloseTo(winChance({ cp: 500 }) - 50);
    expect(classify(draw)).toBe('blunder');
    expect(suggestedMoves(fen, before, null)[1]).toMatchObject({ kind: 'blunder', score: { cp: 0 } });
  });

  it('mate fields', () => {
    const start = opening.fen();
    const lines = [line(0, 'f1c4')];
    expect(moveFacts(start, 'a2a3', ev(0, lines), { score: { mate: 3 }, best: null, lines: [] }, false).mateFound).toBe(3);
    const mateBefore: Eval = { score: { mate: 2 }, best: 'f1c4', lines: [{ score: { mate: 2 }, moves: ['f1c4'] }] };
    const missed = moveFacts(start, 'a2a3', mateBefore, ev(50), false);
    expect(missed.mateMissed).toBe(2);
    const allowed = moveFacts(start, 'a2a3', ev(0, lines), { score: { mate: -2 }, best: null, lines: [] }, false);
    expect(allowed.mateAllowed).toBe(2);
    expect(allowed.mateFound).toBeNull();
  });
  it('detects a won piece', () => {
    const fen = '4k3/8/8/8/3r4/8/8/3QK3 w - - 0 1';
    const f = moveFacts(fen, 'd1d4', ev(500, [line(500, 'd1d4')]), ev(500), false);
    expect(f.gained).toBe('r');
    expect(f.evenTrade).toBe(false);
  });

  it('a queen trade then a lost knight reports the knight', () => {
    const fen = '3q2k1/1b6/8/8/4N3/8/P3K3/3Q4 w - - 0 1';
    const before = ev(0, [line(0, 'e4c3')]);
    const after = ev(-300, [line(-300, 'd8d1', 'e2d1', 'b7e4')]);
    const f = moveFacts(fen, 'a2a3', before, after, false);
    expect(f.lost?.piece).toBe('n');
  });
  it('a queen trade then a won knight reports the knight as missed', () => {
    const fen = '3q4/p3k3/8/4n3/8/8/1B6/3Q2K1 w - - 0 1';
    const before = ev(300, [line(300, 'd1d8', 'e7d8', 'b2e5')]);
    const after = ev(0, [line(0, 'a7a6')]);
    const f = moveFacts(fen, 'g1h1', before, after, false);
    expect(f.missedGain).toBe('n');
    expect(f.better?.reason).toEqual({ gain: 'n' });
  });
  it('no lost piece when the best line loses the same material', () => {
    const fen = '3q2k1/1b6/8/8/4N3/8/P3K3/3Q4 w - - 0 1';
    const before = ev(-300, [line(-300, 'a2a4', 'd8d1', 'e2d1', 'b7e4')]);
    const after = ev(-300, [line(-300, 'd8d1', 'e2d1', 'b7e4')]);
    expect(moveFacts(fen, 'a2a3', before, after, false).lost).toBeNull();
  });
  it('a recapture is an even trade, not a free piece', () => {
    const prev = at('d4 Nf6 Bg5 e6');
    const chess = at('d4 Nf6 Bg5 e6 Bxf6');
    const before = ev(0, [line(0, 'd8f6'), line(-300, 'a7a6')]);
    const after = ev(0, [line(0, 'g1f3')]);
    const f = moveFacts(chess.fen(), 'd8f6', before, after, false, prev.fen());
    expect(f.gained).toBeNull();
    expect(f.evenTrade).toBe(true);
    expect(f.trivialRecapture).toBe(true);
    expect(classify(f)).toBe('best');
  });
  it('a piece the opponent cannot legally take is not a sacrifice', () => {
    // Nc5 gives discovered check; dxc5 is illegal.
    const fen = '4k3/8/3p4/8/4N3/8/8/4R1K1 w - - 0 1';
    const f = moveFacts(fen, 'e4c5', ev(0, [line(0, 'e4c5')]), ev(0, [line(0, 'e8d8')]), false);
    expect(f.sacrifice).toBeNull();
  });
  it('an engine move that cannot be converted gives no better move', () => {
    const f = moveFacts(opening.fen(), 'a2a3', ev(0, [line(0, 'z9z9')]), ev(0), false);
    expect(f.better).toBeNull();
  });
  it('a promotion in the best line is not a captured queen', () => {
    // Trắng đi Vua thay vì phong cấp; đường tốt nhất phong Hậu, Đen không mất quân nào.
    const fen = '7k/P7/8/8/8/8/8/6K1 w - - 0 1';
    const before = ev(900, [line(900, 'a7a8q', 'h8h7')]);
    const after = ev(0, [line(0, 'h8g7')]);
    const f = moveFacts(fen, 'g1f1', before, after, false);
    expect(f.missedGain).toBeNull();
    expect(f.better?.reason).toBeNull();
  });
  it('an opponent promotion in the line does not hide a real loss', () => {
    // Đen phong Hậu rồi ăn Mã trắng: Trắng mất Mã thật.
    const fen = '7k/8/8/8/8/8/p7/1N4K1 w - - 0 1';
    const before = ev(0, [line(0, 'g1f2')]);
    const after = ev(-900, [line(900, 'a2b1q', 'f2e3')]);
    const f = moveFacts(fen, 'g1h2', before, after, false);
    expect(f.lost?.piece).toBe('n');
  });
});

describe('check types', () => {
  it.each([
    ['direct', '4k3/8/8/8/8/8/8/R6K w - - 0 1', 'a1e1'],
    ['discovered', '4k3/8/8/8/8/8/4B3/4R2K w - - 0 1', 'e2d3'],
    ['double', '4k3/8/8/8/8/8/4B3/4R2K w - - 0 1', 'e2b5'],
    ['direct', '5k2/8/8/8/8/8/8/4K2R w K - 0 1', 'e1g1'],
    ['mate', at('f3 e5 g4').fen(), 'd8h4'],
    [null, new Chess().fen(), 'e2e4'],
  ])('recognizes %s for %s after %s', (kind, fen, lan) => {
    expect(moveFacts(fen, lan, ev(0), ev(0), false).check).toBe(kind);
  });
});
