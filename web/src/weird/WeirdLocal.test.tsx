// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { LEGACY_ABILITY_CODES, ABILITY_INFO, DECK_PRESETS, newWeirdGame, PRESETS, presetFor } from 'shared';
import { seedWith } from './cards.test-utils';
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

beforeAll(() => {
  // jsdom chưa có showModal/close cho <dialog>.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const ready = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const preset = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
function setup() {
  preset('Cân bằng');
  ready('Tiếp: chọn bộ bài');
  ready('Xong, che lại');
  ready('Đen sẵn sàng');
  preset('Cân bằng');
  ready('Tiếp: chọn bộ bài');
  ready('Xong, che lại');
  ready('Bắt đầu ván');
}
/** Ván có bài: bấm "Tôi là …, sẵn sàng" trên màn chuyền máy. */
const handOff = () => fireEvent.click(screen.getByRole('button', { name: /^Tôi là (Trắng|Đen), sẵn sàng$/ }));
const v2 = (moves: unknown[] = []) => JSON.stringify({ v: 2, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]), moves });
/** Trắng bộ Cân bằng, Đen bộ Phòng thủ (c7 Shield, e7 Pawn Boom). */
const vsDefense = (moves: unknown[] = []) =>
  JSON.stringify({ v: 2, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[2]), moves });
const saved = () => JSON.parse(localStorage.getItem(KEY)!);
const badges = (sq: string) => square(sq).querySelectorAll('.wc-badge').length;
const NAMES = LEGACY_ABILITY_CODES.map((c) => ABILITY_INFO[c].name);

/**
 * Tên ability xuất hiện ở đâu đó trên trang (chữ, aria-label, title), trừ hai danh sách tên và bảng ký hiệu 11 ability;
 * cộng huy hiệu trên quân đối thủ của bên đang đi (huy hiệu phe mình luôn hiện, luật 2026-12-12).
 */
function leaks(): string[] {
  const body = document.body.cloneNode(true) as HTMLElement;
  body.querySelectorAll('[data-ability-names], [data-ability-legend]').forEach((el) => el.remove());
  const texts = [body.textContent ?? ''];
  body.querySelectorAll('[aria-label], [title]').forEach((el) => {
    texts.push(el.getAttribute('aria-label') ?? '', el.getAttribute('title') ?? '');
  });
  const found = NAMES.filter((name) => texts.some((t) => t.includes(name)));
  const opp = /Trắng/.test(screen.getByRole('status').textContent ?? '') ? 'b' : 'w';
  if (body.querySelector(`.wc-side-${opp} .wc-badge`)) found.push('.wc-badge');
  return found;
}

