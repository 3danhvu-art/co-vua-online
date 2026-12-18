// @vitest-environment jsdom
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ChessboardOptions } from 'react-chessboard';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import History from './History';
import { loadHistory, type GameRow } from './games';

vi.mock('react-chessboard', () => ({
  Chessboard: ({ options }: { options: ChessboardOptions }) => (
    <div data-testid="review-board" data-orientation={options.boardOrientation} />
  ),
}));
vi.mock('../bot/engine', () => ({
  loadStockfish: () => ({
    analyse: async () => ({ depth: 18, score: { cp: 0 }, best: null, lines: [] }),
    stop() {},
    close() {},
  }),
}));

afterEach(cleanup);

const expectedColumns = [
  'id', 'white_id', 'moves', 'winner', 'reason',
  'white_before', 'white_after', 'black_before', 'black_after',
  'finished_at', 'rated', 'integrity_reason', 'time_control',
  'white:profiles!games_white_id_fkey(display_name)',
  'black:profiles!games_black_id_fkey(display_name)',
];
const oldWhite: GameRow = {
  id: 'qa-old', white_id: 'qa-owner', black_id: null,
  moves: ['e4', 'e5', 'Nf3'], winner: 'w', reason: 'resign',
  white_before: 1195, white_after: 1210, black_before: 1273, black_after: 1258,
  finished_at: '2026-12-08T10:00:00Z', rated: null, integrity_reason: null, time_control: null,
  white: { display_name: 'Người chơi thử' }, black: null,
};
const newBlack: GameRow = {
  id: 'qa-new', white_id: 'qa-opponent', black_id: 'qa-owner',
  moves: ['d4', 'd5', 'c4', 'e6'], winner: 'b', reason: 'resign',
  white_before: 1413, white_after: 1398, black_before: 1324, black_after: 1339,
  finished_at: '2026-12-17T10:00:00Z', rated: true, integrity_reason: null, time_control: '5+3',
  white: { display_name: 'Đối thủ thử' }, black: { display_name: 'Người chơi thử' },
};

// Mimic only field projection (not DB authorization). Values stay synthetic.
function gameApi(input: GameRow[], error: { message: string } | null = null) {
  const order = vi.fn((_column: string, _direction: { ascending: boolean }) => ({ limit }));
  let fields: string[] = [];
  const limit = vi.fn((_count: number) => {
    const reply = Promise.resolve({
      data: error ? null : input.map((row) => Object.fromEntries(
        Object.entries(row).filter(([name]) => fields.includes(name)),
      )),
      error,
    });
    return Object.assign(reply, { overrideTypes: () => reply });
  });
  const select = vi.fn((projection: string) => {
    const names = projection.split(',').map((field) => field.trim());
    // Retain the real baseline wildcard behavior in this fake, so the
    // minimization negative control would catch a return to wildcard loading.
    fields = names.includes('*') ? [...Object.keys(input[0] ?? {}), 'white', 'black'] :
      names.map((name) => name.split(':', 1)[0]);
    return { order };
  });
  const from = vi.fn((_table: string) => ({ select }));
  return { client: { from } as unknown as SupabaseClient, from, select, order, limit };
}

