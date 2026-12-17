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
    expect(result).toEqual({ error: null, notice: 'verifyEmailNotice' });
  });
  it('đăng ký lại email đã có tài khoản thì báo email đã đăng ký, không bảo đi kiểm tra email', async () => {
    const auth = fake({
      signUp: vi.fn(async () => ({ data: { session: null, user: { identities: [] } }, error: null })),
    });
    const result = await submitAuth(auth, { mode: 'signup', name: 'Danh', email: 'a@example.test', password: SECRET });
    expect(result).toEqual({ error: 'thisEmailIsAlreadyRegistered', notice: null });
  });
  it('đăng ký mới (có identity) vẫn nhắc xác nhận email', async () => {
    const auth = fake({
      signUp: vi.fn(async () => ({ data: { session: null, user: { identities: [{ provider: 'email' }] } }, error: null })),
    });
    const result = await submitAuth(auth, { mode: 'signup', name: 'Danh', email: 'a@example.test', password: SECRET });
    expect(result).toEqual({ error: null, notice: 'verifyEmailNotice' });
  });
  it('trả về khóa bản dịch khi thông tin đăng nhập sai', async () => {
    const auth = fake({
      signInWithPassword: vi.fn(async () => ({
        data: { session: null },
        error: { message: 'x', code: 'invalid_credentials' },
      })),
    });
    const result = await submitAuth(auth, { mode: 'signin', name: '', email: 'a@example.test', password: SECRET });
    expect(result).toEqual({ error: 'incorrectEmailOrPassword', notice: null });
  });
  it('mất kết nối thì báo lỗi kết nối', async () => {
    const auth = fake({ signInWithPassword: vi.fn(async () => { throw new Error('network'); }) });
    const result = await submitAuth(auth, { mode: 'signin', name: '', email: 'a@example.test', password: SECRET });
    expect(result).toEqual({ error: 'connectionFailed', notice: null });
  });
  it('ánh xạ mã lỗi email không hợp lệ và giới hạn gửi email / tần suất', async () => {
    for (const [code, expected] of [
      ['email_address_invalid', 'invalidEmailAddress'],
      ['over_email_send_rate_limit', 'tooManyEmailsSentTry'],
      ['over_request_rate_limit', 'tooManyRequestsTryLater'],
    ] as const) {
      const auth = fake({
        signUp: vi.fn(async () => ({ data: { session: null }, error: { message: code, code } })),
      });
      const result = await submitAuth(auth, { mode: 'signup', name: 'Danh', email: 'a@example.test', password: SECRET });
      expect(result).toEqual({ error: expected, notice: null });
    }
  });
});
