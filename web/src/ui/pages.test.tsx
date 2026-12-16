// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { type AuthSubmit, Landing, Login, Menu, type MenuProps } from './pages';

afterEach(cleanup);

beforeAll(() => {
  // jsdom chưa có showModal/close cho <dialog>.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});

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

function renderMenu(extra: Partial<MenuProps> = {}, entry = '/menu') {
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
    <MemoryRouter initialEntries={[entry]}>
      <Menu {...props} />
    </MemoryRouter>,
  );
}

const roomProps = () => ({ onCreateRoom: vi.fn(), onJoinRoom: vi.fn(), onCancelRoom: vi.fn() });

describe('Menu', () => {
  it('menu: khung Chơi thường đứng trước Trận xếp hạng', () => {
    renderMenu();
    const casual = screen.getByRole('heading', { name: 'Chơi thường' });
    const ranked = screen.getByRole('heading', { name: 'Trận xếp hạng' });
    expect(casual.compareDocumentPosition(ranked) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(casual.closest('section')!.className).toContain('wcp-casual');
    expect(screen.getByText('Không tính điểm, chơi thử thoải mái.')).toBeTruthy();
  });
  it('menu: Chơi thường chỉ còn Weird online và Casual online, Casual tìm hàng giao lưu', () => {
    const onSearch = vi.fn();
    renderMenu({ onSearch });
    const casual = screen.getByRole('heading', { name: 'Chơi thường' }).closest('section')!;
    expect(within(casual).queryByRole('link')).toBeNull();
    const modes = casual.querySelectorAll('.wcp-casual-mode');
    expect([...modes].map((mode) => mode.querySelector('b')!.textContent)).toEqual(['Weird online', 'Casual online']);
    fireEvent.click(within(casual).getByRole('button', { name: 'Tìm trận Casual' }));
    expect(onSearch).toHaveBeenCalledWith('casual');
  });
  it('đang tìm trận Casual thì hiện ở mục Chơi thường, nút xếp hạng bị khoá', () => {
    renderMenu({ searching: 4, searchingMode: 'casual' });
    const casual = screen.getByRole('heading', { name: 'Chơi thường' }).closest('section')!;
    expect(within(casual).getByRole('status').textContent).toContain('Đang tìm đối thủ');
    expect((screen.getByRole('button', { name: 'Tìm trận Cổ điển' }) as HTMLButtonElement).disabled).toBe(true);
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

  it('thẻ người chơi: Elo Cổ điển trên, Weird dưới, có bậc hạng; Weird chưa có thì "—"', () => {
    renderMenu();
    const card = screen.getByRole('region', { name: 'Thẻ người chơi' });
    expect(within(card).getByRole('heading', { level: 1 }).textContent).toBe('kimngan');
    const rows = [...card.querySelectorAll('.wcp-ratings > div')].map((row) => row.textContent);
    expect(rows).toEqual(['Cổ điển:1388', 'Weird:—']);
    expect(within(card).getByRole('img', { name: 'Vàng' })).toBeTruthy();
    expect(within(card).getByRole('img', { name: 'Chưa xếp hạng' })).toBeTruthy();
    // Dòng biệt danh giữ chỗ, chưa có thì trống.
    expect(card.querySelector('.wcp-title')!.getAttribute('aria-hidden')).toBe('true');
  });
  it('thẻ người chơi hiện biệt danh khi có', () => {
    renderMenu({ profile: { name: 'kimngan', ratingWeird: 1650, ratingClassic: 1900, title: 'Vua Weird mùa 1' } });
    const card = screen.getByRole('region', { name: 'Thẻ người chơi' });
    expect(card.querySelector('.wcp-title')!.textContent).toBe('Vua Weird mùa 1');
    expect(within(card).getByRole('img', { name: 'Cao thủ' })).toBeTruthy();
    expect(within(card).getByRole('img', { name: 'Kim cương' })).toBeTruthy();
  });
  it('nút tìm trận Cổ điển gọi onSearch hàng xếp hạng', () => {
    const onSearch = vi.fn();
    renderMenu({ onSearch });
    fireEvent.click(screen.getByRole('button', { name: 'Tìm trận Cổ điển' }));
    expect(onSearch).toHaveBeenCalledWith('ranked');
  });
  it('không có phòng riêng thì không hiện nút +', () => {
    renderMenu();
    expect(screen.queryByRole('button', { name: 'Tạo trận giao lưu tuỳ chỉnh' })).toBeNull();
  });
  it('nút + của Rank mở trận xếp hạng tuỳ chỉnh và gửi thời gian, màu đã chọn', () => {
    const props = roomProps();
    renderMenu(props);
    fireEvent.click(screen.getByRole('button', { name: 'Tạo trận xếp hạng tuỳ chỉnh' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('Xếp hạng · tính Elo');
    expect((within(dialog).getByRole('radio', { name: /Weird/ }) as HTMLInputElement).disabled).toBe(true);
    fireEvent.click(within(dialog).getByRole('radio', { name: '3 phút' }));
    fireEvent.click(within(dialog).getByRole('radio', { name: '+2 giây' }));
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Đen' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo phòng' }));
    expect(props.onCreateRoom).toHaveBeenCalledWith({
      mode: 'ranked', style: 'classic', color: 'b', timeControl: { baseMinutes: 3, incrementSeconds: 2 },
    });
  });
  it('nút + của Chơi thường tạo phòng giao lưu, tab Nhập mã vào phòng', () => {
    const props = roomProps();
    renderMenu(props);
    fireEvent.click(screen.getByRole('button', { name: 'Tạo trận giao lưu tuỳ chỉnh' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('Giao lưu · không tính Elo');
    fireEvent.click(within(dialog).getByRole('tab', { name: 'Nhập mã' }));
    const input = within(dialog).getByRole('textbox', { name: 'Mã phòng' });
    fireEvent.change(input, { target: { value: 'k7p-2qx' } });
    expect((input as HTMLInputElement).value).toBe('K7P2QX');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Vào phòng' }));
    expect(props.onJoinRoom).toHaveBeenCalledWith('K7P2QX');
  });
  it('ô "Có mã phòng?" ở Chơi thường chỉ bật khi mã đủ 6 ký tự hợp lệ', () => {
    const props = roomProps();
    renderMenu(props);
    const casual = screen.getByRole('heading', { name: 'Chơi thường' }).closest('section')!;
    const input = within(casual).getByRole('textbox', { name: 'Có mã phòng?' });
    const join = within(casual).getByRole('button', { name: 'Vào phòng' }) as HTMLButtonElement;
    fireEvent.change(input, { target: { value: 'O0I1AB' } });
    expect(join.disabled).toBe(true);
    fireEvent.change(input, { target: { value: 'ab3k9q' } });
    fireEvent.click(join);
    expect(props.onJoinRoom).toHaveBeenCalledWith('AB3K9Q');
  });
  it('phòng đang mở hiện mã ở đúng mục và huỷ được', () => {
    const props = roomProps();
    const room = { code: 'K7P2QX', mode: 'ranked', timeControl: { baseMinutes: 5, incrementSeconds: 3 }, color: 'random', style: 'classic' } as const;
    renderMenu({ ...props, room });
    const ranked = screen.getByRole('heading', { name: 'Trận xếp hạng' }).closest('section')!;
    expect(ranked.querySelector('.wcp-room-code b')!.textContent).toBe('K7P2QX');
    expect(ranked.textContent).toContain('5+3');
    expect(screen.queryByRole('button', { name: 'Tìm trận Cổ điển' })).toBeNull();
    fireEvent.click(within(ranked).getByRole('button', { name: 'Huỷ phòng' }));
    expect(props.onCancelRoom).toHaveBeenCalledOnce();
  });
  it('báo lỗi phòng', () => {
    renderMenu({ ...roomProps(), roomError: 'not_found' });
    expect(screen.getByRole('alert').textContent).toBe('Không tìm thấy phòng, hoặc phòng đã đóng.');
  });
  it('mở link mời /menu?room=MÃ thì tự vào phòng khi đã kết nối', () => {
    const props = roomProps();
    renderMenu({ ...props, connected: false }, '/menu?room=k7p2qx');
    expect(props.onJoinRoom).not.toHaveBeenCalled();
    cleanup();
    renderMenu(props, '/menu?room=k7p2qx');
    expect(props.onJoinRoom).toHaveBeenCalledExactlyOnceWith('K7P2QX');
  });
  it('điều hướng và khung Sự kiện & Cập nhật dẫn đúng đường dẫn', () => {
    renderMenu();
    const navigation = within(screen.getByRole('navigation', { name: 'Điều hướng' }));
    const href = (name: string) => navigation.getByRole('link', { name }).getAttribute('href');
    expect(href('Sảnh xếp hạng')).toBe('/menu');
    expect(href('Chơi với bot')).toBe('/bot');
    expect(href('Chơi 2 người')).toBe('/local');
    expect(href('Set up Weird')).toBe('/setup');
    expect(href('Học')).toBe('/learn');
    expect(navigation.queryByRole('link', { name: 'Đấu cùng HLV' })).toBeNull();
    expect(navigation.queryByRole('link', { name: 'Weird chung máy' })).toBeNull();
    expect(navigation.queryByRole('link', { name: 'Bài tập (Puzzle)' })).toBeNull();
    expect(href('Bàn phân tích')).toBe('/analysis');
    expect(href('Xếp bàn cờ')).toBe('/editor');
    expect(href('Lịch sử')).toBe('/history');
    expect(href('Hướng dẫn')).toBe('/guide');
    expect(href('Sự kiện & Tin tức')).toBe('/events');
    expect(href('Cài đặt')).toBe('/settings');
    const updates = within(screen.getByRole('region', { name: 'Sự kiện & Cập nhật' }));
    fireEvent.click(updates.getByRole('button', { name: /Tổng quan Sự kiện/ }));
    expect(screen.getByRole('dialog', { name: 'Tổng quan Sự kiện & Thông báo' })).toBeTruthy();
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
  it('ẩn UI để xem nền và khôi phục bằng nút Hiện UI hoặc phím Escape', () => {
    renderMenu();
    const hideBtn = screen.getByRole('button', { name: 'Ẩn giao diện để xem nền' });
    // Chỉ còn icon, tên nút nằm ở aria-label và tooltip.
    expect(hideBtn.textContent).toBe('');
    expect(hideBtn.title).toBe('Ẩn giao diện để xem nền');
    expect(document.querySelector('.wc-shell')!.className).not.toContain('wcp-bg-view');

    fireEvent.click(hideBtn);
    expect(document.querySelector('.wc-shell')!.className).toContain('wcp-bg-view');
    expect(document.documentElement.classList.contains('wcp-bg-view-lock')).toBe(true);
    const restoreBtn = screen.getByRole('button', { name: 'Hiện UI' });
    fireEvent.click(restoreBtn);
    expect(document.querySelector('.wc-shell')!.className).not.toContain('wcp-bg-view');
    expect(document.documentElement.classList.contains('wcp-bg-view-lock')).toBe(false);
    expect(screen.queryByRole('button', { name: 'Hiện UI' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Ẩn giao diện để xem nền' }));
    expect(document.querySelector('.wc-shell')!.className).toContain('wcp-bg-view');
    expect(document.documentElement.classList.contains('wcp-bg-view-lock')).toBe(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.querySelector('.wc-shell')!.className).not.toContain('wcp-bg-view');
    expect(document.documentElement.classList.contains('wcp-bg-view-lock')).toBe(false);
  });
});
