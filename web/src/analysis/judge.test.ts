import { describe, expect, it } from 'vitest';
import { accuracy, finalEval, judgeMove, scoreLabel, toWhite, winChance } from './judge';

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

describe('judgeMove', () => {
  const even = { score: { cp: 0 }, best: 'e2e4' };
  it('đúng nước máy chọn', () => {
    expect(judgeMove(even, { score: { cp: -500 }, best: null }, 'w', 'e2e4').kind).toBe('best');
  });
  it('phân loại theo lợi thế bị mất của người đi', () => {
    expect(judgeMove(even, { score: { cp: -10 }, best: null }, 'w', 'a2a3').kind).toBe('excellent');
    expect(judgeMove(even, { score: { cp: -80 }, best: null }, 'w', 'a2a3').kind).toBe('inaccuracy');
    expect(judgeMove(even, { score: { cp: -400 }, best: null }, 'w', 'a2a3').kind).toBe('blunder');
  });
  it('với đen, điểm của trắng tăng là mất', () => {
    expect(judgeMove(even, { score: { cp: 400 }, best: null }, 'b', 'a7a6').kind).toBe('blunder');
    expect(judgeMove(even, { score: { cp: -400 }, best: null }, 'b', 'a7a6').drop).toBe(0);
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
