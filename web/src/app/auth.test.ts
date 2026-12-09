// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { type Auth, submitAuth } from './auth';

const fake = (patch: Partial<Auth> = {}): Auth => ({
  signInWithPassword: vi.fn(async () => ({ data: { session: {} }, error: null })),
  signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
  ...patch,
});
const SECRET = 'x'.repeat(8);

describe('submitAuth', () => {
  it('đăng nhập bằng email và mật khẩu', async () => {
    const auth = fake();
    const result = await submitAuth(auth, { mode: 'signin', name: '', email: 'a@example.test', password: SECRET });
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'a@example.test', password: SECRET });
    expect(result).toEqual({ error: null, notice: null });
  });
  it('đăng ký gửi tên như đã nhận và nhắc xác nhận email khi chưa có phiên', async () => {
    const auth = fake();
    const result = await submitAuth(auth, { mode: 'signup', name: 'Danh', email: 'a@example.test', password: SECRET });
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'a@example.test',
      password: SECRET,
      options: { data: { display_name: 'Danh' }, emailRedirectTo: window.location.origin },
    });
    expect(result).toEqual({ error: null, notice: 'Mở email và bấm liên kết xác nhận, sau đó đăng nhập.' });
  });
  it('báo lỗi bằng tiếng Việt', async () => {
    const auth = fake({
      signInWithPassword: vi.fn(async () => ({
        data: { session: null },
        error: { message: 'x', code: 'invalid_credentials' },
      })),
    });
    const result = await submitAuth(auth, { mode: 'signin', name: '', email: 'a@example.test', password: SECRET });
    expect(result).toEqual({ error: 'Email hoặc mật khẩu không đúng.', notice: null });
  });
  it('mất kết nối thì báo lỗi kết nối', async () => {
    const auth = fake({ signInWithPassword: vi.fn(async () => { throw new Error('network'); }) });
    const result = await submitAuth(auth, { mode: 'signin', name: '', email: 'a@example.test', password: SECRET });
    expect(result).toEqual({ error: 'Không kết nối được. Hãy thử lại.', notice: null });
  });
});
