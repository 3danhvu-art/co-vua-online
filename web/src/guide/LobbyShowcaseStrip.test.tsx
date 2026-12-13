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

describe('LobbyShowcaseStrip (Banner ảnh quảng bá, tối đa 10 ảnh, tự chuyển 10s)', () => {
  it('hiển thị đúng 4 ảnh quảng bá theo thứ tự và tự động chuyển mỗi 10 giây', () => {
    render(
      <MemoryRouter>
        <LobbyShowcaseStrip />
      </MemoryRouter>,
    );

    const dots = () => screen.getAllByRole('tab');
    expect(dots()).toHaveLength(4);

    // Ảnh 1: Bộ skin mới -> /shop
    expect(dots()[0].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: /Nhật Nguyệt Thần Điện/ })).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/shop');

    // Ảnh 2: Kiểm tra tiến độ để pro hơn -> /puzzles
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(dots()[1].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Kiểm tra tiến độ của bạn để pro hơn' })).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/puzzles');

    // Ảnh 3: Bộ kỹ năng mới ra mắt -> /weird-bot
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(dots()[2].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: /Bộ kĩ năng mới đã ra mắt/ })).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/weird-bot');

    // Ảnh 4: Chế độ HLV -> /coach
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(dots()[3].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: /Cải thiện lối chơi bằng chế độ HLV/ })).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/coach');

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

  it('cập nhật số liệu tiến độ thật trên ảnh 2 từ localStorage', () => {
    localStorage.setItem('co-vua:puzzles', JSON.stringify({
      rating: 1120, streak: 3, bestStreak: 7, solvedIds: ['p1', 'p2', 'p3'], failedIds: [],
    }));
    localStorage.setItem('co-vua:courses', JSON.stringify({ completedIds: ['l1', 'l2'] }));

    render(
      <MemoryRouter>
        <LobbyShowcaseStrip />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ảnh tiếp theo' }));
    expect(screen.getByText(/Đã giải 3\//)).toBeTruthy();
    expect(screen.getByText(/Kỷ lục Streak 7/)).toBeTruthy();
    expect(screen.getByText(/2\/\d+ bài Khóa học/)).toBeTruthy();
  });

  it('giới hạn cứng tối đa 10 ảnh ngay cả khi truyền nhiều hơn 10 mục', () => {
    const tooMany: LobbyBannerItem[] = Array.from({ length: 15 }, (_, i) => ({
      id: `banner-${i + 1}`,
      image: `/art/banners/skin-promo.jpg`,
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
