// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChessboardOptions } from 'react-chessboard';
import type { Engine } from '../bot/engine';
import { clearAnalysisCache } from '../analysis/useAnalysis';
import { saveShowEval } from '../analysis/settings';
import LocalGame from './LocalGame';

let board: ChessboardOptions;
vi.mock('react-chessboard', () => ({
  Chessboard: ({ options }: { options: ChessboardOptions }) => {
    board = options;
    return null;
  },
}));

const click = (square: string) => act(() => board.onSquareClick!({ square, piece: null }));
const drop = (sourceSquare: string, targetSquare: string | null) =>
  act(() => void board.onPieceDrop!({ sourceSquare, targetSquare, piece: {} as never }));
const text = () => screen.getByRole('status').textContent;

beforeAll(() => {
  // jsdom chưa có showModal/close cho <dialog>.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});

beforeEach(() => {
  localStorage.clear();
  clearAnalysisCache();
});
afterEach(cleanup);

describe('LocalGame', () => {
  it('hiện hiệu ứng Thiên tài trên bàn chung máy khi thanh đánh giá đang tắt', async () => {
    localStorage.setItem('co-vua:van-chung-may', JSON.stringify(['e4', 'e5', 'Nf3', 'Nc6']));
    localStorage.setItem('co-vua:basic-analysis-depth', '14');
    render(<LocalGame
      moveEffects
      loadBook={async () => new Map()}
      createEngine={() => ({
        ...engine(),
        analyse: async (moves, depth) => {
          expect(depth).toBe(18);
          const best = moves.length === 4 ? 'f3d4' : 'e5d4';
          return { depth, score: { cp: 0 }, best, lines: [{ score: { cp: 0 }, moves: [best] }] };
        },
      })}
    />);
    drop('f3', 'd4');
    const square = render(null);
    await waitFor(() => {
      square.rerender(<>{board.squareRenderer!({ square: 'd4', piece: null })}</>);
      expect(square.container.querySelector('.wcc-brilliant-land')).toBeTruthy();
    });
    expect(screen.queryByRole('meter')).toBeNull();
  });

  it('đi bằng cách bấm hai ô', () => {
    render(<LocalGame />);
    click('e2');
    click('e4');
    expect(text()).toBe('Lượt Đen');
  });
  it('thả quân ra ngoài bàn không làm gì', () => {
    render(<LocalGame />);
    drop('e2', null);
    expect(text()).toBe('Lượt Trắng');
  });
  it('huỷ phong cấp thì bàn cờ giữ nguyên', () => {
    localStorage.setItem('co-vua:van-chung-may', JSON.stringify('a4 b5 axb5 a6 bxa6 Bb7 axb7 Nc6'.split(' ')));
    render(<LocalGame />);
    const before = board.position;
    drop('b7', 'a8');
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(board.position).toBe(before);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('chọn quân phong cấp', () => {
    localStorage.setItem('co-vua:van-chung-may', JSON.stringify('a4 b5 axb5 a6 bxa6 Bb7 axb7 Nc6'.split(' ')));
    render(<LocalGame />);
    drop('b7', 'a8');
    fireEvent.click(screen.getByRole('button', { name: 'Mã' }));
    expect(screen.getByText('bxa8=N')).toBeTruthy();
  });
  it('tải lại trang vẫn giữ ván', () => {
    const first = render(<LocalGame />);
    drop('e2', 'e4');
    first.unmount();
    render(<LocalGame />);
    expect(text()).toBe('Lượt Đen');
  });
  it('ván mới hỏi lại trước khi xoá ván đang dở', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<LocalGame />);
    drop('e2', 'e4');
    fireEvent.click(screen.getByRole('button', { name: 'Ván mới' }));
    expect(text()).toBe('Lượt Đen');
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Ván mới' }));
    expect(text()).toBe('Lượt Trắng');
  });
});

const engine = (): Engine => ({
  bestMove: async () => ({ from: 'e7', to: 'e5' }),
  analyse: async (_moves, depth) => ({ depth, score: { cp: 0 }, best: null, lines: [] }),
  stop() {},
  close() {},
});
const loadBook = async () => new Map();
const openEval = () => render(<LocalGame createEngine={engine} loadBook={loadBook} />);

describe('đánh giá khi chơi chung máy', () => {
  it('không hiện thanh đánh giá hoặc bật chấm đầy đủ dù đã lưu thiết lập đó', () => {
    saveShowEval(localStorage, true);
    openEval();
    expect(screen.queryByRole('meter')).toBeNull();
    expect(screen.queryByRole('checkbox', { name: 'Hiện đánh giá' })).toBeNull();
  });
  it('ván kết thúc có Phân tích ván, mở tóm tắt rồi quay lại', async () => {
    localStorage.setItem('co-vua:van-chung-may', JSON.stringify('f3 e5 g4 Qh4#'.split(' ')));
    openEval();
    fireEvent.click(screen.getByRole('button', { name: 'Phân tích ván' }));
    expect(screen.getByRole('progressbar').textContent).toContain('Đang phân tích');
    fireEvent.click(screen.getByRole('button', { name: '← Về ván cờ' }));
    expect(screen.getByRole('button', { name: 'Phân tích ván' })).toBeTruthy();
  });
  it('ván đang chơi thì không có Phân tích ván', () => {
    openEval();
    expect(screen.queryByRole('button', { name: 'Phân tích ván' })).toBeNull();
  });
  it('chung máy: sang lượt Đen thì bàn quay về phía Đen, bật Ngồi đối diện thì bàn đứng yên', async () => {
    render(<LocalGame />);
    expect(board.boardOrientation).toBe('white');
    drop('e2', 'e4');
    await waitFor(() => expect(board.boardOrientation).toBe('black'));
    drop('e7', 'e5');
    await waitFor(() => expect(board.boardOrientation).toBe('white'));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ngồi đối diện' }));
    drop('g1', 'f3');
    await new Promise((done) => setTimeout(done, 800));
    expect(board.boardOrientation).toBe('white');
  });
});
