// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LobbyShowcaseStrip, { LOBBY_STRIP_INTERVAL_MS } from './LobbyShowcaseStrip';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('LobbyShowcaseStrip', () => {
  it('tự động chuyển đủ 4 mục mỗi 10 giây và quay vòng về mục đầu', () => {
    render(
      <MemoryRouter>
        <LobbyShowcaseStrip />
      </MemoryRouter>,
    );

    const tabs = () => screen.getAllByRole('tab');
    expect(tabs()[0].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Đi thường vs Đi bằng Ability')).toBeTruthy();

    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(tabs()[1].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Kỷ Băng Hà')).toBeTruthy();

    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(tabs()[2].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Puzzle đã giải')).toBeTruthy();

    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(tabs()[3].getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Cửa hàng Skin & VFX')).toBeTruthy();

    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(tabs()[0].getAttribute('aria-selected')).toBe('true');
  });

  it('tạm dừng tự chuyển khi di chuột vào và chạy tiếp khi rời chuột', () => {
    render(
      <MemoryRouter>
        <LobbyShowcaseStrip />
      </MemoryRouter>,
    );

    const strip = screen.getByRole('region', { name: 'Góc nhanh WeirdChess' });
    fireEvent.mouseEnter(strip);
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS * 2));
    expect(screen.getAllByRole('tab')[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.mouseLeave(strip);
    act(() => vi.advanceTimersByTime(LOBBY_STRIP_INTERVAL_MS));
    expect(screen.getAllByRole('tab')[1].getAttribute('aria-selected')).toBe('true');
  });

  it('đọc đúng tiến độ Puzzle/Khóa học từ localStorage và mở modal tra cứu Thời tiết/Thẻ bài', () => {
    localStorage.setItem('co-vua:puzzles', JSON.stringify({
      rating: 1120, streak: 3, bestStreak: 7, solvedIds: ['p1', 'p2', 'p3'], failedIds: [],
    }));
    localStorage.setItem('co-vua:courses', JSON.stringify({ completedIds: ['l1', 'l2'] }));

    render(
      <MemoryRouter>
        <LobbyShowcaseStrip />
      </MemoryRouter>,
    );

    // Đổi mẹo trong mục 1
    fireEvent.click(screen.getByRole('button', { name: /Mẹo khác/ }));
    expect(screen.getByText('Shield cứu mạng trước Thời tiết')).toBeTruthy();

    // Chuyển sang mục Tiến độ kiểm tra số liệu thật
    fireEvent.click(screen.getByRole('tab', { name: 'Tiến độ của bạn' }));
    expect(screen.getByText(/^3\//)).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.getByText(/^2\//)).toBeTruthy();

    // Chuyển sang mục Thời tiết & Bài, bấm mở modal 12 Thẻ bài
    fireEvent.click(screen.getByRole('tab', { name: 'Thời tiết & Bài' }));
    fireEvent.click(screen.getByRole('button', { name: 'Xem 12 Thẻ bài' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Trợ Quân' })).toBeTruthy();
  });
});
