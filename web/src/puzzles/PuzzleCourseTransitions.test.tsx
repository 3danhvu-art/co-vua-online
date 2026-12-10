// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ChessboardOptions } from 'react-chessboard';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ErrorBoundary from '../app/ErrorBoundary';
import CoursePage from '../courses/CoursePage';
import { LESSONS } from '../courses/data';
import GameBoard from '../GameBoard';
import PuzzleGame from './PuzzleGame';

let board: ChessboardOptions;
vi.mock('react-chessboard', () => ({
  Chessboard: ({ options }: { options: ChessboardOptions }) => {
    board = options;
    return <div data-testid="mock-chessboard" data-fen={options.position} />;
  },
}));

const playDrop = (sourceSquare: string, targetSquare: string) =>
  act(() => void board.onPieceDrop!({ sourceSquare, targetSquare, piece: {} as never }));

beforeEach(() => {
  localStorage.clear();
});
afterEach(cleanup);

describe('Puzzle & Course next-step transitions (anti blank-screen regression)', () => {
  it('PuzzleGame không crash khi hoàn thành bài rồi ấn Bài tiếp theo, đổi bộ lọc hoặc chuyển tab', async () => {
    render(<PuzzleGame />);

    // Giải bài đầu tiên (pz-09: h6 -> g7)
    playDrop('h6', 'g7');
    await screen.findByText('Đã giải xong!');

    // Ấn "Bài tiếp theo →" phải chuyển mượt sang bài tiếp theo với bàn cờ sạch (không ném Invalid move).
    fireEvent.click(screen.getByRole('button', { name: /Bài tiếp theo/i }));
    expect(screen.getByTestId('mock-chessboard')).toBeTruthy();

    // Đổi bộ lọc & chuyển tab khi đang ở giữa bàn cờ khác không bị crash.
    fireEvent.change(screen.getByLabelText('Chủ đề'), { target: { value: 'fork' } });
    expect(screen.getByTestId('mock-chessboard')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Chuỗi bất bại/i }));
    expect(screen.getByTestId('mock-chessboard')).toBeTruthy();
  });

  it('PuzzleGame reset lại bàn khi chỉ có 1 bài khớp bộ lọc và người chơi ấn Bài tiếp theo', async () => {
    const singlePuzzle = [
      {
        id: 'pz-single',
        title: 'Chiếu hết 1 nước',
        rating: 500,
        themes: ['mateIn1' as const],
        fen: '6k1/5ppp/7Q/8/8/8/8/6K1 w - - 0 1',
        solution: ['h6g7'],
        hint: 'Hậu ăn Tốt',
        explanation: 'Chiếu hết.',
      },
    ];
    render(<PuzzleGame puzzles={singlePuzzle} />);

    playDrop('h6', 'g7');
    await screen.findByText('Đã giải xong!');
    fireEvent.click(screen.getByRole('button', { name: /Bài tiếp theo/i }));

    expect(screen.getByText(/Tìm nước tốt nhất cho Trắng/i)).toBeTruthy();
  });

  it('CoursePage không crash khi hoàn thành bài học và ấn Bài tiếp theo sang bài kế tiếp', async () => {
    render(<CoursePage loadBook={async () => new Map()} />);

    const firstTitle = LESSONS[0].title;
    const secondTitle = LESSONS[1].title;
    fireEvent.click(screen.getByText(firstTitle).closest('button')!);

    const uci = LESSONS[0].solution[0];
    playDrop(uci.slice(0, 2), uci.slice(2, 4));
    await screen.findByText('Hoàn thành bài học!');

    fireEvent.click(screen.getByRole('button', { name: /Bài tiếp theo/i }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain(secondTitle);
    expect(screen.getByTestId('mock-chessboard')).toBeTruthy();
  });

  it('GameBoard tự phục hồi an toàn nếu nhận nhầm moves không khớp FEN mới', () => {
    render(
      <GameBoard
        fen="4k3/8/8/8/8/8/8/4K3 w - - 0 1"
        moves={['Qxg7#']}
        orientation="white"
        enabled
        onMove={() => {}}
      />,
    );
    expect(screen.getByTestId('mock-chessboard').getAttribute('data-fen')).toContain('4k3/8/8/8/8/8/8/4K3');
  });

  it('ErrorBoundary bắt lỗi render và cho phép Thử lại khôi phục giao diện', () => {
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error('Simulated render crash');
      return <p>Đã khôi phục</p>;
    }
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Đã xảy ra sự cố hiển thị')).toBeTruthy();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(screen.getByText('Đã khôi phục')).toBeTruthy();
    errSpy.mockRestore();
  });
});
