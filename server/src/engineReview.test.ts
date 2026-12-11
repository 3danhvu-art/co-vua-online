import { Chess } from 'chess.js';
import { describe, expect, it, vi } from 'vitest';
import { NO_ENGINE_REVIEW, reviewGame } from './engineReview';

const moves = [
  'Nf3', 'Na6', 'Nd4', 'h6', 'Nc3', 'g5', 'g3', 'c6', 'Ncb5', 'Nc7',
  'f3', 'b6', 'Rg1', 'f5', 'h3', 'Nf6', 'Nd6+', 'exd6', 'Nb5', 'g4',
  'd4', 'Ncd5', 'a4', 'Ne3', 'Ra3', 'Ned5', 'hxg4', 'Rb8', 'Qd3', 'Ra8',
  'Bg2', 'Ne3', 'Qd2', 'Nh7', 'Qa5', 'Qc7', 'Nxd6+', 'Kd8', 'Rh1', 'Bg7',
];

describe('reviewGame', () => {
  it('báo insufficient khi ván quá ngắn và bỏ sáu ply đầu', async () => {
    const analyze = vi.fn();
    const result = await reviewGame(moves.slice(0, 6), analyze);
    expect(result).toMatchObject({ status: 'insufficient', positions: 0 });
    expect(analyze).not.toHaveBeenCalled();
  });

  it('đánh giá riêng từng bên sau khai cuộc, bỏ vị trí chỉ có một nước', async () => {
    const analyzed: number[] = [];
    const result = await reviewGame(moves, async (prefix, lan) => {
      analyzed.push(prefix.length);
      const white = prefix.length % 2 === 0;
      return { bestLan: white ? lan : 'a1a2', actualLan: lan, bestCp: 200, actualCp: white ? 200 : 0 };
    });
    const replay = new Chess();
    const expected = moves.flatMap((move, ply) => {
      const include = ply >= 6 && replay.moves().length > 1;
      replay.move(move);
      return include ? [ply] : [];
    });
    expect(analyzed).toEqual(expected);
    // After Nd6+, Black's only legal reply is exd6.
    expect(analyzed).not.toContain(17);
    expect(result).toMatchObject({
      status: 'reviewed', positions: expected.length, suspicious: true,
      players: {
        w: { topMoveMatchRate: 1, avgCpLoss: 0, accuracy: 100, suspicious: true },
        b: { topMoveMatchRate: 0, avgCpLoss: 200, suspicious: false },
      },
    });
  });

  it('không đánh dấu một bên khi chưa đủ số vị trí dù tổng mẫu đủ', async () => {
    const result = await reviewGame(moves.slice(0, 20), async (_, lan) => ({
      bestLan: lan, actualLan: lan, bestCp: 10, actualCp: 10,
    }));
    expect(result).toMatchObject({ status: 'reviewed', topMoveMatchRate: 1, suspicious: false });
  });

  it('không tính nước bị trả sai hoặc thiếu dữ liệu engine', async () => {
    const result = await reviewGame(moves, async (_, lan) => ({
      bestLan: null, actualLan: lan, bestCp: null, actualCp: null,
    }));
    expect(result).toMatchObject({ status: 'insufficient', positions: 0, suspicious: false });
  });

  it('không cộng lượt trùng nước nếu engine báo nước đi nhưng thiếu điểm', async () => {
    const result = await reviewGame(moves, async (_, lan) => ({
      bestLan: lan, actualLan: lan, bestCp: 0, actualCp: null,
    }));
    expect(result).toMatchObject({ status: 'insufficient', positions: 0, suspicious: false });
  });

  it('vẫn báo độ chính xác nhưng không gắn cờ khi chỉ có thế đã thắng hoặc thua sâu', async () => {
    const result = await reviewGame(moves, async (prefix, lan) => ({
      bestLan: lan, actualLan: lan,
      bestCp: prefix.length % 2 === 0 ? 900 : -900,
      actualCp: prefix.length % 2 === 0 ? 900 : -900,
    }));
    expect(result).toMatchObject({ status: 'reviewed', accuracy: 100, topMoveMatchRate: 1, suspicious: false });
  });

  it('không dùng CP loss thấp để ghi đè ngưỡng accuracy trong thế cân bằng', async () => {
    const samples = { w: 0, b: 0 };
    const result = await reviewGame(moves, async (prefix, lan) => {
      const side = prefix.length % 2 === 0 ? 'w' : 'b';
      const matches = ++samples[side] % 4 !== 0;
      return { bestLan: matches ? lan : 'a1a2', actualLan: lan, bestCp: 0, actualCp: matches ? 0 : -80 };
    });
    expect(result.avgCpLoss).toBeLessThanOrEqual(20);
    expect(result.topMoveMatchRate).toBeGreaterThan(0.72);
    expect(result.accuracy).toBeLessThan(96);
    expect(result.suspicious).toBe(false);
  });

  it('failed khi ván có SAN sai hoặc analyzer lỗi', async () => {
    expect((await reviewGame(['bad'], vi.fn())).status).toBe('failed');
    const result = await reviewGame(moves, async () => { throw new Error('stockfish'); });
    expect(result.status).toBe('failed');
  });

  it('có trạng thái not_configured mặc định', () => {
    expect(NO_ENGINE_REVIEW.status).toBe('not_configured');
  });
});
