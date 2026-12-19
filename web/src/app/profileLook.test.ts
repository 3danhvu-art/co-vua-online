import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { asAvatar, asFrame, nextRenameAt, profileError, saveDisplayName, saveLook, validName } from './profileLook';

const rpcClient = (result: unknown) => {
  const rpc = vi.fn(async () => result);
  return { client: { rpc } as unknown as SupabaseClient, rpc };
};

describe('hồ sơ: avatar, khung, tên', () => {
  it('giá trị lạ từ database quay về mặc định', () => {
    expect(asAvatar('knight')).toBe('knight');
    expect(asAvatar(undefined)).toBe('auto');
    expect(asAvatar('dragon')).toBe('auto');
    expect(asFrame('gold')).toBe('gold');
    expect(asFrame(null)).toBe('none');
  });

  it('kiểm tra tên 3–20 ký tự sau khi bỏ khoảng trắng hai đầu', () => {
    expect(validName('  An  ')).toBe(false);
    expect(validName('Anh')).toBe(true);
    expect(validName('x'.repeat(20))).toBe(true);
    expect(validName('x'.repeat(21))).toBe(false);
    expect(validName('ab\tc')).toBe(false);
  });

  it('đổi tên lại được sau 7 ngày', () => {
    const now = Date.parse('2026-12-16T00:00:00Z');
    expect(nextRenameAt(null, now)).toBeNull();
    expect(nextRenameAt('2026-12-01T00:00:00Z', now)).toBeNull();
    expect(nextRenameAt('2026-12-15T00:00:00Z', now)?.toISOString()).toBe('2026-12-22T00:00:00.000Z');
  });

  it('đổi mã lỗi Postgres sang câu cho người chơi', () => {
    expect(profileError({ code: '22023' })).toBe('profile.error.invalid');
    expect(profileError({ code: '23505' })).toBe('profile.error.taken');
    expect(profileError({ code: 'P0010' })).toBe('profile.error.tooSoon');
    expect(profileError({ code: 'PGRST202' })).toBe('profile.error.unavailable');
    expect(profileError({ code: 'XX000' })).toBe('profile.error.failed');
  });

  it('lưu avatar và khung qua set_profile_look', async () => {
    const { client, rpc } = rpcClient({ data: null, error: null });
    expect(await saveLook(client, 'queen', 'neon')).toEqual({ ok: true, value: null });
    expect(rpc).toHaveBeenCalledWith('set_profile_look', { p_avatar: 'queen', p_frame: 'neon' });
  });

  it('đổi tên qua set_display_name, trả lại lúc được đổi lại khi quá sớm', async () => {
    const ok = rpcClient({ data: 'Tên Mới', error: null });
    expect(await saveDisplayName(ok.client, '  Tên Mới ')).toEqual({ ok: true, value: 'Tên Mới' });
    expect(ok.rpc).toHaveBeenCalledWith('set_display_name', { p_name: 'Tên Mới' });

    const soon = rpcClient({ data: null, error: { code: 'P0010', message: 'x', hint: '2026-12-22T00:00:00Z' } });
    expect(await saveDisplayName(soon.client, 'Abc')).toEqual({ ok: false, error: 'profile.error.tooSoon', retryAt: '2026-12-22T00:00:00Z' });

    const down = { rpc: vi.fn(async () => { throw new Error('offline'); }) } as unknown as SupabaseClient;
    expect(await saveDisplayName(down, 'Abc')).toEqual({ ok: false, error: 'profile.error.failed' });
  });
});
