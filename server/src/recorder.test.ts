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
    expect(record).toHaveBeenCalledWith({
      p_id: 'g1', p_white: 'u1', p_black: 'u2', p_moves: ['e4', 'e5'], p_winner: 'w', p_reason: 'resign',
      p_rated: true, p_integrity_reason: null,
    });
    expect(changes).toEqual({ w: { before: 1200, after: 1216 }, b: { before: 1200, after: 1184 } });
  });
  it('gửi policy không tính Elo cho ván đáng ngờ', async () => {
    const record = vi.fn<RecordGame>(async () => ({ white_before: 1200, white_after: 1200, black_before: 1200, black_after: 1200 }));
    await createGameRecorder(record, noWait)({ ...game({ winner: 'w', reason: 'resign' }), rated: false, integrityReason: 'repeated_pair' });
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ p_rated: false, p_integrity_reason: 'repeated_pair' }));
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
  it('bỏ cuộc sau 6 lần', async () => {
    const record = vi.fn<RecordGame>().mockRejectedValue(new Error('mạng'));
    await expect(createGameRecorder(record, noWait)(game({ winner: 'b', reason: 'timeout' }))).rejects.toThrow('mạng');
    expect(record).toHaveBeenCalledTimes(6);
  });
});
