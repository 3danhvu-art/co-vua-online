import { describe, expect, it, vi } from 'vitest';
import { audit, hasOnlyKeys, isObjectPayload, RateLimiter, validGameId, validSquare } from './security';

describe('socket security helpers', () => {
  it('chỉ chấp nhận object payload và các key cho phép', () => {
    expect(isObjectPayload({ from: 'e2' })).toBe(true);
    expect(isObjectPayload(null)).toBe(false);
    expect(isObjectPayload([])).toBe(false);
    expect(hasOnlyKeys({ gameId: 'g1', from: 'e2' }, ['gameId', 'from', 'to'])).toBe(true);
    expect(hasOnlyKeys({ gameId: 'g1', extra: true }, ['gameId'])).toBe(false);
  });

  it('kiểm tra gameId và square', () => {
    expect(validGameId('game-1')).toBe(true);
    expect(validGameId('')).toBe(false);
    expect(validGameId('x'.repeat(129))).toBe(false);
    expect(validSquare('e4')).toBe(true);
    expect(validSquare('z9')).toBe(false);
  });

  it('giới hạn theo cửa sổ và mở lại sau cửa sổ', () => {
    const limiter = new RateLimiter();
    expect(limiter.allow('u1:game', 0, 2, 1_000)).toBe(true);
    expect(limiter.allow('u1:game', 100, 2, 1_000)).toBe(true);
    expect(limiter.allow('u1:game', 200, 2, 1_000)).toBe(false);
    expect(limiter.allow('u1:game', 1_000, 2, 1_000)).toBe(true);
  });

  it('ghi audit dạng JSON không chứa payload', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    audit({ event: 'payload_rejected', socketId: 'socket-1', userId: 'u1', message: 'invalid move payload' });
    const entry = JSON.parse(String(warn.mock.calls[0][0])) as Record<string, unknown>;
    expect(entry).toMatchObject({ security: true, event: 'payload_rejected', userId: 'u1' });
    expect(JSON.stringify(entry)).not.toContain('password');
    warn.mockRestore();
  });
});
