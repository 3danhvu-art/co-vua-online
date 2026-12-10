// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { describe as describeEvent, pieceName } from './events';
import WeirdLocal from './WeirdLocal';

const KEY = 'co-vua:weird-chung-may';
const square = (sq: string) => screen.getByRole('gridcell', { name: new RegExp(`^${sq}\\b`) });
const click = (sq: string) => fireEvent.click(square(sq));
const move = (from: string, to: string) => {
  click(from);
  click(to);
};
const text = () => screen.getByRole('status').textContent;
const start = () => fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }));

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('WeirdLocal', () => {
  it('chọn bộ trang bị rồi bắt đầu ván', () => {
    render(<WeirdLocal />);
    fireEvent.click(screen.getByText('Tùy chọn bộ quân'));
    fireEvent.click(within(screen.getByRole('radiogroup', { name: 'Đen' })).getByRole('radio', { name: /Phòng thủ/ }));
    start();
    expect(text()).toBe('Lượt Trắng');
    const sides = screen.getByRole('list', { name: 'Hai bên' }).textContent;
    expect(sides).toContain('Trắng Cân bằng');
    expect(sides).toContain('Đen Phòng thủ');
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
    expect(square('e4').getAttribute('aria-label')).toContain('Tốt trắng');
    expect(square('d5').getAttribute('aria-label')).toContain('Tốt đen');
    expect(screen.getByText('Bên tấn công bị Chặn và mất lượt.')).toBeTruthy();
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
