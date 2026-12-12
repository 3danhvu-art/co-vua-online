// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DECK_PRESETS, type Deck } from 'shared';
import DeckEditor, { DECK_KEY, loadDeck } from './DeckEditor';

const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;

function Harness({ start, onDone }: { start: Deck; onDone: () => void }) {
  const [deck, setDeck] = useState<Deck>(start);
  return <DeckEditor deck={deck} onChange={setDeck} onDone={onDone} />;
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('DeckEditor', () => {
  it('+ tới 3 thì tắt; đủ 20 thì Xong bật; Bộ mẫu điền đủ 20', () => {
    const onDone = vi.fn();
    render(<Harness start={[]} onDone={onDone} />);
    expect(screen.getByText('Đã chọn 0/20')).toBeTruthy();
    expect(button('Bớt Choáng').disabled).toBe(true);
    expect(button('Xong').disabled).toBe(true);
    for (let i = 0; i < 3; i++) fireEvent.click(button('Thêm Choáng'));
    expect(button('Thêm Choáng').disabled).toBe(true);
    expect(button('Bớt Choáng').disabled).toBe(false);
    expect(screen.getByText('Đã chọn 3/20')).toBeTruthy();
    fireEvent.click(button('Bớt Choáng'));
    expect(screen.getByText('Đã chọn 2/20')).toBeTruthy();

    fireEvent.click(button('Bộ mẫu: Mưu mẹo'));
    expect(screen.getByText('Đã chọn 20/20')).toBeTruthy();
    expect(button('Xong').disabled).toBe(false);
    // Đủ 20: mọi nút + tắt.
    expect(button('Thêm Hạ Nhiệt').disabled).toBe(true);
    fireEvent.click(button('Xong'));
    expect(onDone).toHaveBeenCalledOnce();
    expect(JSON.parse(localStorage.getItem(DECK_KEY)!)).toEqual(DECK_PRESETS[1].deck);
    expect(loadDeck()).toEqual(DECK_PRESETS[1].deck);
  }, 20_000); // nhiều lần vẽ lại lưới 12 lá: chậm khi chạy song song cả bộ test

  it('bộ lưu hỏng thì dùng bộ mẫu đầu tiên', () => {
    localStorage.setItem(DECK_KEY, JSON.stringify(['stun', 'stun', 'stun', 'stun']));
    expect(loadDeck()).toEqual(DECK_PRESETS[0].deck);
    localStorage.setItem(DECK_KEY, '{hỏng');
    expect(loadDeck()).toEqual(DECK_PRESETS[0].deck);
  });
});
