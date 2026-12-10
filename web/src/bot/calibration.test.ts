import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { type Book, bookKey } from '../analysis/openings';
import { pickBookMove } from './bookMove';
import { LEVELS, type Level } from './engine';

describe('8-tier Bot Elo calibration invariants', () => {
  const orderedKeys: Level[] = [
    'elo400',
    'elo600',
    'elo800',
    'elo1000',
    'elo1200',
    'elo1500',
    'elo1800',
    'elo2200',
  ];

  it('8 mức Elo có chỉ số Elo và Skill Level tăng dần đơn điệu', () => {
    for (let i = 1; i < orderedKeys.length; i++) {
      const prev = LEVELS[orderedKeys[i - 1]];
      const curr = LEVELS[orderedKeys[i]];
      expect(curr.elo).toBeGreaterThan(prev.elo);
      expect(curr.skill).toBeGreaterThan(prev.skill);
    }
  });

  it('các mức < 1350 dùng MultiPV + giới hạn sai số cpLoss; mức 1500/1800 bật UCI_LimitStrength', () => {
    for (const key of ['elo400', 'elo600', 'elo800', 'elo1000', 'elo1200'] as Level[]) {
      const cfg = LEVELS[key];
      expect(cfg.limitStrength).toBe(false);
      expect(cfg.multipv).toBeGreaterThanOrEqual(2);
      expect(cfg.maxCpLoss).toBeGreaterThan(0);
      const weightSum = cfg.pvWeights.reduce((a, b) => a + b, 0);
      expect(weightSum).toBeCloseTo(1, 5);
    }

    expect(LEVELS.elo1500.limitStrength).toBe(true);
    expect(LEVELS.elo1500.uciElo).toBe(1500);
    expect(LEVELS.elo1800.limitStrength).toBe(true);
    expect(LEVELS.elo1800.uciElo).toBe(1800);
    expect(LEVELS.elo2200.limitStrength).toBe(false);
    expect(LEVELS.elo2200.skill).toBe(20);
  });
});

describe('pickBookMove', () => {
  function sampleBook(): Book {
    const book: Book = new Map();
    for (const san of ['e4', 'd4', 'c4', 'Nf3']) {
      const c = new Chess();
      c.move(san);
      book.set(bookKey(c.fen()), { eco: 'A00', name: `Opening ${san}` });
    }
    return book;
  }

  it('không dùng sách khai cuộc cho bot dưới 1000 Elo', () => {
    const book = sampleBook();
    expect(pickBookMove([], book, LEVELS.elo800)).toBeNull();
  });

  it('chọn đa dạng các nước khai cuộc hợp lệ trong sách cho bot >= 1000 Elo', () => {
    const book = sampleBook();
    const first = pickBookMove([], book, LEVELS.elo1200, () => 0.0);
    const last = pickBookMove([], book, LEVELS.elo1200, () => 0.99);
    expect(first).not.toBeNull();
    expect(last).not.toBeNull();
    expect(`${first!.from}${first!.to}`).not.toBe(`${last!.from}${last!.to}`);
  });
});
