// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import EventsModal from './EventsModal';
import EventsPage from './EventsPage';
import { LobbyEventsPanel } from './LobbyEventsPanel';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

function HubHarness() {
  const [hub, setHub] = useState<{ open: boolean; tab: 'events' | 'notices'; id?: string }>({
    open: false,
    tab: 'events',
  });
  return (
    <MemoryRouter initialEntries={['/menu']}>
      <Routes>
        <Route
          path="/menu"
          element={
            <>
              <LobbyEventsPanel
                theme="light"
                onOpenHub={(tab, id) => setHub({ open: true, tab, id })}
              />
              <EventsModal
                open={hub.open}
                initialTab={hub.tab}
                initialId={hub.id}
                onClose={() => setHub((s) => ({ ...s, open: false }))}
              />
            </>
          }
        />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:eventId" element={<EventsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('EventsHub (Thanh sự kiện /menu -> Popup To kiểu Genshin/HSR -> Trang /events/:id)', () => {
  it('bấm thanh sự kiện mở đúng Popup To 2 cột, đổi mục trái/tab và đánh dấu đã đọc', () => {
    render(<HubHarness />);

    fireEvent.click(screen.getByRole('button', { name: /Tử Địa Horrorfic Chess/ }));

    const dialog = screen.getByRole('dialog', { name: 'Tổng quan Sự kiện & Thông báo' });
    expect(within(dialog).getByRole('heading', { name: /Khám phá Tử Địa — Skin Horrorfic Chess/ })).toBeTruthy();

    // Đổi sang mục Puzzle & Khóa học ở cột trái
    const rail = within(dialog).getByRole('complementary', { name: 'Danh sách sự kiện' });
    fireEvent.click(within(rail).getByRole('button', { name: /Puzzle Streak & Khóa học/ }));
    expect(within(dialog).getByRole('heading', { name: /Đua chuỗi Puzzle Streak/ })).toBeTruthy();

    // Đổi sang tab Thông báo & Cập nhật
    fireEvent.click(within(dialog).getByRole('tab', { name: /Thông báo & Cập nhật/ }));
    expect(within(dialog).getByRole('heading', { name: /Bản cập nhật v1\.4/ })).toBeTruthy();

    // Đánh dấu tất cả đã đọc
    fireEvent.click(within(dialog).getByRole('button', { name: 'Đánh dấu tất cả đã đọc' }));
    expect(within(dialog).queryByLabelText('Chưa đọc')).toBeNull();
  });

  it('bấm Xem trang sự kiện chuyển thẳng sang trang chi tiết /events/:id kèm tiến độ thật', () => {
    localStorage.setItem(
      'co-vua:puzzles',
      JSON.stringify({
        rating: 1200,
        streak: 2,
        bestStreak: 4,
        solvedIds: ['p1', 'p2', 'p3'],
        failedIds: [],
      }),
    );
    localStorage.setItem('co-vua:courses', JSON.stringify({ completedIds: ['l1', 'l2'] }));

    render(<HubHarness />);

    fireEvent.click(screen.getByRole('button', { name: /Puzzle Streak & Khóa học/ }));

    const dialog = screen.getByRole('dialog', { name: 'Tổng quan Sự kiện & Thông báo' });
    fireEvent.click(within(dialog).getByRole('link', { name: 'Xem trang sự kiện' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      screen.getByRole('heading', { name: /Đua chuỗi Puzzle Streak & Học viện Khai cuộc/ }),
    ).toBeTruthy();
    expect(screen.getByText(/3\/10 · Huy hiệu Chiến thuật/)).toBeTruthy();
    expect(screen.getByText(/4\/5 · Mốc Bất bại/)).toBeTruthy();
    expect(screen.getByText(/2\/5 · Chứng chỉ Học viện/)).toBeTruthy();
  });

  it('đóng Popup bằng nút × và phím Escape, đồng thời khóa cuộn trang khi mở', () => {
    render(<HubHarness />);

    expect(document.body.style.overflow).toBe('');
    fireEvent.click(screen.getByRole('button', { name: /Tổng quan Sự kiện/ }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeTruthy();
    expect(dialog.closest('.wcev-backdrop')?.parentElement).toBe(document.body);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');

    fireEvent.click(screen.getByRole('button', { name: /Tổng quan Sự kiện/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('trang /events hiển thị mỗi sự kiện 1 hàng lớn có ảnh bìa riêng, chữ nổi và nút huy hiệu tương tác', () => {
    render(
      <MemoryRouter initialEntries={['/events']}>
        <Routes>
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:eventId" element={<EventsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const sunMoonTitle = screen.getByRole('heading', { name: /Sự kiện Ra mắt — Nhật Nguyệt Thần Điện/ });
    const card = sunMoonTitle.closest('article')!;
    const coverImg = card.querySelector('img.wcev-cover-img') as HTMLImageElement;
    expect(coverImg.getAttribute('src')).toContain('/01-sun-moon/01-sun-moon-cover-640x300.png');
    const motion = card.querySelector('picture source')!;
    expect(motion.getAttribute('media')).toBe('(prefers-reduced-motion: no-preference)');
    expect(motion.getAttribute('srcset')).toContain('/01-sun-moon/01-sun-moon-cover-640x300.gif');

    fireEvent.click(within(card).getByRole('button', { name: /Xem nhanh/ }));
    expect(screen.getByRole('dialog', { name: 'Tổng quan Sự kiện & Thông báo' })).toBeTruthy();
  });
});
