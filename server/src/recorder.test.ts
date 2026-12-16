import type { GameSnapshot, Result } from 'shared';
import { describe, expect, it, vi } from 'vitest';
import { createGameRecorder, type RecordGame } from './recorder';

const game = (result: Result): GameSnapshot => ({
  id: 'g1',
  white: { userId: 'u1', name: 'An', rating: 1200 },
  black: { userId: 'u2', name: 'Bình', rating: 1200 },
  moves: ['e4', 'e5'],
  clock: { w: 1, b: 1 },
  drawOffer: null,
  result,
});
const row = { white_before: 1200, white_after: 1216, black_before: 1200, black_after: 1184 };
const noWait = async () => {};

describe('createGameRecorder', () => {
  it('lưu ván và trả điểm mới', async () => {
    const record = vi.fn<RecordGame>(async () => row);
    const changes = await createGameRecorder(record, noWait)(game({ winner: 'w', reason: 'resign' }));
    expect(record).toHaveBeenCalledWith(expect.objectContaining({
      p_id: 'g1', p_white: 'u1', p_black: 'u2', p_moves: ['e4', 'e5'], p_winner: 'w', p_reason: 'resign',
      p_rated: true, p_integrity_reason: null,
      p_engine_status: 'not_configured', p_engine_positions: 0, p_engine_match_rate: 0,
      p_engine_avg_cp_loss: -1, p_engine_suspicious: false, p_time_control: null,
    }));
    expect(changes).toEqual({ w: { before: 1200, after: 1216 }, b: { before: 1200, after: 1184 } });
  });

  it('lưu kết quả engine review cùng gameId', async () => {
    const record = vi.fn<RecordGame>(async () => row);
    await createGameRecorder(record, noWait)({
      ...game({ winner: 'w', reason: 'checkmate' }),
      engineReview: {
        status: 'reviewed', positions: 30, topMoveMatchRate: 0.8,
        avgCpLoss: 12, suspicious: true,
      },
    });
    expect(record).toHaveBeenCalledWith(expect.objectContaining({
      p_id: 'g1', p_engine_status: 'reviewed', p_engine_positions: 30,
      p_engine_match_rate: 0.8, p_engine_avg_cp_loss: 12, p_engine_suspicious: true,
    }));
  });

  it('giữ CP loss bằng 0 khi engine đã chấm', async () => {
    const record = vi.fn<RecordGame>(async () => row);
    await createGameRecorder(record, noWait)({
      ...game({ winner: 'w', reason: 'checkmate' }),
      engineReview: { status: 'reviewed', positions: 12, topMoveMatchRate: 1, avgCpLoss: 0, suspicious: true },
    });
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ p_engine_avg_cp_loss: 0 }));
  });

  it('lưu thời gian trận dạng phút+giây', async () => {
    const record = vi.fn<RecordGame>(async () => row);
    await createGameRecorder(record, noWait)({
      ...game({ winner: 'b', reason: 'timeout' }),
      timeControl: { baseMinutes: 10, incrementSeconds: 5 },
    });
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ p_time_control: '10+5' }));
  });

  it('không lưu ván bị huỷ', async () => {
    const record = vi.fn<RecordGame>(async () => row);
    expect(await createGameRecorder(record, noWait)(game({ winner: null, reason: 'aborted' }))).toBeNull();
    expect(record).not.toHaveBeenCalled();
  });

  it('thử lại khi lỗi, cùng một id', async () => {
    const record = vi.fn<RecordGame>().mockRejectedValueOnce(new Error('mạng')).mockResolvedValue(row);
    await createGameRecorder(record, noWait)(game({ winner: null, reason: 'agreement' }));
    expect(record.mock.calls.map(([args]) => args.p_id)).toEqual(['g1', 'g1']);
  });
});
