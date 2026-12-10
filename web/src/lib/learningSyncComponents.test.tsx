// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ChessboardOptions } from 'react-chessboard';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CoursePage from '../courses/CoursePage';
import PuzzleGame from '../puzzles/PuzzleGame';
import type { SyncClient } from './progressSync';

let board: ChessboardOptions;
vi.mock('react-chessboard', () => ({
  Chessboard: ({ options }: { options: ChessboardOptions }) => {
    board = options;
    return null;
  },
}));

const drop = (sourceSquare: string, targetSquare: string) =>
  act(() => void board.onPieceDrop!({ sourceSquare, targetSquare, piece: {} as never }));

beforeEach(() => {
  localStorage.clear();
});
afterEach(cleanup);

describe('UI đồng bộ tiến độ học tập (Puzzle & Course)', () => {
  it('chế độ khách (chưa đăng nhập) không hiện badge đồng bộ và không gọi mạng', async () => {
    const syncClient: SyncClient = {
      fetchProgress: vi.fn(async () => null),
      upsertProgress: vi.fn(async () => {}),
    };
    render(<PuzzleGame syncClient={syncClient} userId={null} />);
    expect(screen.queryByText(/Đã đồng bộ|Đang lưu|Lưu cục bộ/)).toBeNull();
    expect(syncClient.upsertProgress).not.toHaveBeenCalled();
  });

  it('PuzzleGame hiện Đang lưu… rồi Đã đồng bộ ✓ khi người dùng đăng nhập giải đúng bài', async () => {
    const syncClient: SyncClient = {
      fetchProgress: vi.fn(async () => null),
      upsertProgress: vi.fn(async () => {}),
    };
    const onePuzzle = [
      {
        id: 'pz-sync-test',
        title: 'theme.mateIn1',
        rating: 800,
        themes: ['mateIn1' as const],
        fen: '6k1/5Q2/6K1/8/8/8/8/8 w - - 0 1',
        solution: ['f7g7'],
        hint: 'puzzle.pz-09.hint',
        explanation: 'puzzle.pz-09.explanation',
      },
    ] as const;

    render(<PuzzleGame puzzles={onePuzzle} userId="user-1" syncClient={syncClient} syncDelayMs={200} />);
    expect(screen.getByText('Đã đồng bộ ✓')).toBeTruthy();

    drop('f7', 'g7');
    await waitFor(() => expect(screen.getByText('Đang lưu…')).toBeTruthy());
    expect(screen.getByText('Đã giải xong!')).toBeTruthy();

    await waitFor(() => expect(syncClient.upsertProgress).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText('Đã đồng bộ ✓')).toBeTruthy());
    const savedSnap = (syncClient.upsertProgress as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(savedSnap.solvedPuzzleIds).toContain('pz-sync-test');
  });

  it('CoursePage đồng bộ bài học đã hoàn thành khi người dùng đăng nhập', async () => {
    const syncClient: SyncClient = {
      fetchProgress: vi.fn(async () => null),
      upsertProgress: vi.fn(async () => {}),
    };
    render(<CoursePage userId="user-1" syncClient={syncClient} syncDelayMs={20} />);
    expect(screen.getByText('Đã đồng bộ ✓')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Nhập thành cánh Vua/i }));
    drop('e1', 'g1');

    await waitFor(() => expect(screen.getByText('Hoàn thành bài học!')).toBeTruthy());
    await waitFor(() => expect(syncClient.upsertProgress).toHaveBeenCalledTimes(1));
    const savedSnap = (syncClient.upsertProgress as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(savedSnap.completedLessonIds).toContain('fide-castling');
  });
});
