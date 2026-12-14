import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { type Book, bookKey } from '../analysis/openings';
import { pickBookMove } from './bookMove';
import { LEVELS, type Level } from './engine';
import { loadBotMatch, saveBotMatch } from './storage';

const movetimeOf = (go: string) => {
  const m = /\bmovetime (\d+)$/.exec(go);
  return m ? Number(m[1]) : 0;
};

describe('Bot Elo calibration invariants', () => {
  const orderedKeys: Level[] = [
    'elo400',
    'elo600',
    'elo800',
    'elo1000',
    'elo1200',
    'elo1400',
    'elo1500',
    'elo1800',
    'elo2200',
    'elo2500',
    'elo2800',
    'elo3200',
    'elo3600',
  ];

  it('có đủ các mức Elo từ 400 đến 3600 với chỉ số Elo tăng dần nghiêm ngặt', () => {
    expect(Object.keys(LEVELS)).toEqual(orderedKeys);
    for (let i = 1; i < orderedKeys.length; i++) {
      const prev = LEVELS[orderedKeys[i - 1]];
      const curr = LEVELS[orderedKeys[i]];
      expect(curr.elo).toBeGreaterThan(prev.elo);
      expect(curr.skill).toBeGreaterThanOrEqual(prev.skill);
    }
    for (let i = 1; i <= orderedKeys.indexOf('elo2200'); i++) {
      expect(LEVELS[orderedKeys[i]].skill).toBeGreaterThan(LEVELS[orderedKeys[i - 1]].skill);
    }
  });

  it('đặt mục tiêu depth 14–16 tăng dần, có giới hạn thời gian ở mọi mức', () => {
    let previous = 14;
    for (const key of orderedKeys) {
      const { go } = LEVELS[key];
      const depth = Number(/^go depth (14|15|16) movetime /.exec(go)?.[1]);
      expect(depth).toBeGreaterThanOrEqual(previous);
      expect(movetimeOf(go)).toBeGreaterThanOrEqual(1_500);
      expect(movetimeOf(go)).toBeLessThanOrEqual(3_000);
      previous = depth;
    }
    expect(previous).toBe(16);
  });

  it('phân tách đúng chiến lược MultiPV, UCI_LimitStrength và Engine toàn lực', () => {
    for (const key of ['elo400', 'elo600', 'elo800', 'elo1000'] as const) {
      const cfg = LEVELS[key];
      expect(cfg.limitStrength).toBe(false);
      expect(cfg.multipv).toBeGreaterThanOrEqual(2);
      expect(cfg.maxCpLoss).toBeGreaterThan(0);
      expect(cfg.pvWeights).toHaveLength(cfg.multipv);
      const weightSum = cfg.pvWeights.reduce((a, b) => a + b, 0);
      expect(weightSum).toBeCloseTo(1, 5);
    }

    for (const [key, elo] of [
      ['elo1200', 1320],
      ['elo1400', 1400],
      ['elo1500', 1500],
      ['elo1800', 1800],
      ['elo2200', 2200],
      ['elo2500', 2500],
      ['elo2800', 2800],
    ] as const) {
      expect(LEVELS[key].limitStrength).toBe(true);
      expect(LEVELS[key].uciElo).toBe(elo);
      expect(LEVELS[key].multipv).toBe(1);
    }

    for (const key of ['elo3200', 'elo3600'] as const) {
      expect(LEVELS[key].limitStrength).toBe(false);
      expect(LEVELS[key].skill).toBe(20);
    }
    expect(movetimeOf(LEVELS.elo3600.go)).toBeGreaterThan(movetimeOf(LEVELS.elo3200.go));
    expect(movetimeOf(LEVELS.elo3200.go)).toBeGreaterThan(movetimeOf(LEVELS.elo2800.go));
    expect(movetimeOf(LEVELS.elo2800.go)).toBeGreaterThan(movetimeOf(LEVELS.elo2500.go));
  });

  it('loadBotMatch khôi phục được cả 4 mức siêu cấp mới (2500..3600)', () => {
    const map = new Map<string, string>();
    const store = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
      removeItem: (k: string) => void map.delete(k),
    };
    for (const level of ['elo2500', 'elo2800', 'elo3200', 'elo3600'] as const) {
      saveBotMatch(store, { level, you: 'w', moves: ['e4'] });
      expect(loadBotMatch(store)).toMatchObject({ level, you: 'w', moves: ['e4'] });
    }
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
