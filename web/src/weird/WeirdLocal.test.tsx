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

  it('Shield chặn đòn ăn: hiện trong nhật ký, quân ăn đứng yên', () => {
    render(<WeirdLocal />);
    fireEvent.click(within(screen.getByRole('radiogroup', { name: 'Đen' })).getByRole('radio', { name: /Phòng thủ/ }));
    start();
    expect(square('c7').textContent).toContain('S');
    move('d2', 'd3');
    move('h7', 'h6');
    move('c1', 'd2');
    move('h6', 'h5');
    move('d2', 'a5');
    move('h5', 'h4');
    move('a5', 'c7');
    expect(screen.getByText('Shield của Tốt c7 chặn Tượng c1')).toBeTruthy();
    expect(square('c7').getAttribute('aria-label')).toContain('Tốt đen');
    expect(square('a5').getAttribute('aria-label')).toContain('Tượng trắng');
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
        const text = (e: never) => describeEvent(e)?.text;
    expect(describeEvent({ type: 'shield', piece: 'd7', by: 'e2', square: 'd5', against: 'capture' })).toEqual({
      side: 'b', kind: 'ability', text: 'Shield của Tốt d7 chặn Tốt e2',
    });
    expect(text({ type: 'ignore', piece: 'e2', target: 'd7', abilities: ['shield', 'zombie'] } as never)).toBe(
      'Break của Tốt e2 bỏ qua Shield, Zombie của Tốt d7',
    );
    expect(text({ type: 'boom', piece: 'c7', removed: ['b1', 'f1'] } as never)).toBe('Pawn Boom của Tốt c7 loại Mã b1, Tượng f1');
    expect(text({ type: 'zombie', piece: 'd2', square: 'd3' } as never)).toBe('Tốt d2 hiện lại thành Zombie ở d3');
    expect(text({ type: 'fear', piece: 'f7', affected: ['d1', 'g1'] } as never)).toBe('Fear Sacrifice của Tốt f7 làm Hậu d1, Mã g1 giảm tầm');
    expect(text({ type: 'boost', piece: 'e2', affected: ['b1', 'd2'] } as never)).toBe(
      'Pushing Confident của Tốt e2: Mã b1, Tốt d2 được +1 tầm',
    );
    expect(text({ type: 'push', piece: 'e2', target: 'd7', from: 'd6', to: 'd7' } as never)).toBe('Bash Push: Tốt e2 đẩy Tốt d7 về d7');
    expect(text({ type: 'crown', piece: 'b1', square: 'b1' } as never)).toBe('Struggle Round: Mã b1 lên làm Vua');
    expect(text({ type: 'pass', piece: 'a1' } as never)).toBe('Xe a1 bỏ nước đi thêm');
    expect(text({ type: 'move', piece: 'b1', from: 'b1', to: 'd2', kind: 'jump' } as never)).toBe('Mã b1 dùng Jump');
    expect(describeEvent({ type: 'move', piece: 'e2', from: 'e2', to: 'e4', kind: 'double' } as never)).toBeNull();
    expect(describeEvent({ type: 'promote', piece: 'a2', to: 'q' })?.text).toBe('Tốt a2 phong cấp thành Hậu');
  });
});