describe('D2 · lịch sử chỉ lấy dữ liệu để hiển thị và xem lại', () => {
  it('chỉ lấy 13 cột ván, hai tên hiển thị; không lấy wildcard hay metadata worker', async () => {
    const fake = gameApi([newBlack]);
    const result = await loadHistory(fake.client, 'qa-owner');
    expect(fake.from).toHaveBeenCalledExactlyOnceWith('games');
    expect(fake.select).toHaveBeenCalledTimes(1);
    const projection = fake.select.mock.calls[0][0];
    const fields = projection.split(',').map((field) => field.trim());
    expect(fields).toEqual(expectedColumns);
    expect(fields.filter((field) => !field.includes(':')).join(',')).not.toMatch(/\*|engine_|lease|settlement_|black_id|created_at|updated_at|email/);
    expect(fields.filter((field) => field.includes(':'))).toEqual(expectedColumns.slice(-2));
    expect(fake.order).toHaveBeenCalledExactlyOnceWith('finished_at', { ascending: false });
    expect(fake.limit).toHaveBeenCalledExactlyOnceWith(50);
    expect(result[0]).toMatchObject({ id: 'qa-new', you: 'b', opponentRating: 1413, rating: 1339, delta: 15 });
  });

  it('hồ sơ cũ: cầm trắng, mất tên đối thủ, giữ Elo, SAN và đồng hồ chưa biết', async () => {
    const fake = gameApi([oldWhite]);
    expect(await loadHistory(fake.client, 'qa-owner')).toEqual([{
      id: 'qa-old', you: 'w', opponent: null, opponentRating: 1273,
      moves: ['e4', 'e5', 'Nf3'], result: { winner: 'w', reason: 'resign' },
      rating: 1210, delta: 15, finishedAt: '2026-12-08T10:00:00Z', kind: 'ranked', timeControl: null,
    }]);
    render(<History load={() => loadHistory(fake.client, 'qa-owner')} onBack={() => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: /Người chơi đã xoá/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Xem lại' }));
    expect(screen.getByTestId('review-board').getAttribute('data-orientation')).toBe('white');
    fireEvent.click(screen.getByRole('button', { name: 'Đến cuối' }));
    expect(screen.getByRole('status').textContent).toBe('2. Nf3');
    fireEvent.click(screen.getByRole('button', { name: 'Nước trước' }));
    expect(screen.getByRole('status').textContent).toBe('1… e5');
  });

  it('hồ sơ mới: cầm đen, hiện đúng tên/Elo đối thủ, thời gian và đi lại SAN', async () => {
    const fake = gameApi([newBlack]);
    expect(await loadHistory(fake.client, 'qa-owner')).toEqual([{
      id: 'qa-new', you: 'b', opponent: 'Đối thủ thử', opponentRating: 1413,
      moves: ['d4', 'd5', 'c4', 'e6'], result: { winner: 'b', reason: 'resign' },
      rating: 1339, delta: 15, finishedAt: '2026-12-17T10:00:00Z', kind: 'ranked', timeControl: '5+3',
    }]);
    render(<History load={() => loadHistory(fake.client, 'qa-owner')} onBack={() => {}} />);
    fireEvent.click(await screen.findByRole('button', { name: /Đối thủ thử.*1413 Elo.*Cầm đen.*4 nước.*5\+3/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Xem lại' }));
    expect(screen.getByTestId('review-board').getAttribute('data-orientation')).toBe('black');
    fireEvent.click(screen.getByRole('button', { name: 'Đến cuối' }));
    expect(screen.getByRole('status').textContent).toBe('2… e6');
    fireEvent.click(screen.getByRole('button', { name: 'Về đầu' }));
    expect(screen.getByRole('status').textContent).toBe('Bắt đầu');
  });

  it('giữ phân loại giao lưu/không tính Elo với các trường đã chọn', async () => {
    const skip = { ...newBlack, id: 'qa-unrated', rated: false, integrity_reason: 'fixture-hold', black_after: 1324 };
    const casual = { ...skip, id: 'qa-casual', integrity_reason: null, time_control: '10+0' };
    const fake = gameApi([skip, casual]);
    expect(await loadHistory(fake.client, 'qa-owner')).toMatchObject([
      { id: 'qa-unrated', kind: 'unrated', delta: 0, timeControl: '5+3' },
      { id: 'qa-casual', kind: 'casual', delta: 0, timeControl: '10+0' },
    ]);
  });

  it('không nới projection để tự thử lại khi API trả lỗi', async () => {
    const fake = gameApi([], { message: 'QA projection service unavailable' });
    await expect(loadHistory(fake.client, 'qa-owner')).rejects.toThrow('QA projection service unavailable');
    expect(fake.select).toHaveBeenCalledTimes(1);
  });
});
