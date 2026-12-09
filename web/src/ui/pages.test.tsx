// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { Login } from './pages';

afterEach(cleanup);

function renderLogin(extra: { notice?: string | null; error?: string | null }) {
  render(
    <MemoryRouter>
      <Login theme="dark" onToggleTheme={() => {}} pieceSrc={() => 'p.png'} onSubmit={() => {}} {...extra} />
    </MemoryRouter>,
  );
}

describe('Login', () => {
  it('hiện thông báo xác nhận email dưới dạng status, không phải alert', () => {
    const text = 'Mở email và bấm liên kết xác nhận, sau đó đăng nhập.';
    renderLogin({ notice: text, error: null });
    expect(screen.getByRole('status').textContent).toBe(text);
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('hiện lỗi dưới dạng alert', () => {
    renderLogin({ error: 'Email hoặc mật khẩu không đúng.' });
    expect(screen.getByRole('alert').textContent).toBe('Email hoặc mật khẩu không đúng.');
  });
});
