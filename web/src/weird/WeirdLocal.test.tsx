// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { ChessboardOptions } from 'react-chessboard';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { describe as describeEvent, pieceName } from './events';
import WeirdLocal from './WeirdLocal';

let board: ChessboardOptions;
vi.mock('react-chessboard', () => ({
  Chessboard: ({ options }: { options: ChessboardOptions }) => {
    board = options;
    return null;
  },
}));

const KEY = 'co-vua:weird-chung-may';
const click = (square: string) => act(() => board.onSquareClick!({ square, piece: null }));
const move = (from: string, to: string) => {
  click(from);
  click(to);
};
const text = () => screen.getByRole('status').textContent;
const start = () => fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }));
const square = (sq: string) =>
  render(<>{board.squareRenderer!({ square: sq, piece: null, children: null as ReactNode })}</>).container;

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('WeirdLocal', () => {
  it('chọn bộ trang bị rồi bắt đầu ván', () => {
    render(<WeirdLocal />);
    fireEvent.change(screen.getByLabelText('Đen'), { target: { value: 'defense' } });
    start();
    expect(text()).toBe('Lượt Trắng');
    expect(screen.getByText(/Trắng: Cân bằng · Đen: Phòng thủ/)).toBeTruthy();
    move('e2', 'e4');
    expect(text()).toBe('Lượt Đen');
    expect(JSON.parse(localStorage.getItem(KEY)!).moves).toEqual([{ from: 'e2', to: 'e4' }]);
  });

  it('đòn ăn bị Chặn hiện trong nhật ký và dấu Chặn biến mất', () => {
    render(<WeirdLocal />);
    start();
    expect(square('d7').textContent).toContain('C');
    move('e2', 'e4');
    move('d7', 'd5');
    move('e4', 'd5');
    expect(text()).toBe('Lượt Đen');
    expect(board.position).toMatchObject({ e4: { pieceType: 'wP' }, d5: { pieceType: 'bP' } });
    expect(screen.getByText(/Tốt d7 chặn đòn ăn của Tốt e2/)).toBeTruthy();
    expect(square('d5').textContent).not.toContain('C');
  });

  it('khôi phục ván đã lưu và đi lại được', () => {
    localStorage.setItem(KEY, JSON.stringify({ white: 'attack', black: 'balanced', moves: [{ from: 'e2', to: 'e4' }] }));
    render(<WeirdLocal />);
    expect(text()).toBe('Lượt Đen');
    fireEvent.click(screen.getByRole('button', { name: 'Đi lại' }));
    expect(text()).toBe('Lượt Trắng');
  });

  it('dữ liệu hỏng thì quay về màn chọn', () => {
    localStorage.setItem(KEY, JSON.stringify({ white: 'attack', black: 'balanced', moves: [{ from: 'e2', to: 'e5' }] }));
    render(<WeirdLocal />);
    expect(screen.getByRole('button', { name: 'Bắt đầu' })).toBeTruthy();
  });

  it('nước không hợp lệ bị bỏ qua', () => {
    render(<WeirdLocal />);
    start();
    move('e2', 'e5');
    expect(text()).toBe('Lượt Trắng');
  });
});

describe('nhật ký sự kiện', () => {
  it('gọi tên quân theo ô xuất phát', () => {
    expect(pieceName('g1')).toBe('Mã g1');
    expect(pieceName('e7')).toBe('Tốt e7');
    expect(pieceName('d8')).toBe('Hậu d8');
  });
  it('mô tả từng loại sự kiện', () => {
    expect(describeEvent({ type: 'move', piece: 'e2', from: 'e2', to: 'e4', kind: 'normal' } as never)).toBeNull();
    expect(describeEvent({ type: 'drag', source: 'c7', removed: ['b1', 'f1'] })).toEqual({
      side: 'b', kind: 'ability', text: 'Tốt c7 kéo theo Mã b1, Tượng f1',
    });
    expect(describeEvent({ type: 'block', piece: 'e2', target: 'd7', square: 'd5' })?.side).toBe('b');
    expect(describeEvent({ type: 'slow', piece: 'd1', source: 'c7', turns: 4 })?.text).toBe('Hậu d1 bị Làm chậm 4 lần đi');
    expect(describeEvent({ type: 'promote', piece: 'a2', to: 'q' })?.text).toBe('Tốt a2 phong cấp thành Hậu');
  });
});
