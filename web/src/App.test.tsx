// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { MemoryRouter } from 'react-router';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { LocaleProvider } from './i18n/LocaleProvider';
import { localeStorageKey } from './i18n/locale';
import type { useOnline } from './online/useOnline';

vi.mock('react-chessboard', () => ({ Chessboard: () => null }));

// jsdom chưa có showModal/close cho <dialog>.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };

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

  it('/local is the 2 Player hub: Classic plays as a guest, Weird asks for an account', async () => {
    open('/local');
    expect(await screen.findByRole('heading', { name: 'Chơi 2 người' })).toBeTruthy();
    const cards = [...document.querySelectorAll('.wch-hub-card')].map((card) => card.getAttribute('href'));
    expect(cards).toEqual(['/local/classic', '/login']);
    expect(screen.getByText('Cần tài khoản')).toBeTruthy();
    cleanup();
    open('/local/classic');
    expect((await screen.findByRole('link', { name: /Về/ })).getAttribute('href')).toBe('/local');
  });

  it('guest /bot shows the mode tabs; Weird and Coach lead to sign-in', async () => {
    open('/bot');
    const tabs = within(await screen.findByRole('navigation', { name: 'Chế độ' }));
    expect(tabs.getByRole('link', { name: 'Cổ điển' }).getAttribute('aria-current')).toBe('page');
    expect(tabs.getByRole('link', { name: 'Weird' }).getAttribute('href')).toBe('/login');
    expect(tabs.getByRole('link', { name: 'Có HLV' }).getAttribute('href')).toBe('/login');
    expect(screen.getByRole('heading', { name: 'Chơi với bot' })).toBeTruthy();
  });

  it('/guide renders without login', async () => {
    open('/guide');
    expect(await screen.findByRole('heading', { name: 'Hướng dẫn chơi WeirdChess' })).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Đăng nhập' })).toBeNull();
  });

  it.each(['/weird', '/coach', '/local/weird', '/bot?mode=weird', '/bot?mode=coach', '/learn', '/puzzles', '/courses', '/analysis', '/editor', '/shop'])('%s requires an account', async (path) => {
    open(path);
    expect(await screen.findByRole('tab', { name: 'Đăng nhập' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Chơi với tư cách khách' }).getAttribute('href')).toBe('/guest');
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
    open('/guest', null);
    expect(await screen.findByRole('heading', { name: 'Chơi với tư cách khách' })).toBeTruthy();
    const links = [...screen.getByRole('region', { name: 'Chơi với tư cách khách' }).querySelectorAll('.wcp-mode')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/bot', '/local']);
    cleanup();
    open('/bot', null);
    expect(await screen.findByRole('button', { name: /· 1400$/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /· (1500|3600)$/ })).toBeNull();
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

  it('ignores concurrent duplicate auth submits while a request is in flight', async () => {
    const client = fakeClient();
    let resolveSignUp!: (value: unknown) => void;
    const signUp = vi.fn(() => new Promise((resolve) => { resolveSignUp = resolve; }));
    (client.auth as unknown as Record<string, unknown>).signUp = signUp;

    open('/login', client);
    fireEvent.click(await screen.findByRole('tab', { name: 'Tạo tài khoản' }));
    fireEvent.change(screen.getByLabelText(/Tên hiển thị/), { target: { value: 'Danh' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'danh@example.com' } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: 'password1' } });

    const form = screen.getByRole('button', { name: 'Tạo tài khoản' }).closest('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(signUp).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveSignUp({ data: { session: null }, error: null });
    });
    expect(await screen.findByRole('status')).toBeTruthy();
  });
});

type FakeState = ReturnType<typeof useOnline>['state'];

const PROFILE = { data: { display_name: 'An', rating: 1234 }, error: null };

function signedInClient(profile: () => unknown = () => PROFILE, signOutResult: { error: unknown } | null = null) {
  const session = { user: { id: 'u1' }, access_token: 'tok' };
  const query = {
    select: () => query,
    eq: () => query,
    order: () => query,
    limit: () => Promise.resolve({ data: [], error: null }),
    maybeSingle: () => Promise.resolve(profile()),
  };
  let emit: (event: string, session: unknown) => void = () => {};
  return {
    auth: {
      onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
        emit = cb;
        queueMicrotask(() => cb('INITIAL_SESSION', session));
        return { data: { subscription: { unsubscribe() {} } } };
      },
      getSession: async () => ({ data: { session } }),
      signOut: vi.fn(async () => {
        if (signOutResult) return signOutResult;
        emit('SIGNED_OUT', null);
        return { error: null };
      }),
    },
    from: () => query,
    rpc: vi.fn(async (_fn: string, args: Record<string, unknown>) => ({ data: args.p_name ?? null, error: null })),
  } as unknown as SupabaseClient;
}

/** useOnline giả: test đổi state qua `set`. */
function fakeOnline(initial: Partial<FakeState> = {}) {
  let push: (patch: Partial<FakeState>) => void = () => {};
  const calls = {
    search: vi.fn(), cancel: vi.fn(), reconnect: vi.fn(), leaveGame: vi.fn(),
    createRoom: vi.fn(), joinRoom: vi.fn(), cancelRoom: vi.fn(),
  };
  const hook = (() => {
    const [state, setState] = useState<FakeState>({
      connection: 'online', ready: true, searching: false, searchMode: 'ranked', room: null, roomError: null,
      game: null, notice: null, rating: null, ...initial,
    });
    push = (patch) => setState((old) => ({ ...old, ...patch }));
    return {
      state,
      ...calls,
      move: vi.fn(), resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn(),
    };
  }) as unknown as typeof useOnline;
  return { hook, calls, set: (patch: Partial<FakeState>) => act(() => push(patch)) };
}

const fakeGame: NonNullable<FakeState['game']> = {
  snapshot: {
    id: 'g1',
    white: { userId: 'u1', name: 'An', rating: 1234 },
    black: { userId: 'u2', name: 'Bình', rating: 1200 },
    moves: [],
    clock: { w: 300000, b: 300000 },
    drawOffer: null,
    result: null,
  },
  you: 'w',
  at: Date.now(),
  optimistic: null,
};

function openSignedIn(entry: string | { pathname: string; state: unknown }, online = fakeOnline(), client = signedInClient()) {
  render(
    <MemoryRouter initialEntries={[entry]}>
      <App client={client} online={online.hook} />
    </MemoryRouter>,
  );
  return online;
}

const menuShown = () => screen.findByRole('heading', { name: 'Trận xếp hạng' });

describe('App routes (signed in)', () => {
  it('/shop opens the skin shop inside the account shell', async () => {
    openSignedIn('/shop');
    expect(await screen.findByRole('heading', { name: 'Shop skin' })).toBeTruthy();
    expect(screen.getByRole('link', { name: '← Về' }).getAttribute('href')).toBe('/menu');
  });

  it('the menu links to the shop', async () => {
    openSignedIn('/menu');
    await menuShown();
    expect(screen.getByRole('link', { name: 'Shop skin' }).getAttribute('href')).toBe('/shop');
  });

  it('/ goes to the menu', async () => {
    openSignedIn('/');
    expect(await menuShown()).toBeTruthy();
  });

  it('/login goes to the menu', async () => {
    openSignedIn('/login');
    expect(await menuShown()).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'An' })).toBeTruthy();
  });

  it('/login with state.from goes back there', async () => {
    openSignedIn({ pathname: '/login', state: { from: '/history' } });
    expect(await screen.findByRole('heading', { name: 'Lịch sử đấu' })).toBeTruthy();
  });

  it('the Bot route waits for auth and keeps the full Elo selection for an account', async () => {
    openSignedIn('/bot');
    expect(screen.getByRole('status').textContent).toBe('Đang tải…');
    expect(await screen.findByRole('button', { name: /· 3600$/ })).toBeTruthy();
  });

  it('an account can open Weird', async () => {
    openSignedIn('/weird');
    expect(await screen.findByRole('button', { name: 'Tiếp: chọn bộ bài' })).toBeTruthy();
    expect(screen.getByRole('link', { name: '← Về' }).getAttribute('href')).toBe('/local');
  });

  it('/bot?mode=weird opens the Weird bot setup under the same mode tabs', async () => {
    openSignedIn('/bot?mode=weird');
    const tabs = within(await screen.findByRole('navigation', { name: 'Chế độ' }));
    expect(tabs.getByRole('link', { name: 'Weird' }).getAttribute('aria-current')).toBe('page');
    expect(tabs.getByRole('link', { name: 'Có HLV' }).getAttribute('href')).toBe('/bot?mode=coach');
    expect(tabs.getByRole('link', { name: 'Cổ điển' }).getAttribute('href')).toBe('/bot');
    expect(screen.getByRole('button', { name: 'Tiếp: chọn bộ bài' })).toBeTruthy();
  });

  it.each([['/weird-bot', 'Weird'], ['/coach', 'Có HLV']])('old path %s opens /bot on that mode', async (path, tab) => {
    openSignedIn(path);
    const tabs = within(await screen.findByRole('navigation', { name: 'Chế độ' }));
    expect(tabs.getByRole('link', { name: tab }).getAttribute('aria-current')).toBe('page');
  });

  it('/coach keeps a custom position', async () => {
    openSignedIn('/coach?fen=8%2F8%2F8%2F8%2F8%2F8%2F4K3%2F4k3%20w%20-%20-%200%201');
    const tabs = within(await screen.findByRole('navigation', { name: 'Chế độ' }));
    expect(tabs.getByRole('link', { name: 'Cổ điển' }).getAttribute('href')).toContain('fen=');
  });

  it('/learn joins Puzzles and Courses, and both go back to /learn', async () => {
    openSignedIn('/learn');
    expect(await screen.findByRole('heading', { name: 'Học' })).toBeTruthy();
    const cards = [...document.querySelectorAll('.wch-hub-card')].map((card) => card.getAttribute('href'));
    expect(cards).toEqual(['/puzzles', '/courses']);
    cleanup();
    openSignedIn('/puzzles');
    expect((await screen.findByRole('link', { name: '← Về' })).getAttribute('href')).toBe('/learn');
  });

  it('menu has no back link and Weird ranked is coming soon', async () => {
    openSignedIn('/menu');
    await menuShown();
    expect(screen.queryByRole('link', { name: /← Về/ })).toBeNull();
    const weird = screen.getByRole('radio', { name: /Weird/ }) as HTMLInputElement;
    expect(weird.disabled).toBe(true);
    expect(screen.getByText(/Weird · Sắp có/)).toBeTruthy();
    expect(screen.getByText('1234')).toBeTruthy();
  });

  it('counts seconds while searching', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const online = openSignedIn('/menu');
      await menuShown();
      online.set({ searching: true });
      expect(screen.getByText('Đang tìm đối thủ… 0 giây')).toBeTruthy();
      act(() => void vi.advanceTimersByTime(2000));
      expect(screen.getByText('Đang tìm đối thủ… 2 giây')).toBeTruthy();
      online.set({ searching: false });
      expect(screen.queryByText(/Đang tìm đối thủ/)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('a match found while on /settings moves to /play', async () => {
    const online = openSignedIn('/settings');
    await screen.findByRole('heading', { name: 'Cài đặt' });
    online.set({ game: fakeGame });
    expect(await screen.findByRole('button', { name: 'Đầu hàng' })).toBeTruthy();
  });

  it('a match found while on /history moves to /play', async () => {
    const online = openSignedIn('/history');
    await screen.findByRole('heading', { name: 'Lịch sử đấu' });
    online.set({ game: fakeGame });
    expect(await screen.findByRole('button', { name: 'Đầu hàng' })).toBeTruthy();
  });

  it('/play with no game goes to the menu', async () => {
    openSignedIn('/play');
    expect(await menuShown()).toBeTruthy();
  });

  it('/play while still connecting shows a waiting message, not the menu', async () => {
    openSignedIn('/play', fakeOnline({ connection: 'connecting', ready: false }));
    expect(await screen.findByText('Đang kết nối…')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Trận xếp hạng' })).toBeNull();
  });

  it('leaving a finished game goes back to the menu', async () => {
    const online = openSignedIn('/menu', fakeOnline({ game: { ...fakeGame, snapshot: { ...fakeGame.snapshot, result: { winner: 'w', reason: 'resign' } } } }));
    fireEvent.click(await screen.findByRole('button', { name: 'Về menu' }));
    expect(online.calls.leaveGame).toHaveBeenCalled();
    online.set({ game: null });
    expect(await menuShown()).toBeTruthy();
  });

  it('shows the replaced message on signed-in pages', async () => {
    openSignedIn('/menu', fakeOnline({ connection: 'replaced' }));
    expect(await screen.findByText(/Bạn đã mở game ở tab hoặc thiết bị khác/)).toBeTruthy();
  });

  it('sảnh nối tìm trận Casual, mở phòng và link mời vào useOnline', async () => {
    const online = openSignedIn('/menu?room=K7P2QX');
    await menuShown();
    // useRoomInvite joins in a passive effect, after the menu heading can be visible.
    await waitFor(() => expect(online.calls.joinRoom).toHaveBeenCalledWith('K7P2QX'));
    expect(online.calls.joinRoom).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Tìm trận Casual' }));
    expect(online.calls.search).toHaveBeenCalledWith('casual');
    online.set({ room: { code: 'AB3K9Q', mode: 'casual', timeControl: { baseMinutes: 10, incrementSeconds: 0 }, color: 'random', style: 'classic' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Huỷ phòng' }));
    expect(online.calls.cancelRoom).toHaveBeenCalled();
  });

  it('failed connection offers a retry', async () => {
    const online = openSignedIn('/menu', fakeOnline({ connection: 'failed' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    expect(online.calls.reconnect).toHaveBeenCalled();
  });

  it('an unfinished game keeps the player on /play', async () => {
    openSignedIn('/menu', fakeOnline({ game: fakeGame }));
    expect(await screen.findByRole('button', { name: 'Đầu hàng' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /← Về/ })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Trận xếp hạng' })).toBeNull();
  });

  it('shows connection loss at the board and offers a manual retry after failure', async () => {
    const online = openSignedIn('/play', fakeOnline({ game: fakeGame }));
    expect(await screen.findByText('Đến lượt bạn')).toBeTruthy();
    online.set({ connection: 'connecting' });
    expect(screen.getByText('Mất kết nối · Đang kết nối lại…')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Đầu hàng' }) as HTMLButtonElement).disabled).toBe(true);
    online.set({ connection: 'failed' });
    fireEvent.click(screen.getByRole('button', { name: 'Kết nối lại' }));
    expect(online.calls.reconnect).toHaveBeenCalled();
  });

  it('opens a finished online game for review and returns to the result', async () => {
    const finished: NonNullable<FakeState['game']> = {
      ...fakeGame,
      snapshot: { ...fakeGame.snapshot, moves: ['e4', 'e5'], result: { winner: 'w', reason: 'resign' } },
    };
    openSignedIn('/play', fakeOnline({ game: finished }));
    fireEvent.click(await screen.findByRole('button', { name: 'Xem lại ván' }));
    fireEvent.click(screen.getByRole('button', { name: '← Về ván cờ' }));
    expect(screen.getByText('Bạn thắng: đầu hàng')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Xem lại ván' })).toBeTruthy();
  });

  it('settings stays reachable during a game and its back link returns to /play', async () => {
    openSignedIn('/settings', fakeOnline({ game: fakeGame }));
    await screen.findByRole('heading', { name: 'Cài đặt' });
    expect(screen.queryByRole('link', { name: 'Đăng nhập' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Đăng xuất' })).toBeNull();
    const back = screen.getByRole('link', { name: /Quay lại/ });
    expect(back.getAttribute('href')).toBe('/play');
    fireEvent.click(back);
    expect(await screen.findByRole('button', { name: 'Đầu hàng' })).toBeTruthy();
  });

  it('a finished game lets the player reach the menu and /play shows a back link', async () => {
    const finished = { ...fakeGame, snapshot: { ...fakeGame.snapshot, result: { winner: 'w' as const, reason: 'resign' as const } } };
    openSignedIn('/play', fakeOnline({ game: finished }));
    fireEvent.click(await screen.findByRole('link', { name: /← Về/ }));
    expect(await menuShown()).toBeTruthy();
  });

  it('after a rated game the balance reloads and the game shows its Wpoint', async () => {
    const base = signedInClient();
    let balance = 120;
    const table = (name: string) => {
      const row = name === 'wallets' ? () => ({ data: { balance }, error: null })
        : name === 'wpoint_ledger' ? () => ({ data: { delta: 65 }, error: null })
        : () => PROFILE;
      const query = {
        select: () => query, eq: () => query, gte: () => query, order: () => query,
        limit: () => Promise.resolve({ data: [], error: null }),
        maybeSingle: () => Promise.resolve(row()),
      };
      return query;
    };
    const client = { ...base, from: table } as unknown as SupabaseClient;
    const finished = { ...fakeGame, snapshot: { ...fakeGame.snapshot, result: { winner: 'w' as const, reason: 'resign' as const } } };
    const online = openSignedIn('/play', fakeOnline({ game: finished }), client);
    expect((await screen.findByRole('link', { name: 'Số dư Wpoint: 120' })).getAttribute('href')).toBe('/shop');
    expect(screen.queryByText('+65 Wpoint từ ván này')).toBeNull();

    balance = 185;
    online.set({ rating: { gameId: 'g1', before: 1234, after: 1242 } });
    expect(await screen.findByText('+65 Wpoint từ ván này')).toBeTruthy();
    expect(await screen.findByRole('link', { name: 'Số dư Wpoint: 185' })).toBeTruthy();
  });

  it('a missing profile shows an error with retry', async () => {
    let result: unknown = { data: null, error: null };
    openSignedIn('/menu', fakeOnline(), signedInClient(() => result));
    expect(await screen.findByText(/Không tải được hồ sơ\./)).toBeTruthy();
    result = PROFILE;
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await menuShown()).toBeTruthy();
    expect(screen.queryByText(/Không tải được hồ sơ/)).toBeNull();
  });

  it('settings signs out and goes home', async () => {
    const client = signedInClient();
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <App client={client} online={fakeOnline().hook} />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: /Đăng xuất/ }));
    expect(client.auth.signOut).toHaveBeenCalled();
    expect(await screen.findByRole('link', { name: 'Chơi thử, không cần tài khoản' })).toBeTruthy();
  });

  it('settings edits avatar, frame and display name; the lobby card follows', async () => {
    const client = signedInClient(() => ({ data: { display_name: 'An', rating: 1234, avatar: 'rook', frame: 'silver', name_changed_at: null }, error: null }));
    openSignedIn('/settings', fakeOnline(), client);
    fireEvent.click(await screen.findByRole('button', { name: 'Chỉnh hồ sơ' }));
    expect((screen.getByRole('radio', { name: 'Xe' }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('radio', { name: 'Bạc' }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: 'Hậu' }));
    fireEvent.change(screen.getByLabelText('Tên hiển thị'), { target: { value: 'An Mới' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Lưu' })); });
    const rpc = (client as unknown as { rpc: ReturnType<typeof vi.fn> }).rpc;
    expect(rpc).toHaveBeenCalledWith('set_profile_look', { p_avatar: 'queen', p_frame: 'silver' });
    expect(rpc).toHaveBeenCalledWith('set_display_name', { p_name: 'An Mới' });
    expect(await screen.findByText('An Mới')).toBeTruthy();
  });

  it('hides sign-out while a game is unfinished', async () => {
    openSignedIn('/settings', fakeOnline({ game: fakeGame }));
    await screen.findByRole('heading', { name: 'Cài đặt' });
    expect(screen.getByText(/Đang có ván chưa xong/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Đăng xuất/ })).toBeNull();
  });

  it('a failed sign-out stays on settings and shows an error', async () => {
    const client = signedInClient(() => PROFILE, { error: { message: 'x' } });
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <App client={client} online={fakeOnline().hook} />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: /Đăng xuất/ }));
    expect((await screen.findByRole('alert')).textContent).toBe('Không đăng xuất được. Hãy thử lại.');
    expect(screen.getByRole('heading', { name: 'Cài đặt' })).toBeTruthy();
  });
});

it('switches language without remounting an active online game', async () => {
  localStorage.setItem(localeStorageKey, 'en-US');
  try {
    const online = fakeOnline();
    render(
      <MemoryRouter initialEntries={['/play']}>
        <LocaleProvider>
          <App client={signedInClient()} online={online.hook} />
        </LocaleProvider>
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { name: 'Ranked match' });
    online.set({ game: { ...fakeGame, snapshot: { ...fakeGame.snapshot, moves: ['e4'] } } });
    await screen.findByRole('heading', { name: 'Classic online' });
    fireEvent.click(screen.getByRole('button', { name: 'Language' }));
    fireEvent.click(screen.getByRole('option', { name: /繁體中文/ }));
    expect(screen.getByRole('heading', { name: '線上經典西洋棋' })).toBeTruthy();
    expect(screen.getByText('e4')).toBeTruthy();
  } finally {
    localStorage.removeItem(localeStorageKey);
    document.documentElement.removeAttribute('lang');
  }
});
