// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';

afterEach(cleanup);

beforeEach(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});

function fakeClient(fires = true) {
  return {
    auth: {
      onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
        if (fires) queueMicrotask(() => cb('INITIAL_SESSION', null));
        return { data: { subscription: { unsubscribe() {} } } };
      },
      getSession: async () => ({ data: { session: null } }),
    },
  } as unknown as SupabaseClient;
}

function open(path: string, client: SupabaseClient | null = fakeClient()) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App client={client} online={(() => { throw new Error('no socket'); }) as never} />
    </MemoryRouter>,
  );
}

describe('App routes (signed out)', () => {
  it('/menu redirects to login', async () => {
    open('/menu');
    expect(await screen.findByRole('tab', { name: 'Đăng nhập' })).toBeTruthy();
  });

  it('/history redirects to login', async () => {
    open('/history');
    expect(await screen.findByRole('tab', { name: 'Tạo tài khoản' })).toBeTruthy();
  });

  it('/local renders without login', async () => {
    open('/local');
    expect(await screen.findByRole('link', { name: /Về/ })).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Đăng nhập' })).toBeNull();
  });

  it('/weird renders without login', async () => {
    open('/weird');
    expect(await screen.findByRole('link', { name: /Về/ })).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Đăng nhập' })).toBeNull();
  });

  it('unknown path goes to landing', async () => {
    open('/khong-co');
    expect(await screen.findByRole('link', { name: 'Chơi thử, không cần tài khoản' })).toBeTruthy();
  });

  it('settings hides the account panel when signed out', async () => {
    open('/settings');
    expect(await screen.findByRole('heading', { name: 'Cài đặt' })).toBeTruthy();
    expect(screen.queryByText('Tài khoản')).toBeNull();
  });

  it('without Supabase config, login explains and offline routes work', async () => {
    open('/login', null);
    expect(await screen.findByText('Chưa cấu hình máy chủ, chỉ chơi được chung máy và với máy.')).toBeTruthy();
  });

  it('shows a loading line while the session is unknown, not login', () => {
    open('/menu', fakeClient(false));
    expect(screen.getByText('Đang tải…')).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Đăng nhập' })).toBeNull();
  });

  it('offline routes work without Supabase', async () => {
    open('/local', null);
    expect(await screen.findByRole('link', { name: /Về/ })).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Đăng nhập' })).toBeNull();
    cleanup();
    open('/weird', null);
    expect(await screen.findByRole('link', { name: /Về/ })).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Đăng nhập' })).toBeNull();
  });

  it('clears a stale login error after leaving /login', async () => {
    const client = fakeClient();
    (client.auth as unknown as Record<string, unknown>).signInWithPassword = async () => ({
      data: { session: null },
      error: { message: 'x', code: 'invalid_credentials' },
    });
    open('/login', client);
    fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'a@b.c' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'password1' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Đăng nhập' }).find((b) => b.getAttribute('type') === 'submit')!);
    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('link', { name: 'Trang chủ' })[0]);
    await screen.findByRole('link', { name: 'Chơi thử, không cần tài khoản' });
    fireEvent.click(screen.getAllByRole('link', { name: 'Đăng nhập' })[0]);
    await screen.findByRole('tab', { name: 'Đăng nhập' });
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });
});
