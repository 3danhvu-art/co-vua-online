import type { GameSnapshot, Result } from 'shared';
import { describe, expect, it } from 'vitest';
import { EloGuard } from './eloGuard';

const game = (result: Result): GameSnapshot => ({
  id: 'g1',
  white: { userId: 'u1', name: 'An', rating: 1200 },
  black: { userId: 'u2', name: 'Bình', rating: 1200 },
  moves: ['e4', 'e5'],
  clock: { w: 600_000, b: 600_000 },
  drawOffer: null,
  result,
});

describe('EloGuard', () => {
  it('không tính Elo sau 3 ván lặp cặp trong 30 phút', () => {
    const guard = new EloGuard();
    expect(guard.markPair('u1', 'u2', 0).rated).toBe(true);
    expect(guard.markPair('u2', 'u1', 1_000).rated).toBe(true);
    expect(guard.markPair('u1', 'u2', 2_000)).toEqual({ rated: false, reason: 'repeated_pair' });
  });

  it('evaluate dùng đúng số trận đã ghép, không cộng đôi', () => {
    const guard = new EloGuard();
    guard.markPair('u1', 'u2', 0);
    guard.markPair('u1', 'u2', 1_000);
    guard.markPair('u1', 'u2', 2_000);
    expect(guard.evaluate(game({ winner: 'w', reason: 'resign' }), 2_000)).toEqual({ rated: false, reason: 'repeated_pair' });
  });

  it('không tính Elo khi cùng người bỏ cuộc 3 lần trong 10 phút', () => {
    const guard = new EloGuard();
    expect(guard.evaluate(game({ winner: 'w', reason: 'resign' }), 0).rated).toBe(true);
    expect(guard.evaluate(game({ winner: 'w', reason: 'abandon' }), 1_000).rated).toBe(true);
    expect(guard.evaluate(game({ winner: 'w', reason: 'timeout' }), 2_000)).toEqual({ rated: false, reason: 'forfeit_streak' });
  });

  it('ván huỷ không được đánh dấu Elo', () => {
    const guard = new EloGuard();
    expect(guard.evaluate(game({ winner: null, reason: 'aborted' }), 0)).toEqual({ rated: false, reason: null });
  });
});
