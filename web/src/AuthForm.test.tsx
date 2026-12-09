// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AuthForm, { type Auth } from './AuthForm';

afterEach(cleanup);

const fake = (patch: Partial<Auth> = {}): Auth => ({
  signInWithPassword: vi.fn(async () => ({ data: { session: {} }, error: null })),
  signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
  ...patch,
});
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const SECRET = 'x'.repeat(8);

function fill(name?: string) {
  if (name !== undefined) {
    submit('Chưa có tài khoản? Đăng ký');
    type('Tên hiển thị', name);
  }
  type('Email', 'a@example.test');
  type('Mật khẩu', SECRET);
}

describe('AuthForm', () => {
  it('đăng nhập bằng email và mật khẩu', async () => {
    const auth = fake();
    render(<AuthForm auth={auth} />);
    fill();
    submit('Đăng nhập');
    await waitFor(() =>
      expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'a@example.test', password: SECRET }),
    );
  });
  it('đăng ký gửi tên đã cắt khoảng trắng và nhắc xác nhận email', async () => {
    const auth = fake();
    render(<AuthForm auth={auth} />);
    fill('  Danh  ');
    submit('Đăng ký');
    await screen.findByText(/Mở email/);
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ options: expect.objectContaining({ data: { display_name: 'Danh' } }) }),
    );
  });
  it('tên quá ngắn thì không gửi', () => {
    const auth = fake();
    render(<AuthForm auth={auth} />);
    fill('  a  ');
    submit('Đăng ký');
    expect(screen.getByRole('alert').textContent).toBe('Tên hiển thị cần 3 đến 20 ký tự.');
    expect(auth.signUp).not.toHaveBeenCalled();
  });
  it('báo lỗi bằng tiếng Việt', async () => {
    const auth = fake({
      signInWithPassword: vi.fn(async () => ({
        data: { session: null },
        error: { message: 'x', code: 'invalid_credentials' },
      })),
    });
    render(<AuthForm auth={auth} />);
    fill();
    submit('Đăng nhập');
    expect((await screen.findByRole('alert')).textContent).toBe('Email hoặc mật khẩu không đúng.');
  });
  it('tên đã có người dùng thì báo ngay, không gửi đăng ký', async () => {
    const auth = fake();
    const nameTaken = vi.fn(async () => true);
    render(<AuthForm auth={auth} nameTaken={nameTaken} />);
    fill('anhvu');
    submit('Đăng ký');
    expect((await screen.findByRole('alert')).textContent).toBe('Tên hiển thị này đã có người dùng, hãy chọn tên khác.');
    expect(nameTaken).toHaveBeenCalledWith('anhvu');
    expect(auth.signUp).not.toHaveBeenCalled();
  });
  it('không kiểm tra được tên thì vẫn đăng ký, lỗi chung của Supabase được dịch', async () => {
    const auth = fake({
      signUp: vi.fn(async () => ({ data: { session: null }, error: { message: 'Database error saving new user' } })),
    });
    render(<AuthForm auth={auth} nameTaken={async () => Promise.reject(new Error('offline'))} />);
    fill('anhvu');
    submit('Đăng ký');
    expect((await screen.findByRole('alert')).textContent).toBe('Không đăng ký được. Tên hiển thị có thể đã được dùng.');
  });
});
