// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type GameRow, toPastGame } from './games';
import History from './History';

vi.mock('react-chessboard', () => ({ Chessboard: () => null }));
vi.mock('../bot/engine', () => ({
  loadStockfish: () => ({ analyse: async () => ({ score: { cp: 0 }, best: null, lines: [] }), stop() {}, close() {} }),
}));
afterEach(cleanup);

const row: GameRow = {
  id: 'g1', white_id: 'me', black_id: null, moves: ['e4', 'e5', 'Nf3'], winner: 'w', reason: 'resign',
  white_before: 1200, white_after: 1216, black_before: 1200, black_after: 1184,
  finished_at: '2026-12-08T10:00:00Z', white: { display_name: 'Tôi' }, black: null,
};

describe('lịch sử', () => {
  it('tính theo phía người xem, kể cả khi đối thủ đã xoá', () => {
    expect(toPastGame(row, 'me')).toMatchObject({ you: 'w', opponent: 'Người chơi đã xoá', delta: 16, rating: 1216 });
  });
  it('mở một ván và lùi từng nước', async () => {
    render(<History load={async () => [toPastGame(row, 'me')]} onBack={() => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: /Người chơi đã xoá/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Xem lại' }));
    fireEvent.click(screen.getByRole('button', { name: 'Đến cuối' }));
    expect(screen.getByRole('status').textContent).toBe('2. Nf3');
    fireEvent.click(screen.getByRole('button', { name: 'Nước trước' }));
    expect(screen.getByRole('status').textContent).toBe('1… e5');
    fireEvent.click(screen.getByRole('button', { name: 'Về đầu' }));
    expect(screen.getByRole('status').textContent).toBe('Bắt đầu');
  });
  it('chưa có ván nào', async () => {
    render(<History load={async () => []} onBack={() => {}} />);
    expect(await screen.findByText('Bạn chưa có ván online nào.')).toBeTruthy();
  });
  it('tải lỗi thì cho thử lại', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue([]);
    render(<History load={load} onBack={() => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Bạn chưa có ván online nào.')).toBeTruthy();
  });
});
