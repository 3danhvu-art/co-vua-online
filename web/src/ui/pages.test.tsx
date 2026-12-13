// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type AuthSubmit, Landing, Login, Menu, type MenuProps } from './pages';

afterEach(cleanup);

function renderLogin(extra: { notice?: string | null; error?: string | null; busy?: boolean; onSubmit?: (data: AuthSubmit) => void }) {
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
  it('chặn email gõ nhầm đuôi .con và mật khẩu ngắn trước khi gửi lên máy chủ', () => {
    const onSubmit = vi.fn();
    renderLogin({ onSubmit });
    fireEvent.click(screen.getByRole('tab', { name: 'Tạo tài khoản' }));
    fireEvent.change(screen.getByLabelText(/Tên hiển thị/), { target: { value: 'Danh' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'tran@gmail.con' } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: '12345678' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Tạo tài khoản' }).closest('form')!);
    expect(screen.getByRole('alert').textContent).toBe('Email không hợp lệ. Hãy kiểm tra lại.');
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: '  tran@gmail.com  ' } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: '1234567' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Tạo tài khoản' }).closest('form')!);
    expect(screen.getByRole('alert').textContent).toBe('Ít nhất 8 ký tự.');
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: '12345678' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Tạo tài khoản' }).closest('form')!);
    expect(onSubmit).toHaveBeenCalledWith({ mode: 'signup', name: 'Danh', email: 'tran@gmail.com', password: '12345678' });
  });
  it('chặn gửi trùng khi đang ở trạng thái busy', () => {
    const onSubmit = vi.fn();
    renderLogin({ busy: true, onSubmit });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@example.com' } });
    fireEvent.change(screen.getByLabelText(/Mật khẩu/), { target: { value: '12345678' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Đang gửi…' }).closest('form')!);
    expect(onSubmit).not.toHaveBeenCalled();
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
  it('menu: khung Chơi thường đứng trước Trận xếp hạng', () => {
    renderMenu();
    const casual = screen.getByRole('heading', { name: 'Chơi thường' });
    const ranked = screen.getByRole('heading', { name: 'Trận xếp hạng' });
    expect(casual.compareDocumentPosition(ranked) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(casual.closest('section')!.className).toContain('wcp-casual');
    expect(screen.getByText('Không tính điểm, chơi thử thoải mái.')).toBeTruthy();
  });
  it('menu: Weird với máy dẫn tới /weird-bot', () => {
    renderMenu();
    const casual = screen.getByRole('heading', { name: 'Chơi thường' }).closest('section')!;
    expect(within(casual).getByRole('link', { name: 'Weird với máy' }).getAttribute('href')).toBe('/weird-bot');
  });
  it('menu: Weird online bị khoá', () => {
    renderMenu();
    const casual = screen.getByRole('heading', { name: 'Chơi thường' }).closest('section')!;
    const btn = within(casual).getByRole('button', { name: /Weird online/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toContain('Sắp có');
  });
  it('khoá Weird xếp hạng: radio bị vô hiệu, ghi "Sắp có", Cổ điển được chọn', () => {
    renderMenu();
    const weird = screen.getByRole('radio', { name: /Weird/ }) as HTMLInputElement;
    expect(weird.disabled).toBe(true);
    expect(within(weird.closest('label')!).getByText(/Sắp có/)).toBeTruthy();
    expect((screen.getByRole('radio', { name: 'Cổ điển' }) as HTMLInputElement).checked).toBe(true);
  });
  it('mô tả ability Weird đúng luật v2: biết bộ ability, không biết quân nào giữ', () => {
    const onToggleTheme = vi.fn();
    render(<MemoryRouter><Landing theme="dark" onToggleTheme={onToggleTheme} pieceSrc={() => 'p.png'} /></MemoryRouter>);
    expect(document.body.textContent).toContain('biết bạn mang ability nào nhưng không biết quân nào giữ');
    expect(document.body.textContent).not.toContain('luôn thấy quân nào có gì');
    expect(document.body.textContent).toContain('Skin bàn cờ & hiệu ứng VFX');
    expect(document.body.textContent).not.toContain('Cổng Không Gian');
    expect(document.querySelectorAll('.wcp-vfx-layer')).toHaveLength(2);
    expect(document.querySelectorAll('.wcp-ticker-track')).toHaveLength(2);
    const footer = document.querySelector('footer.wcp-foot')!;
    expect(footer.textContent).toContain('Stockfish.js (GPLv3)');
    fireEvent.click(within(footer as HTMLElement).getByRole('button', { name: /Đổi nền Ngày \/ Đêm/ }));
    expect(onToggleTheme).toHaveBeenCalledOnce();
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
  it('điều hướng và Khung kỹ năng Weird dẫn đúng đường dẫn', () => {
    renderMenu();
    const navigation = within(screen.getByRole('navigation', { name: 'Điều hướng' }));
    const href = (name: string) => navigation.getByRole('link', { name }).getAttribute('href');
    expect(href('Sảnh xếp hạng')).toBe('/menu');
    expect(href('Cờ thường chung máy')).toBe('/local');
    expect(href('Chơi với máy')).toBe('/bot');
    expect(href('Đấu cùng HLV')).toBe('/coach');
    expect(href('Bài tập (Puzzle)')).toBe('/puzzles');
    expect(href('Khóa học')).toBe('/courses');
    expect(href('Bàn phân tích')).toBe('/analysis');
    expect(href('Xếp bàn cờ')).toBe('/editor');
    expect(href('Lịch sử')).toBe('/history');
    expect(href('Hướng dẫn')).toBe('/guide');
    expect(href('Cài đặt')).toBe('/settings');
    const weird = within(screen.getByRole('region', { name: 'Kỹ năng Weird' }));
    expect(weird.getByRole('link', { name: 'Thử bộ kỹ năng' }).getAttribute('href')).toBe('/weird');
    expect(weird.getByRole('link', { name: 'Hướng dẫn' }).getAttribute('href')).toBe('/guide');
    expect(weird.getByRole('heading', { name: 'Grimoire Sắp có' })).toBeTruthy();
    expect(weird.queryByRole('link', { name: /Grimoire/ })).toBeNull();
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
