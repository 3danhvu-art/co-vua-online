import { describe, expect, it } from 'vitest';
import { accuracy, type Eval, evalBarPercent, finalEval, gameAccuracy, moveAccuracy, scoreLabel, toWhite, winChance } from './judge';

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
    expect(finalEval('f3 e5 g4 Qh4#'.split(' '))).toEqual({ score: { mate: -1 }, best: null, lines: [], terminal: true });
    expect(finalEval('Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8'.split(' '))).toEqual({ score: { cp: 0 }, best: null, lines: [], terminal: true });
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

  it('chừa biên trên thanh đánh giá cho điểm CP và dành 0 hoặc 100 cho chiếu hết', () => {
    expect(evalBarPercent({ cp: 2500 })).toBe(97);
    expect(evalBarPercent({ cp: -2500 })).toBe(3);
    expect(evalBarPercent({ mate: 2 })).toBe(100);
    expect(evalBarPercent({ mate: -3 })).toBe(0);
  });

  const position = (score: Eval['score']): Eval => ({ score, best: null, lines: [] });

  it('gán độ chính xác theo bên đi đầu và kẹp điểm cực trị giống như chiếu hết', () => {
    const evals = [position({ cp: 0 }), position({ cp: 3200 }), position({ mate: 2 })];
    const loss = Math.round(moveAccuracy(winChance({ cp: 1000 }) - 50));
    expect(gameAccuracy(evals, 'b')).toEqual({ b: loss, w: 100 });
    expect(gameAccuracy(evals, 'w')).toEqual({ w: 100, b: 100 });
    expect(gameAccuracy([evals[0], evals[1]])).toEqual({ w: 100, b: null });
  });

  it('bỏ qua đoạn sách không có điểm và giữ đúng màu của bên rời sách', () => {
    expect(gameAccuracy([undefined, undefined, undefined])).toEqual({ w: null, b: null });
    expect(gameAccuracy([undefined, position({ cp: 0 }), position({ cp: 0 })])).toEqual({ w: null, b: 100 });
  });

  it('giữ điểm nước tốt nhất của Đen, vẫn trừ lỗi Trắng và dùng điểm thô khi thiếu nhận xét', () => {
    const evals = [0, 160, -40, 60].map((cp) => position({ cp }));
    const result = gameAccuracy(evals, 'b', [{ drop: 0 }, { drop: 8 }, undefined]);
    expect(result.w).toBe(Math.round(moveAccuracy(8)));
    expect(result.b).toBeGreaterThan(gameAccuracy(evals, 'b').b!);
    expect(result.b).toBeLessThan(100);
  });

  it('tổng hợp với trọng số biến động từng nửa nước và xử lý độ chính xác 0%', () => {
    const evals = [1000, -1000, 0, 0, 0].map((cp) => position({ cp }));
    expect(gameAccuracy(evals)).toEqual({ w: 3, b: 17 });
    expect(gameAccuracy([evals[0], undefined, evals[2], evals[3]])).toEqual({ w: 100, b: null });
  });
});
