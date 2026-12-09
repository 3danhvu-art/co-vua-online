import { describe, expect, it } from 'vitest';
import { accuracy, finalEval, scoreLabel, toWhite, winChance } from './judge';

describe('winChance', () => {
  it('cân bằng là 50, chiếu hết là 0 hoặc 100', () => {
    expect(winChance({ cp: 0 })).toBe(50);
    expect(winChance({ cp: 300 })).toBeGreaterThan(70);
    expect(winChance({ mate: 3 })).toBe(100);
    expect(winChance({ mate: -1 })).toBe(0);
  });
});

describe('toWhite', () => {
  it('đổi dấu khi đen đến lượt', () => {
    expect(toWhite({ cp: 40 }, 'b')).toEqual({ cp: -40 });
    expect(toWhite({ mate: 2 }, 'w')).toEqual({ mate: 2 });
  });
});

describe('finalEval', () => {
  it('chiếu hết và hoà không cần hỏi máy', () => {
    expect(finalEval('f3 e5 g4 Qh4#'.split(' '))).toEqual({ score: { mate: -1 }, best: null, lines: [] });
    expect(finalEval('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8'.split(' '))).toEqual({ score: { cp: 0 }, best: null, lines: [] });
    expect(finalEval([])).toBeNull();
  });
});

describe('accuracy và nhãn', () => {
  it('không mất gì là 100', () => {
    expect(accuracy([0, 0])).toBe(100);
    expect(accuracy([100])).toBe(0);
    expect(accuracy([])).toBeNull();
  });
  it('nhãn điểm', () => {
    expect(scoreLabel({ cp: 132 })).toBe('+1.3');
    expect(scoreLabel({ cp: -50 })).toBe('-0.5');
    expect(scoreLabel({ mate: -3 })).toBe('-M3');
  });
});
