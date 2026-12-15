// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { DECK_KEY } from '../weird/DeckEditor';
import { SkinProvider } from './SkinProvider';
import SetupPage from './SetupPage';
import { LOADOUT_KEY, loadSavedDeck, loadSavedLoadout } from './setupStorage';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderSetup() {
  return render(
    <MemoryRouter>
      <SkinProvider>
        <SetupPage />
      </SkinProvider>
    </MemoryRouter>,
  );
}

describe('SetupPage', () => {
  it('cho phép chọn bộ mẫu kỹ năng và lưu cục bộ vào localStorage', () => {
    renderSetup();
    expect(screen.getByRole('heading', { name: 'Set up WeirdChess' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tấn công' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cài đặt' }));
    expect(screen.getByRole('status').textContent).toContain('Đã lưu vào máy!');
    expect(localStorage.getItem(LOADOUT_KEY)).toBeTruthy();
    expect(loadSavedLoadout('w').e2).toContain('confident');
  });

  it('khoá nút lưu khi bộ kỹ năng chưa hợp lệ và hiện lỗi rõ ràng', () => {
    renderSetup();
    fireEvent.click(screen.getByRole('button', { name: 'Xoá hết' }));
    const saveBtn = screen.getByRole('button', { name: 'Lưu cài đặt' }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(true);
    expect(screen.getByRole('alert').textContent).toContain('Cần đúng 8 ability khác nhau');
  });

  it('chuyển sang tab Bộ thẻ bài demo với đủ 11 lá thật và lưu vào weird.deck.v1', () => {
    renderSetup();
    fireEvent.click(screen.getByRole('tab', { name: /Bộ thẻ bài/ }));
    const cardsList = screen.getByRole('list', { name: '11 lá bài' });
    expect(within(cardsList).getAllByRole('listitem')).toHaveLength(11);

    fireEvent.click(screen.getByRole('button', { name: /Mưu mẹo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu cài đặt' }));
    expect(screen.getByText('Đã lưu vào máy!')).toBeTruthy();
    expect(localStorage.getItem(DECK_KEY)).toBeTruthy();
    expect(loadSavedDeck().filter((c) => c === 'fog')).toHaveLength(2);
  });
});
