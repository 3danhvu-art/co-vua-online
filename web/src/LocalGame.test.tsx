// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChessboardOptions } from 'react-chessboard';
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

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('LocalGame', () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));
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
