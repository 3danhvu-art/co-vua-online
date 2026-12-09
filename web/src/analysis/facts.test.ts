import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { moveFacts } from './facts';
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
    const before = ev(-900, [line(-900, 'd8h4')]);
    const after: Eval = { score: { mate: -1 }, best: null, lines: [] };
    const f = moveFacts(chess.fen(), 'd8h4', { ...before, score: { cp: 900 } }, after, false);
    expect(f.mate).toBe(true);
    expect(f.mateFound).toBeNull();
  });
  it('one legal line gives no secondGap', () => {
    const f = moveFacts(opening.fen(), 'f1c4', ev(0, [line(0, 'f1c4')]), ev(0, [line(0, 'g8f6')]), false);
    expect(f.secondGap).toBeNull();
    expect(f.isBest).toBe(true);
  });
});
