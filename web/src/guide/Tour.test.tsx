// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import AccountOnboarding from './AccountOnboarding';
import WeirdTour from './WeirdTour';
import { accountTourKey, hasSeenTour, resetAccountTour, resetWeirdTours } from './tourState';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('WeirdTour (chỉ dùng cho chế độ Weird)', () => {
  it('tự bật lần đầu, đi hết các bước, lưu localStorage và bật lại khi gọi resetWeirdTours', () => {
    const { rerender } = render(
      <MemoryRouter>
        <div className="wcw-setup">
          <div className="wcw-kit" />
          <div className="wcw-library" />
          <button className="wc-btn primary">Tiếp</button>
        </div>
        <WeirdTour phase="weird-ability" />
      </MemoryRouter>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Hướng dẫn tương tác chế độ Weird' });
    expect(within(dialog).getByText(/Lắp 8 Kỹ năng/)).toBeTruthy();
    expect(within(dialog).getByText(/Bước 1\/3/)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Tiếp theo' }));
    expect(within(dialog).getByText(/Bước 2\/3/)).toBeTruthy();
    expect(within(dialog).getByText(/Thư viện 11 Ability/)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Tiếp theo' }));
    expect(within(dialog).getByText(/Bước 3\/3/)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Đã hiểu' }));
    expect(screen.queryByRole('dialog', { name: 'Hướng dẫn tương tác chế độ Weird' })).toBeNull();
    expect(hasSeenTour('weird-ability')).toBe(true);

    // Không tự bật lại khi render lại
    rerender(
      <MemoryRouter>
        <WeirdTour phase="weird-ability" />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('dialog', { name: 'Hướng dẫn tương tác chế độ Weird' })).toBeNull();

    // Bật lại khi người chơi chọn Xem lại tour Weird
    act(() => resetWeirdTours());
    expect(screen.getByRole('dialog', { name: 'Hướng dẫn tương tác chế độ Weird' })).toBeTruthy();
  });

  it('bỏ qua được bằng nút Để sau hoặc phím Escape', () => {
    render(
      <MemoryRouter>
        <div className="wcw-board" />
        <div className="wcw-weather" />
        <div className="wcw-cards" />
        <button className="wcw-help-btn">?</button>
        <WeirdTour phase="weird-match" />
      </MemoryRouter>,
    );

    expect(screen.getByRole('dialog', { name: 'Hướng dẫn tương tác chế độ Weird' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Hướng dẫn tương tác chế độ Weird' })).toBeNull();
    expect(hasSeenTour('weird-match')).toBe(true);
  });
});

describe('AccountOnboarding (giới thiệu tính năng cho tài khoản mới)', () => {
  it('tự hiện theo từng userId, không lặp lại với user cũ nhưng vẫn hiện cho tài khoản mới', () => {
    const { rerender } = render(
      <MemoryRouter>
        <div className="wcp-profile" />
        <div className="wcp-casual" />
        <div className="wcp-play" />
        <div aria-labelledby="lobby-practice" />
        <div aria-labelledby="lobby-tools" />
        <div className="wcp-lobby-weird" />
        <AccountOnboarding userId="user-a" name="Minh" />
      </MemoryRouter>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Giới thiệu tính năng cho tài khoản mới' });
    expect(within(dialog).getByText('Xin chào Minh!')).toBeTruthy();
    expect(within(dialog).getByText(/Bước 1\/6/)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Để sau' }));
    expect(screen.queryByRole('dialog', { name: 'Giới thiệu tính năng cho tài khoản mới' })).toBeNull();
    expect(hasSeenTour(accountTourKey('user-a'))).toBe(true);

    // Tài khoản mới user-b vẫn thấy phần giới thiệu
    rerender(
      <MemoryRouter>
        <div className="wcp-profile" />
        <AccountOnboarding userId="user-b" name="Lan" />
      </MemoryRouter>,
    );
    expect(screen.getByText('Xin chào Lan!')).toBeTruthy();

    // Reset lại cho user-b sau khi đóng
    fireEvent.click(screen.getByRole('button', { name: 'Để sau' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => resetAccountTour('user-b'));
    expect(screen.getByText('Xin chào Lan!')).toBeTruthy();
  });
});
