// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ABILITY_INFO, PRESETS, presetFor } from 'shared';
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

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const ready = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const preset = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
function setup() {
  preset('Cân bằng');
  ready('Xong, che lại');
  ready('Đen sẵn sàng');
  preset('Cân bằng');
  ready('Xong, che lại');
  ready('Bắt đầu ván');
}
const v2 = (moves: unknown[] = []) => JSON.stringify({ v: 2, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]), moves });

describe('WeirdLocal', () => {
  it('lắp hai bên, chuyền máy rồi bắt đầu ván', () => {
    render(<WeirdLocal />);
    expect((screen.getByRole('button', { name: 'Xong, che lại' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /^Tốt e2/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Bash Push' }));
    expect(screen.getByText('Đã lắp 7/8')).toBeTruthy(); // thiếu 1 nên không được bấm Xong
    expect((screen.getByRole('button', { name: 'Xong, che lại' }) as HTMLButtonElement).disabled).toBe(true);
    preset('Cân bằng');
    ready('Xong, che lại');
    expect(screen.getByText('Chuyền máy cho Đen')).toBeTruthy();
    ready('Đen sẵn sàng');
    expect(screen.getByText('Đối thủ mang')).toBeTruthy();
    preset('Cân bằng');
    ready('Xong, che lại');
    expect(screen.getByText('Chuyền máy cho Trắng')).toBeTruthy();
    ready('Bắt đầu ván');
    expect(text()).toBe('Lượt Trắng');
    move('e2', 'e4');
    expect(text()).toBe('Lượt Đen');
    expect(JSON.parse(localStorage.getItem(KEY)!).moves).toEqual([{ from: 'e2', to: 'e4' }]);
  });

  it('màn chuyền máy không lộ ability hay bàn cờ của bên vừa xong', () => {
    render(<WeirdLocal />);
    preset('Cân bằng');
    ready('Xong, che lại');
    expect(screen.getByText('Chuyền máy cho Đen')).toBeTruthy();
    for (const name of Object.values(presetFor('w', PRESETS[0])).flat().map((c) => ABILITY_INFO[c].name)) {
      expect(screen.queryByText(new RegExp(name))).toBeNull();
    }
    expect(screen.queryByRole('gridcell')).toBeNull();
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  it('Shield chặn đòn ăn: hiện trong nhật ký, quân ăn đứng yên', () => {
    localStorage.setItem(KEY, JSON.stringify({ v: 2, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[2]), moves: [] }));
    render(<WeirdLocal />);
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
    localStorage.setItem(KEY, v2([{ from: 'e2', to: 'e4' }]));
    render(<WeirdLocal />);
    expect(text()).toBe('Lượt Đen');
    fireEvent.click(screen.getByRole('button', { name: 'Đi lại' }));
    expect(text()).toBe('Lượt Trắng');
  });

  it('bản lưu cũ (v1) hoặc hỏng thì quay về màn lắp', () => {
    localStorage.setItem(KEY, JSON.stringify({ white: 'balanced', black: 'balanced', moves: [] }));
    const { unmount } = render(<WeirdLocal />);
    expect(screen.getByRole('button', { name: 'Xong, che lại' })).toBeTruthy();
    unmount();
    localStorage.setItem(KEY, v2([{ from: 'e2', to: 'e5' }]));
    render(<WeirdLocal />);
    expect(screen.getByRole('button', { name: 'Xong, che lại' })).toBeTruthy();
  });

  it('nước không hợp lệ bị bỏ qua', () => {
    render(<WeirdLocal />);
    setup();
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
