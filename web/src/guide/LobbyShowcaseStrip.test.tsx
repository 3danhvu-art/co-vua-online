// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LobbyShowcaseStrip, {
  LOBBY_STRIP_INTERVAL_MS,
  MAX_LOBBY_BANNERS,
  type LobbyBannerItem,
} from './LobbyShowcaseStrip';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('LobbyShowcaseStrip (Banner ảnh pixel nguyên khung, tối đa 10 ảnh, tự chuyển 10s)', () => {
  it('hiển thị đúng 4 ảnh theo thứ tự (Horrorfic → Weird → Khóa học & Puzzle → Cập nhật) và tự chuyển mỗi 10s', () => {
    render(
      <MemoryRouter>
        <LobbyShowcaseStrip />
      </MemoryRouter>,
    );

    const dots = () => screen.getAllByRole('tab');
    expect(dots()).toHaveLength(4);

    // Ảnh 1: Horrorfic Chess -> /shop
    expect(dots()[0].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: /Horrorfic Chess/ })).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/shop');

    // Ảnh 2: Chế độ mới WeirdChess -> /bot?mode=weird
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(dots()[1].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: /WeirdChess/ })).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/bot?mode=weird');

    // Ảnh 3: Khóa học & Puzzle -> /puzzles
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(dots()[2].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: /Khóa học & chinh phục Puzzle/ })).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/puzzles');

    // Ảnh 4: Thông tin cập nhật bản mới -> /events?tab=notices
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(dots()[3].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: /Tin cập nhật mới nhất/ })).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/events?tab=notices');

    // Quay vòng về ảnh 1
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(dots()[0].getAttribute('aria-selected')).toBe('true');
  });

  it('tạm dừng tự chuyển khi rê chuột vào banner và chạy tiếp khi rời chuột', () => {
    render(
      <MemoryRouter>
        <LobbyShowcaseStrip />
      </MemoryRouter>,
    );

    const region = screen.getByRole('region', { name: 'Banner nổi bật WeirdChess' });
    fireEvent.mouseEnter(region);
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS * 2));
    expect(screen.getAllByRole('tab')[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.mouseLeave(region);
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(screen.getAllByRole('tab')[1].getAttribute('aria-selected')).toBe('true');
  });

  it('giữ đúng phần thời gian còn lại khi tạm dừng giữa chừng và tiếp tục chạy khớp thanh tiến độ', () => {
    render(
      <MemoryRouter>
        <LobbyShowcaseStrip />
      </MemoryRouter>,
    );

    const region = screen.getByRole('region', { name: 'Banner nổi bật WeirdChess' });
    act(() => vi.advanceTimersByTime(4000));
    fireEvent.mouseEnter(region);
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(screen.getAllByRole('tab')[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.mouseLeave(region);
    act(() => vi.advanceTimersByTime(5900));
    expect(screen.getAllByRole('tab')[0].getAttribute('aria-selected')).toBe('true');

    act(() => vi.advanceTimersByTime(100));
    expect(screen.getAllByRole('tab')[1].getAttribute('aria-selected')).toBe('true');
  });

  it('cập nhật số liệu tiến độ thật trên ảnh 3 (Khóa học & Puzzle) từ localStorage', () => {
    localStorage.setItem('co-vua:puzzles', JSON.stringify({
      rating: 1120, streak: 3, bestStreak: 7, solvedIds: ['p1', 'p2', 'p3'], failedIds: [],
    }));
    localStorage.setItem('co-vua:courses', JSON.stringify({ completedIds: ['l1', 'l2'] }));

    render(
      <MemoryRouter>
        <LobbyShowcaseStrip />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getAllByRole('tab')[2]);
    expect(screen.getByText(/3\/\d+ Puzzle/)).toBeTruthy();
    expect(screen.getByText(/Streak 7/)).toBeTruthy();
    expect(screen.getByText(/2\/\d+ bài Khóa học/)).toBeTruthy();
  });

  it('giới hạn cứng tối đa 10 ảnh ngay cả khi truyền nhiều hơn 10 mục', () => {
    const tooMany: LobbyBannerItem[] = Array.from({ length: 15 }, (_, i) => ({
      id: `banner-${i + 1}`,
      image: `/art/banners/horrorfic-skin.png`,
      kicker: `Kicker ${i + 1}`,
      title: `Banner ${i + 1}`,
      subtitle: `Mô tả ${i + 1}`,
      to: '/shop',
      ctaLabel: 'Xem →',
    }));

    render(
      <MemoryRouter>
        <LobbyShowcaseStrip items={tooMany} />
      </MemoryRouter>,
    );

    expect(MAX_LOBBY_BANNERS).toBe(10);
    expect(screen.getAllByRole('tab')).toHaveLength(10);
  });
});