describe('WeirdLocal', () => {
  it('lắp hai bên, chuyền máy rồi bắt đầu ván', () => {
    render(<WeirdLocal />);
    expect((screen.getByRole('button', { name: 'Tiếp: chọn bộ bài' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /^Tốt e2/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Bash Push' }));
    expect(screen.getByText('Đã lắp 7/8')).toBeTruthy(); // thiếu 1 nên không được bấm Tiếp
    expect((screen.getByRole('button', { name: 'Tiếp: chọn bộ bài' }) as HTMLButtonElement).disabled).toBe(true);
    preset('Cân bằng');
    ready('Tiếp: chọn bộ bài');
    expect(screen.getByText('Chọn bộ bài cho Trắng')).toBeTruthy();
    ready('Bộ mẫu: Mưu mẹo');
    ready('Xong, che lại');
    expect(screen.getByText('Chuyền máy cho Đen')).toBeTruthy();
    ready('Đen sẵn sàng');
    expect(screen.getByText('Đối thủ mang')).toBeTruthy();
    preset('Cân bằng');
    ready('Tiếp: chọn bộ bài');
    expect(screen.getByText('Chọn bộ bài cho Đen')).toBeTruthy();
    // Đen thấy danh sách 20 lá của Trắng (spec 2.1).
    expect(screen.getByRole('region', { name: 'Bộ bài đối thủ' }).textContent).toContain('Sương Mù ×2');
    ready('Bộ mẫu: Cân bằng');
    ready('Xong, che lại');
    expect(screen.getByText('Chuyền máy cho Trắng')).toBeTruthy();
    // Trắng thấy danh sách 20 lá của Đen trước khi vào ván (spec 2.1).
    expect(screen.getByRole('region', { name: 'Bộ bài đối thủ' }).textContent).toContain('Phục Sinh ×2');
    // Mỗi bên lưu bộ riêng: Đen bấm Xong không ghi đè bộ của Trắng.
    expect(JSON.parse(localStorage.getItem('weird.deck.v1.w')!)).toEqual(DECK_PRESETS[1].deck);
    expect(JSON.parse(localStorage.getItem('weird.deck.v1.b')!)).toEqual(DECK_PRESETS[0].deck);
    ready('Bắt đầu ván');
    expect(text()).toBe('Lượt Trắng');
    expect(saved().decks).toEqual({ w: DECK_PRESETS[1].deck, b: DECK_PRESETS[0].deck });
    // Vào ván với 3 lá mỗi bên.
    expect(screen.getByLabelText('Bài trên tay').querySelectorAll('.wc-card')).toHaveLength(3);
    move('e2', 'e4');
    expect(screen.queryByRole('gridcell')).toBeNull(); // màn chuyền máy
    handOff();
    expect(text()).toBe('Lượt Đen');
    expect(screen.getByLabelText('Bài trên tay').querySelectorAll('.wc-card')).toHaveLength(3);
    expect(JSON.parse(localStorage.getItem(KEY)!).moves).toEqual([{ from: 'e2', to: 'e4' }]);
  });

  it('màn chuyền máy không lộ ability hay bàn cờ của bên vừa xong', () => {
    render(<WeirdLocal />);
    preset('Cân bằng');
    ready('Tiếp: chọn bộ bài');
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
    expect(badges('c7')).toBe(0);
    move('d2', 'd3');
    move('h7', 'h6');
    move('c1', 'd2');
    move('h6', 'h5');
    move('d2', 'a5');
    move('h5', 'h4');
    move('a5', 'c7');
    expect(screen.getByText('Shield của Tốt c7 chặn Tượng c1')).toBeTruthy();
    expect(screen.getByText('Shield chặn đòn ăn, bên tấn công mất lượt.')).toBeTruthy();
    expect(square('c7').getAttribute('aria-label')).toContain('Tốt đen');
    expect(square('a5').getAttribute('aria-label')).toContain('Tượng trắng');
    expect(badges('c7')).toBe(1); // Shield đã lộ cho cả hai bên
    expect(square('c7').dataset.fx).toBeUndefined();
    expect(square('c7').querySelector('.wcb-piece.slide')).toBeNull();
    const black = screen.getByRole('list', { name: 'Ability của Đen' });
    expect(within(black).getByText('Shield (đã lộ)')).toBeTruthy();
    expect(within(black).getByText('Zombie')).toBeTruthy();
    click('c7');
    const panel = within(document.querySelector<HTMLElement>('.wcm-piece')!);
    expect(panel.getByText('Shield')).toBeTruthy();
    expect(panel.getByText('Đã lộ')).toBeTruthy();
  });

  it('chỉ hiện kỹ năng chưa lộ khi chọn quân của bên đang đi', () => {
    localStorage.setItem(KEY, vsDefense());
    render(<WeirdLocal />);
    expect(leaks()).toEqual([]);
    expect(screen.getByRole('list', { name: 'Ability của Trắng' }).querySelectorAll('li')).toHaveLength(8);
    expect(screen.getByRole('list', { name: 'Ability của Đen' }).querySelectorAll('li')).toHaveLength(8);
    click('c7'); // Tốt mang Shield của Đen
    expect(screen.getByText(/Chưa lộ kỹ năng/)).toBeTruthy();
    expect(screen.queryByText(/Không có ability/)).toBeNull();
    expect(leaks()).toEqual([]);
    click('e2');
    const panel = within(document.querySelector<HTMLElement>('.wcm-piece')!);
    expect(panel.getByText('Tốt e2')).toBeTruthy();
    expect(panel.getByText('Bash Push')).toBeTruthy();
    expect(panel.getByText('Chưa lộ')).toBeTruthy();
    click('a2');
    expect(panel.getByText(/Không có kỹ năng/)).toBeTruthy();
    expect(leaks()).toEqual([]);
  });

  it('bảng ký hiệu 11 ability vẫn có trên màn chơi (thu gọn)', () => {
    localStorage.setItem(KEY, v2());
    render(<WeirdLocal />);
    const legend = document.querySelector('[data-ability-legend]')!;
    expect(legend.tagName).toBe('DETAILS');
    expect(legend.hasAttribute('open')).toBe(false);
    for (const name of NAMES) expect(legend.textContent).toContain(name);
  });

  it('bên đang đi thấy ô chỉ đến được bằng ability của chính quân mình, không thấy gì của đối thủ', () => {
    // Trắng: Jump ở Xe a1 (bộ Cân bằng, đổi Force Castle sang Xe h1, bỏ Jump của Mã b1).
    const { b1: _b1, ...rest } = presetFor('w', PRESETS[0]);
    const white = { ...rest, a1: ['jump'], h1: ['castle'] };
    localStorage.setItem(KEY, JSON.stringify({ v: 2, white, black: presetFor('b', PRESETS[2]), moves: [] }));
    render(<WeirdLocal />);
    click('a1');
    for (const sq of ['a3', 'a4', 'a5', 'a6', 'a7']) expect(square(sq).className).toContain('abt');
    expect(badges('a1')).toBe(1); // huy hiệu Jump của mình, mờ vì chưa lộ
    expect(leaks()).toEqual(['Jump']);
    click('c7'); // quân Đen mang Shield ẩn: không có ô đi, không dấu ability
    const marked = screen.getAllByRole('gridcell').filter((c) => /\b(tgt|cap|abt)\b/.test(c.className));
    expect(marked).toHaveLength(0);
    expect(leaks()).toEqual([]);
  });

  it('luật 2026-12-12: bên đang đi luôn thấy ability của mình (mờ khi chưa lộ), không thấy của đối thủ', () => {
    localStorage.setItem(KEY, v2());
    render(<WeirdLocal />);
    expect(screen.queryByRole('button', { name: 'Bộ đồ của tôi' })).toBeNull();
    expect(badges('c2')).toBe(1);
    expect(badges('a1')).toBe(1);
    expect(square('c2').querySelector('.wc-badge')!.className).toContain('is-hidden');
    expect(badges('c7')).toBe(0); // của Đen vẫn ẩn
    move('e2', 'e4');
    expect(text()).toBe('Lượt Đen');
    expect(badges('c2')).toBe(0); // đổi lượt: Trắng thành đối thủ
    expect(badges('c7')).toBe(1);
  });

  it('nước ăn bị cấm: hiện cảnh báo, không đổi danh sách nước', () => {
    const moves = [
      { from: 'a2', to: 'a3' }, { from: 'e7', to: 'e5' },
      { from: 'a3', to: 'a4' }, { from: 'd8', to: 'h4' },
      { from: 'a4', to: 'a5' }, { from: 'e5', to: 'e4' },
      { from: 'h2', to: 'h3' }, { from: 'e4', to: 'e3' },
    ];
    localStorage.setItem(KEY, vsDefense(moves));
    render(<WeirdLocal />);
    move('d2', 'e3'); // Pawn Boom ở e3 sẽ loại f2, Hậu h4 chiếu Vua
    const dialog = screen.getByRole('dialog', { name: 'Không thể ăn' });
    expect(within(dialog).getByText('Không thể ăn: hiệu ứng của quân này sẽ làm lộ Vua của bạn.')).toBeTruthy();
    expect(saved().moves).toEqual(moves);
    expect(text()).toBe('Lượt Trắng');
    expect(leaks()).toEqual([]);
  });

  it('Force Castle: Xe được đi thêm hoặc bỏ nước, rồi mới tới Đen', () => {
    localStorage.setItem(KEY, v2([
      { from: 'b1', to: 'c3' }, { from: 'h7', to: 'h6' },
      { from: 'd2', to: 'd3' }, { from: 'h6', to: 'h5' },
      { from: 'c1', to: 'e3' }, { from: 'h5', to: 'h4' },
      { from: 'd1', to: 'd2' }, { from: 'g7', to: 'g6' },
    ]));
    render(<WeirdLocal />);
    expect(screen.queryByRole('button', { name: 'Bỏ nước đi thêm' })).toBeNull();
    click('e1');
    fireEvent.contextMenu(square('c1')); // chuột phải = Force Castle
    expect(saved().moves.at(-1)).toEqual({ from: 'e1', to: 'c1', via: 'forceCastle' });
    expect(text()).toBe('Lượt Trắng');
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ nước đi thêm' }));
    expect(saved().moves.at(-1)).toEqual({ from: 'd1', to: 'd1' });
    expect(text()).toBe('Lượt Đen');
    expect(screen.queryByRole('button', { name: 'Bỏ nước đi thêm' })).toBeNull();
    expect(within(screen.getByRole('list', { name: 'Ability của Trắng' })).getByText('Force Castle (đã lộ)')).toBeTruthy();
  });

  it('ô vừa ăn vừa Bash Push được: chuột trái là ăn thường', () => {
    localStorage.setItem(KEY, v2([{ from: 'e2', to: 'e4' }, { from: 'd7', to: 'd5' }]));
    render(<WeirdLocal />);
    move('e4', 'd5');
    expect(screen.queryByRole('dialog', { name: 'Chọn cách đi' })).toBeNull();
    expect(saved().moves.at(-1)).toEqual({ from: 'e4', to: 'd5', via: 'normal' });
    expect(square('d5').getAttribute('aria-label')).toContain('Tốt trắng');
  });

  it('chỉ phát chuyển động khi có nước mới và giữ nguyên lưới khi ăn quân', () => {
    localStorage.setItem(KEY, v2([{ from: 'e2', to: 'e4' }, { from: 'd7', to: 'd5' }]));
    render(<WeirdLocal />);
    const grid = screen.getByRole('grid', { name: 'Bàn cờ Weird' });
    expect(square('d5').dataset.fx).toBeUndefined();
    expect(grid.querySelector('.slide')).toBeNull();

    move('e4', 'd5');
    const movingPiece = square('d5').querySelector('.wcb-piece.slide');
    expect(movingPiece).not.toBeNull();
    expect(square('d5').dataset.fx).toBe('capture');
    expect(grid.querySelector('.wcb-burst, .wcb-sq.hit')).toBeNull();
    click('h7');
    expect(screen.getByRole('grid', { name: 'Bàn cờ Weird' })).toBe(grid);
    expect(square('d5').querySelector('.wcb-piece.slide')).toBe(movingPiece);

    ready('Đi lại');
    expect(square('d5').dataset.fx).toBeUndefined();
    expect(grid.querySelector('.slide')).toBeNull();
    move('e4', 'd5');
    expect(square('d5').dataset.fx).toBe('capture');
  });

  it('chuột phải vào ô đích là dùng ability (Bash Push), không hỏi', () => {
    localStorage.setItem(KEY, v2([{ from: 'e2', to: 'e4' }, { from: 'd7', to: 'd5' }]));
    render(<WeirdLocal />);
    click('e4');
    fireEvent.contextMenu(square('d5'));
    expect(screen.queryByRole('dialog', { name: 'Chọn cách đi' })).toBeNull();
    expect(saved().moves.at(-1)).toEqual({ from: 'e4', to: 'd5', via: 'bash' });
    expect(square('c6').getAttribute('aria-label')).toContain('Tốt đen'); // đẩy theo hướng bước chéo
    expect(text()).toBe('Lượt Đen');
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
    expect(screen.getByRole('button', { name: 'Tiếp: chọn bộ bài' })).toBeTruthy();
    unmount();
    localStorage.setItem(KEY, v2([{ from: 'e2', to: 'e5' }]));
    render(<WeirdLocal />);
    expect(screen.getByRole('button', { name: 'Tiếp: chọn bộ bài' })).toBeTruthy();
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
    expect(describeEvent({ type: 'pass', piece: 'a1' }, undefined, undefined, true)?.text).toBe('Xe a1 bỏ nước đi thêm');
    expect(text({ type: 'move', piece: 'b1', from: 'b1', to: 'd2', kind: 'jump' } as never)).toBe('Mã b1 dùng Jump');
    expect(text({ type: 'move', piece: 'e1', from: 'e1', to: 'g1', kind: 'forceCastle' } as never)).toBe('Xe h1 dùng Force Castle');
    expect(text({ type: 'move', piece: 'e8', from: 'e8', to: 'c8', kind: 'forceCastle' } as never)).toBe('Xe a8 dùng Force Castle');
    expect(text({ type: 'move', piece: 'e2', from: 'e2', to: 'e5', kind: 'boost' } as never)).toBe('Tốt e2 đi nâng cao (Pushing Confident)');
    expect(text({ type: 'boom', piece: 'c7', removed: [] } as never)).toBe('Pawn Boom của Tốt c7 nổ nhưng không loại được quân nào');
    expect(describeEvent({ type: 'move', piece: 'e2', from: 'e2', to: 'e4', kind: 'double' } as never)).toBeNull();
    expect(describeEvent({ type: 'promote', piece: 'a2', to: 'q' })?.text).toBe('Tốt a2 phong cấp thành Hậu');
  });
  it('hết ván thì ô vua của bên ở dưới có điểm móc kết quả cho skin', () => {
    const fool = [{ from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' }, { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' }];
    localStorage.setItem(KEY, v2(fool));
    render(<WeirdLocal />);
    expect(square('e1').dataset.fx).toContain('result-lose');
  });
});

describe('WeirdLocal thời tiết', () => {
  it('ván mới lưu v3 có seed và hiện bảng thời tiết', () => {
    render(<WeirdLocal />);
    setup();
    expect(saved().v).toBe(3);
    expect(typeof saved().seed).toBe('number');
    expect(screen.getByText(/^(Kỷ Băng Hà|Dung Nham|Thảm Hoạ)$/)).toBeTruthy();
  });

  it('bản lưu v2 vẫn mở và không có bảng thời tiết', () => {
    localStorage.setItem(KEY, v2([{ from: 'e2', to: 'e4' }]));
    render(<WeirdLocal />);
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByText(/^(Kỷ Băng Hà|Dung Nham|Thảm Hoạ)$/)).toBeNull();
  });

  it('ghi nhật ký thời tiết theo bên đến lượt', () => {
    expect(describeEvent({ type: 'wave', phase: 'start', kind: 'lava' }, undefined, 'b')).toEqual({ side: 'b', text: 'Bắt đầu đợt Dung Nham', kind: 'ability' });
    expect(describeEvent({ type: 'skill', skill: 'rock', squares: ['a3', 'b4'] }, undefined, 'w')?.text).toBe('Đá Lửa: a3, b4');
    expect(describeEvent({ type: 'fell', piece: 'e1', square: 'e3' })?.side).toBe('w');
    // Vua phong qua Struggle Round mang id Mã b1: pass không có nước thêm của Xe là bỏ lượt vì thời tiết.
    expect(describeEvent({ type: 'pass', piece: 'b1' })?.text).toBe('Mã b1 bỏ lượt (bị khống chế)');
    expect(describeEvent({ type: 'pass', piece: 'e1' })?.text).toBe('Vua e1 bỏ lượt (bị khống chế)');
  });
});

describe('WeirdLocal thẻ bài', () => {
  const DECKS = { w: DECK_PRESETS[0].deck, b: DECK_PRESETS[0].deck };
  const TRICK = { w: DECK_PRESETS[1].deck, b: DECK_PRESETS[0].deck };
  /** Bản lưu v3 có bài (dựng thẳng, chưa có màn chọn bộ). */
  const withCards = (seed: number, decks: object, moves: unknown[] = []) =>
    JSON.stringify({ v: 3, cardRules: 2, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]), seed, decks, moves });
  const hand = () => [...screen.getByLabelText('Bài trên tay').querySelectorAll<HTMLButtonElement>('.wc-card')];
  const card = (name: string) => screen.getAllByRole('button', { name })[0] as HTMLButtonElement;

  it('bấm Phục Sinh: gắn dấu 2 lượt, vẫn lượt Trắng, lá còn lại mờ với lý do "Đã đánh 1 lá lượt này"', () => {
    const seed = seedWith(['revive', 'stun']);
    localStorage.setItem(KEY, withCards(seed, DECKS));
    render(<WeirdLocal />);
    const index = hand().findIndex((c) => c.dataset.card === 'revive');
    fireEvent.keyDown(card('Phục Sinh'), { key: ' ' });
    expect(square('e2').className).toContain('cap');
    click('e2');
    expect(text()).toBe('Lượt Trắng');
    expect(saved().moves).toEqual([{ card: 'revive', hand: index, targets: ['e2'] }]);
    expect(hand()).toHaveLength(2); // lá Phục Sinh rời tay
    expect(square('e2').getAttribute('aria-label')).toContain('Phục Sinh 2 lượt');
    expect(screen.getByText('Bộ còn 17')).toBeTruthy();
    expect(screen.getByText('Đã đánh 1/10')).toBeTruthy();
    expect(hand().every((c) => c.dataset.blocked === 'true' && c.title === 'Đã đánh 1 lá lượt này')).toBe(true);
    move('e2', 'e4'); // vẫn đi được nước của lượt
    handOff();
    expect(text()).toBe('Lượt Đen');
  });

  it('bấm Choáng → ô quân địch sáng → bấm g8 → sang lượt Đen, g8 có nhãn choáng', () => {
    localStorage.setItem(KEY, withCards(seedWith(['revive', 'stun']), DECKS));
    render(<WeirdLocal />);
    fireEvent.keyDown(card('Choáng'), { key: ' ' });
    expect(screen.getByText('Choáng: chọn mục tiêu hoặc nhấn Esc để huỷ.')).toBeTruthy();
    expect(square('g8').className).toContain('cap');
    expect(square('e2').className).not.toContain('cap'); // quân mình không nhắm được
    click('g8');
    handOff();
    expect(text()).toBe('Lượt Đen');
    expect(square('g8').getAttribute('aria-label')).toContain('choáng');
    expect(saved().moves).toEqual([expect.objectContaining({ card: 'stun', targets: ['g8'] })]);
  });

  it('phím cách lần nữa hoặc Esc huỷ chọn mục tiêu', () => {
    localStorage.setItem(KEY, withCards(seedWith(['stun']), DECKS));
    render(<WeirdLocal />);
    fireEvent.keyDown(card('Choáng'), { key: ' ' });
    expect(square('g8').className).toContain('cap');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(square('g8').className).not.toContain('cap');
    fireEvent.keyDown(card('Choáng'), { key: ' ' });
    fireEvent.keyDown(card('Choáng'), { key: ' ' });
    expect(square('g8').className).not.toContain('cap');
    expect(saved().moves).toEqual([]);
  });

  it('Đi lại ngay sau Phục Sinh: lá trở lại tay, vẫn lượt Trắng', () => {
    localStorage.setItem(KEY, withCards(seedWith(['revive']), DECKS));
    render(<WeirdLocal />);
    const before = hand().map((c) => c.dataset.card);
    move('e2', 'e4');
    handOff();
    move('e7', 'e5');
    handOff();
    fireEvent.keyDown(card('Phục Sinh'), { key: ' ' });
    click('d2');
    expect(saved().moves).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: /Đi lại/ }));
    expect(saved().moves).toEqual([{ from: 'e2', to: 'e4' }, { from: 'e7', to: 'e5' }]);
    expect(text()).toBe('Lượt Trắng');
    expect(hand().map((c) => c.dataset.card)).toEqual(before);
    expect(screen.getByText('Bộ còn 17')).toBeTruthy();
    expect(screen.getByText('Đã đánh 0/10')).toBeTruthy();
  });

  it('bản lưu cũ chỉ có moves vẫn mở và đi tiếp được', () => {
    localStorage.setItem(KEY, JSON.stringify({ v: 3, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]), seed: 5, moves: [{ from: 'e2', to: 'e4' }] }));
    render(<WeirdLocal />);
    expect(text()).toBe('Lượt Đen');
    expect(screen.queryByLabelText('Bài trên tay')).toBeNull(); // ván không bài
    move('e7', 'e5');
    expect(saved().moves).toEqual([{ from: 'e2', to: 'e4' }, { from: 'e7', to: 'e5' }]);
    expect(saved().decks).toBeUndefined();
  });

  it('tải lại trang giữa Sương Mù: dựng lại đúng vùng sương', () => {
    const seed = seedWith(['fog'], TRICK);
    const index = newWeirdGame({ w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) }, { seed, decks: TRICK }).cards!.w.hand.indexOf('fog');
    localStorage.setItem(KEY, withCards(seed, TRICK, [{ card: 'fog', hand: index }]));
    render(<WeirdLocal />);
    expect(text()).toBe('Lượt Đen');
    // Đen nhìn: 4 hàng của Trắng phủ sương dày, quân Trắng trong sương không thấy.
    expect(square('e2').getAttribute('aria-label')).toContain('sương dày');
    expect(square('e2').getAttribute('aria-label')).not.toContain('Tốt trắng');
    expect(square('e7').getAttribute('aria-label')).toContain('Tốt đen');
    expect(square('e7').getAttribute('aria-label')).not.toContain('sương');
    move('e7', 'e5');
    handOff();
    // Trắng (chủ sương) thấy sương mỏng và quân của mình.
    expect(square('e2').getAttribute('aria-label')).toContain('sương mù');
    expect(square('e2').getAttribute('aria-label')).toContain('Tốt trắng');
  });

  it('Trợ Quân: chọn loại quân rồi ô, đi nước giả toàn bàn; đối thủ thấy Tốt, chủ thấy loại thật và bóng giả', async () => {
    localStorage.setItem(KEY, withCards(seedWith(['reinforce']), DECKS));
    render(<WeirdLocal />);
    fireEvent.keyDown(card('Trợ Quân'), { key: ' ' });
    expect(square('e3').className).not.toContain('tgt'); // chưa chọn loại
    fireEvent.click(screen.getByRole('button', { name: 'Mã (chờ 3 lượt)' }));
    expect(square('e3').className).toContain('tgt');
    expect(square('e4').className).not.toContain('tgt'); // ngoài 3 hàng phía mình
    click('e3');
    // Đặt Trợ Quân xong vào ngay pha đi giả toàn bàn (lượt 1).
    expect(text()).toBe('Lượt Trắng');
    expect(screen.getByText('Trợ Quân: đi một nước giả')).toBeTruthy();
    move('d2', 'd4');
    expect(saved().moves.at(-1)).toEqual({ ghost: { from: 'd2', to: 'd4' } });
    // The saved move precedes the outgoing owner-only animation.
    fireEvent.click(await screen.findByRole('button', { name: 'Tôi là Đen, sẵn sàng' }));
    expect(text()).toBe('Lượt Đen');
    expect(saved().moves).toEqual(expect.arrayContaining([expect.objectContaining({ card: 'reinforce', targets: ['e3'], piece: 'n' })]));
    expect(square('e3').getAttribute('aria-label')).toContain('Tốt trắng');
    move('e7', 'e5');
    handOff();
    expect(square('e3').getAttribute('aria-label')).toContain('Mã trắng');
    expect(square('e3').getAttribute('aria-label')).toContain('Trợ Quân chờ');
    // Chủ thấy quân thật ở d2 và bóng giả mờ (đúng loại) ở ô giả d4.
    expect(square('d2').getAttribute('aria-label')).toContain('Tốt trắng');
    expect(square('d4').querySelector('.wcb-piece.ghost img')).toBeTruthy();
    expect(square('d4').getAttribute('aria-label')).toContain('bóng giả của Tốt trắng');
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ nước giả' }));
    expect(saved().moves.at(-1)).toEqual({ ghost: null });
    handOff();
    expect(text()).toBe('Lượt Đen');
  });
});
