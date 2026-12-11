import { replay } from 'shared';
import { describe, expect, it, vi } from 'vitest';
import { NO_ENGINE_REVIEW, reviewGame } from './engineReview';

const moves = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6'.split(' ');

const actualLan = (prefix: readonly string[]) => replay(prefix).move(moves[prefix.length]).lan;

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
      const alternative = prefix.length % 4 === 3
        ? replay(prefix).moves({ verbose: true }).find((move) => move.lan !== lan)
        : undefined;
      return { bestLan: alternative?.lan ?? lan, actualLan: lan, bestCp: 30, actualCp: alternative ? -10 : 30 };
    });
    expect(result).toMatchObject({
      status: 'reviewed', positions: 16, topMoveMatchRate: 0.75, avgCpLoss: 10, suspicious: true,
    });
  });

  it('không nghi ngờ khi sai engine nhiều', async () => {
    const result = await reviewGame(moves, async (prefix) => {
      const lan = actualLan(prefix);
      const alternative = replay(prefix).moves({ verbose: true }).find((move) => move.lan !== lan);
      return { bestLan: alternative!.lan, actualLan: lan, bestCp: 100, actualCp: 50 };
    });
    expect(result).toMatchObject({
      status: 'reviewed', positions: 16, topMoveMatchRate: 0, avgCpLoss: 50, suspicious: false,
    });
  });

  it('dừng chấm ngay khi ván đã hòa do lặp thế', async () => {
    const repeated = Array.from({ length: 4 }, () => ['Nf3', 'Nf6', 'Ng1', 'Ng8']).flat();
    const analyze = vi.fn(async () => ({ bestLan: null, actualLan: '', bestCp: null, actualCp: null }));
    const result = await reviewGame(repeated, analyze);
    expect(result).toMatchObject({ status: 'insufficient', positions: 8, suspicious: false });
    expect(analyze).toHaveBeenCalledTimes(8);
  });

  it('failed khi analyzer gặp lỗi', async () => {
    const result = await reviewGame(moves, async () => { throw new Error('stockfish') });
    expect(result.status).toBe('failed');
  });

  it('có trạng thái not_configured mặc định', () => {
    expect(NO_ENGINE_REVIEW.status).toBe('not_configured');
  });
});
