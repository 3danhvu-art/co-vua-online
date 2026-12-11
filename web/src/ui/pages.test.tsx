// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Landing, Login, Menu, type MenuProps } from './pages';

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

function renderMenu(extra: Partial<MenuProps> = {}) {
  const props: MenuProps = {
    theme: 'dark',
    onToggleTheme: () => {},
    profile: { name: 'kimngan', ratingWeird: null, ratingClassic: 1388 },
    searching: null,
    onSearch: () => {},
    onCancel: () => {},
    connected: true,
    ...extra,
  };
  render(
    <MemoryRouter>
      <Menu {...props} />
    </MemoryRouter>,
  );
}

describe('Menu', () => {
  it('khoá Weird xếp hạng: radio bị vô hiệu, ghi "Sắp có", Cổ điển được chọn', () => {
    renderMenu();
    const weird = screen.getByRole('radio', { name: /Weird/ }) as HTMLInputElement;
    expect(weird.disabled).toBe(true);
    expect(within(weird.closest('label')!).getByText(/Sắp có/)).toBeTruthy();
    expect((screen.getByRole('radio', { name: 'Cổ điển' }) as HTMLInputElement).checked).toBe(true);
  });
  it('mô tả ability Weird đúng luật v2: biết bộ ability, không biết quân nào giữ', () => {
    render(<MemoryRouter><Landing theme="dark" onToggleTheme={() => {}} pieceSrc={() => 'p.png'} /></MemoryRouter>);
    expect(document.body.textContent).toContain('biết bạn mang ability nào nhưng không biết quân nào giữ');
    expect(document.body.textContent).not.toContain('luôn thấy quân nào có gì');
  });

  it('Elo Weird hiện "—" khi chưa có', () => {
    renderMenu();
    expect(document.querySelector('.wcp-ratings')!.textContent).toBe('Weird —Cổ điển 1388');
  });
  it('nút tìm trận Cổ điển gọi onSearch', () => {
    const onSearch = vi.fn();
    renderMenu({ onSearch });
    fireEvent.click(screen.getByRole('button', { name: 'Tìm trận Cổ điển' }));
    expect(onSearch).toHaveBeenCalledOnce();
  });
  it('các ô dẫn đúng đường dẫn, Grimoire không có link', () => {
    renderMenu();
    const href = (name: string) => screen.getByRole('link', { name: new RegExp(name) }).getAttribute('href');
    expect(href('Cờ thường chung máy')).toBe('/local');
    expect(href('Weird chung máy')).toBe('/weird');
    expect(href('Chơi với máy')).toBe('/bot');
    expect(href('Lịch sử')).toBe('/history');
    expect(screen.queryByRole('link', { name: /Grimoire/ })).toBeNull();
  });
  it('mất kết nối có onRetry: hiện nút Thử lại', () => {
    const onRetry = vi.fn();
    renderMenu({ connected: false, onRetry });
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
  it('mất kết nối không có onRetry: không có nút Thử lại', () => {
    renderMenu({ connected: false });
    expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
    expect(screen.getByRole('alert').textContent).toContain('Đang thử lại');
  });
  it('hiện notice', () => {
    renderMenu({ notice: 'Đối thủ đã rời trận.' });
    expect(screen.getByRole('status').textContent).toBe('Đối thủ đã rời trận.');
  });
  it('weirdRanked mở khoá radio Weird', () => {
    renderMenu({ weirdRanked: true, profile: { name: 'a', ratingWeird: 1450, ratingClassic: 1200 } });
    expect((screen.getByRole('radio', { name: /Weird/ }) as HTMLInputElement).disabled).toBe(false);
  });
});
