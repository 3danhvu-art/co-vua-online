import { describe, expect, it } from 'vitest';
import { classify } from './classify';
import type { Facts } from './facts';

const facts = (patch: Partial<Facts> = {}): Facts => ({
  mover: 'w',
  lan: 'a2a3',
  san: 'a3',
  isBest: false,
  drop: 0,
  beforeWin: 50,
  afterWin: 50,
  secondGap: null,
  book: false,
  sacrifice: null,
  mate: false,
  check: null,
  mateFound: null,
  mateMissed: null,
  mateAllowed: null,
  lost: null,
  gained: null,
  missedGain: null,
  evenTrade: false,
  better: null,
  ...patch,
});

describe('classify', () => {
  it('book beats best', () => {
    expect(classify(facts({ book: true, isBest: true }))).toBe('book');
  });
  it('brilliant needs afterWin >= 50', () => {
    const f = { isBest: true, sacrifice: 'n' as const, beforeWin: 60 };
    expect(classify(facts({ ...f, afterWin: 50 }))).toBe('brilliant');
    expect(classify(facts({ ...f, afterWin: 49 }))).toBe('best');
    expect(classify(facts({ ...f, afterWin: 80, beforeWin: 90 }))).toBe('best');
  });
  it('great needs a big gap in a non-decided position', () => {
    expect(classify(facts({ isBest: true, secondGap: 10, beforeWin: 50 }))).toBe('great');
    expect(classify(facts({ isBest: true, secondGap: null, beforeWin: 50 }))).toBe('best');
    expect(classify(facts({ isBest: true, secondGap: 10, beforeWin: 95 }))).toBe('best');
  });
  it('drop thresholds', () => {
    expect(classify(facts({ drop: 1.9 }))).toBe('excellent');
    expect(classify(facts({ drop: 2 }))).toBe('good');
    expect(classify(facts({ drop: 4.9 }))).toBe('good');
    expect(classify(facts({ drop: 9.9 }))).toBe('inaccuracy');
    expect(classify(facts({ drop: 19.9 }))).toBe('mistake');
    expect(classify(facts({ drop: 20 }))).toBe('blunder');
  });
  it('miss replaces mistake, but not when a piece was lost', () => {
    expect(classify(facts({ drop: 15, missedGain: 'r' }))).toBe('miss');
    expect(classify(facts({ drop: 15, mateMissed: 3 }))).toBe('miss');
    expect(classify(facts({ drop: 30, missedGain: 'r' }))).toBe('miss');
    expect(classify(facts({ drop: 15, missedGain: 'p' }))).toBe('mistake');
    expect(classify(facts({ drop: 30, missedGain: 'r', lost: { piece: 'n', square: 'c3', undefended: true } }))).toBe('blunder');
  });
});
