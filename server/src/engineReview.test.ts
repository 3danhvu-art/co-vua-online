import { replay } from 'shared';
import { describe, expect, it } from 'vitest';
import { NO_ENGINE_REVIEW, reviewGame } from './engineReview';

// 16 nước không lặp thế cờ: lặp 3 lần là hòa, reviewGame dừng ở đó.
const moves = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'];

const actualLan = (prefix: readonly string[]) => {
  const next = [...prefix, moves[prefix.length]];
  return replay(next).history({ verbose: true }).at(-1)?.lan ?? '';
};

describe('reviewGame', () => {
  it('báo insufficient khi ván quá ngắn', async () => {
    const result = await reviewGame(['e4', 'e5'], async () => ({
      bestLan: 'e2e4', actualLan: 'e2e4', bestCp: 30, actualCp: 30,
    }));
    expect(result.status).toBe('insufficient');
  });

  it('đánh dấu nghi ngờ khi trùng engine cao và mất điểm thấp', async () => {
    const result = await reviewGame(moves, async (prefix) => {
      const lan = actualLan(prefix);
      return { bestLan: lan, actualLan: lan, bestCp: 30, actualCp: 20 };
    });
    expect(result.status).toBe('reviewed');
    expect(result.topMoveMatchRate).toBe(1);
    expect(result.avgCpLoss).toBe(10);
    expect(result.suspicious).toBe(true);
  });

  it('không nghi ngờ khi sai engine nhiều', async () => {
    const result = await reviewGame(moves, async () => ({
      bestLan: 'e2e4', actualLan: 'd2d4', bestCp: 100, actualCp: 50,
    }));
    expect(result.suspicious).toBe(false);
  });

  it('failed khi analyzer gặp lỗi', async () => {
    const result = await reviewGame(moves, async () => { throw new Error('stockfish') });
    expect(result.status).toBe('failed');
  });

  it('có trạng thái not_configured mặc định', () => {
    expect(NO_ENGINE_REVIEW.status).toBe('not_configured');
  });
});
