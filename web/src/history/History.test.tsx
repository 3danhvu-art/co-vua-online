// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type GameRow, toPastGame } from './games';
import History from './History';

vi.mock('react-chessboard', () => ({ Chessboard: () => null }));
vi.mock('../bot/engine', () => ({
  loadStockfish: () => ({ analyse: async () => ({ depth: 18, score: { cp: 0 }, best: null, lines: [] }), stop() {}, close() {} }),
}));
afterEach(cleanup);

const row: GameRow = {
  id: 'g1', white_id: 'me', black_id: null, moves: ['e4', 'e5', 'Nf3'], winner: 'w', reason: 'resign',
  white_before: 1200, white_after: 1216, black_before: 1200, black_after: 1184,
  finished_at: '2026-12-08T10:00:00Z', white: { display_name: 'Tôi' }, black: null,
};

describe('lịch sử', () => {
  it('tính theo phía người xem, kể cả khi đối thủ đã xoá', () => {
    expect(toPastGame(row, 'me')).toMatchObject({ you: 'w', opponent: null, opponentRating: 1200, delta: 16, rating: 1216 });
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
  it('ghi rõ ván giao lưu và thời gian trận, không hiện +0 Elo', async () => {
    const casual = { ...row, id: 'g2', rated: false, integrity_reason: null, time_control: '10+5', white_after: 1200, black_after: 1200 };
    expect(toPastGame(casual, 'me')).toMatchObject({ kind: 'casual', timeControl: '10+5', delta: 0 });
    expect(toPastGame({ ...casual, integrity_reason: 'repeated_pair' }, 'me').kind).toBe('unrated');
    expect(toPastGame(row, 'me')).toMatchObject({ kind: 'ranked', timeControl: null });
    render(<History load={async () => [toPastGame(casual, 'me')]} onBack={() => {}} />);
    expect(await screen.findByText('Giao lưu · 10+5')).toBeTruthy();
    expect(screen.getByText('Không tính Elo')).toBeTruthy();
    expect(screen.queryByText('+0 Elo')).toBeNull();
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
  it('hiển thị đúng bên cầm quân, điểm và số nước, lọc kết quả và giữ lựa chọn khi xem lại', async () => {
    const loss: GameRow = {
      ...row, id: 'g2', white_id: 'other', black_id: 'me', white: { display_name: 'Đối thủ' },
      white_before: 1260, white_after: 1274, black_before: 1216, black_after: 1202,
    };
    render(<History load={async () => [toPastGame(loss, 'me'), toPastGame(row, 'me')]} onBack={() => {}} />);
    const game = await screen.findByRole('button', { name: /Đối thủ.*1260 Elo.*Cầm đen.*3 nước.*Thua.*đầu hàng.*-14 Elo.*1216 → 1202/ });
    expect(game.querySelector('.wch-board > span:first-child img')?.getAttribute('src')).toBe('/art/pieces/wr.png');
    fireEvent.click(screen.getByRole('button', { name: 'Hòa' }));
    expect(screen.getByRole('status').textContent).toBe('Không có ván nào khớp bộ lọc.');
    fireEvent.click(screen.getByRole('button', { name: 'Thua' }));
    expect(screen.queryByRole('button', { name: /Người chơi đã xoá/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Đối thủ/ }));
    fireEvent.click(screen.getByRole('button', { name: '← Danh sách ván' }));
    expect(screen.getByRole('button', { name: 'Thua' }).getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Đối thủ/ }));
  });
});
