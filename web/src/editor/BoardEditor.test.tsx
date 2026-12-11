// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, useLocation } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import BoardEditor from './BoardEditor';

vi.mock('react-chessboard', () => ({ Chessboard: () => null }));
afterEach(cleanup);

function EditorWithLocation() {
  const location = useLocation();
  return (
    <>
      <BoardEditor />
      <Link data-testid="current-position" to={location}>{new URLSearchParams(location.search).get('fen')}</Link>
    </>
  );
}

it('giữ FEN đã nạp khi mở bàn phân tích và chặn Bot nếu ván đã kết thúc', () => {
  render(<MemoryRouter><EditorWithLocation /></MemoryRouter>);
  const fenField = screen.getByRole<HTMLInputElement>('textbox', { name: 'Chuỗi FEN:' });
  const load = screen.getByRole('button', { name: 'Nạp' });
  const play = screen.getByRole<HTMLButtonElement>('button', { name: 'Đấu tiếp với Bot' });
  const analyze = screen.getByRole('button', { name: 'Mở trong Bàn phân tích' });
  const fen = '4k3/8/8/8/8/8/8/R3K3 w - - 100 80';

  fireEvent.change(fenField, { target: { value: fen } });
  fireEvent.click(load);
  expect(fenField.value).toBe(fen);
  expect(play.disabled).toBe(true);
  expect(screen.getByText('Ván cờ ở thế này đã kết thúc do luật 50 nước.')).toBeTruthy();
  fireEvent.click(analyze);
  expect(screen.getByTestId('current-position').textContent).toBe(fen);
});
