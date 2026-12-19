// @vitest-environment jsdom
/** Giao diện tối thiểu cho kỹ năng luật mới (ruleset 4): Ban Phước, quân đang nghỉ, hàng chờ Con Bạc, Dịch Chuyển. */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { type AbilityCode, type Color, parseSquare, returnSquares, nameOf, weirdFromFen, type WeirdState } from 'shared';
import { vietnamese as t } from '../i18n/locale';
import WeirdBoard from './WeirdBoard';
import { describe as describeEvent } from './events';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});
afterEach(cleanup);

/** Thế cờ FEN ruleset 4; abilities: ô → kỹ năng. */
function v4(fen: string, abilities: Record<string, AbilityCode[]> = {}): WeirdState {
  const base = weirdFromFen(fen);
  const board = base.board.map((p, i) => (p && abilities[nameOf(i)] ? { ...p, abilities: abilities[nameOf(i)] } : p));
  return { ...base, board, ruleset: 4 };
}
const sq = (name: string) => screen.getByRole('gridcell', { name: new RegExp(`^${name}(,|$)`) });
const mount = (state: WeirdState, own: Color, extra: Partial<React.ComponentProps<typeof WeirdBoard>> = {}) =>
  render(<WeirdBoard state={state} orientation={own === 'w' ? 'white' : 'black'} enabled ownSide={own} onMove={() => {}} {...extra} />);

describe.each(['w', 'b'] as const)('giao diện luật mới • phe %s', (me) => {
  // Trắng ở dưới; với phe Đen đảo hàng bằng FEN gương.
  const fen = (white: string) => (me === 'w' ? white : mirror(white));
  const c = (s: string) => (me === 'w' ? s : s[0] + (9 - Number(s[1])));
  function mirror(s: string): string {
    const [board, turn, rights, ep, half, full] = s.split(' ');
    const flip = (v: string) => (v === v.toLowerCase() ? v.toUpperCase() : v.toLowerCase());
    const rev = board.split('/').reverse().join('/').replace(/[a-z]/gi, flip);
    const r = [...rights].map((x) => (/[a-z]/i.test(x) ? flip(x) : x)).join('');
    return [rev, turn === 'w' ? 'b' : 'w', r, ep === '-' ? '-' : ep[0] + (9 - Number(ep[1])), half, full].join(' ');
  }

  it('chọn quân có Ban Phước thì có nút, bấm gửi { bless }', () => {
    const onBless = vi.fn();
    mount(v4(fen('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), { [c('e2')]: ['bless'] }), me, { onBless });
    expect(screen.queryByRole('button', { name: 'Ban Phước' })).toBeNull();
    fireEvent.click(sq(c('e2')));
    fireEvent.click(screen.getByRole('button', { name: 'Ban Phước' }));
    expect(onBless).toHaveBeenCalledWith({ bless: c('e2') });
  });

  it('chọn quân Ban Phước mà màn không nhận onBless thì không có nút', () => {
    mount(v4(fen('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), { [c('e2')]: ['bless'] }), me);
    fireEvent.click(sq(c('e2')));
    expect(screen.queryByRole('button', { name: 'Ban Phước' })).toBeNull();
  });

  // Vua f7 bị nhốt, Mã f6 bị ghim; Tốt g6 mang Khiên chỉ đi được g7 (chiếu hết) bằng cách tự phá Khiên.
  const sacrifice = () => {
    const s = v4(fen('r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1'), { [c('g6')]: ['shield'] });
    return { ...s, board: s.board.map((p) => (p?.id === c('g6') ? { ...p, shown: ['shield' as const] } : p)) };
  };

  it('tự phá Khiên (C12): chọn quân mang Khiên thì có nút, bấm gửi nước breakOwnShield', () => {
    const onMove = vi.fn();
    mount(sacrifice(), me, { onMove });
    const label = `Tự phá Khiên: ${c('g6')}→${c('g7')}`;
    expect(screen.queryByRole('button', { name: label })).toBeNull();
    fireEvent.click(sq(c('g6')));
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(onMove).toHaveBeenCalledWith({ from: c('g6'), to: c('g7'), via: 'normal', breakOwnShield: true });
  });

  it('tự phá Khiên: không phải lượt mình hoặc bàn bị khoá thì không có nút', () => {
    const label = `Tự phá Khiên: ${c('g6')}→${c('g7')}`;
    mount(sacrifice(), me === 'w' ? 'b' : 'w');
    fireEvent.click(sq(c('g6')));
    expect(screen.queryByRole('button', { name: label })).toBeNull();
    cleanup();
    mount(sacrifice(), me, { enabled: false });
    fireEvent.click(sq(c('g6')));
    expect(screen.queryByRole('button', { name: label })).toBeNull();
  });

  it('quân không có Ban Phước hoặc đã dùng thì không có nút', () => {
    const state = v4(fen('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), { [c('e2')]: ['bless'], [c('e1')]: ['jump'] });
    const spent = { ...state, board: state.board.map((p) => (p?.id === c('e2') ? { ...p, spent: ['bless' as const] } : p)) };
    mount(spent, me);
    fireEvent.click(sq(c('e2')));
    expect(screen.queryByRole('button', { name: 'Ban Phước' })).toBeNull();
    fireEvent.click(sq(c('e1')));
    expect(screen.queryByRole('button', { name: 'Ban Phước' })).toBeNull();
  });

  // Mã trắng b1 đang nghỉ; trắng còn Vua e1, đen Vua e8.
  const resting = (left: number, color: Color = 'w'): WeirdState => {
    const base = v4(fen('4k3/8/8/8/8/8/8/1N2K3 w - - 0 1'));
    const piece = base.board[parseSquare(c('b1'))!]!;
    const board = base.board.map((p) => (p === piece ? null : p));
    return { ...base, board, resting: [{ piece: { ...piece, abilities: ['rest'], spent: ['rest'], shown: ['rest'] }, left }] };
  };

  it('quân đang nghỉ hiện số lượt còn lại và chưa chọn về được', () => {
    mount(resting(3), me);
    const item = screen.getByRole('button', { name: /còn 3 lượt/ }) as HTMLButtonElement;
    expect(item.disabled).toBe(true);
  });

  it('quân tới hạn: chọn thì tô returnSquares, bấm ô gửi { returnId, to }', () => {
    const onReturn = vi.fn();
    const state = resting(0);
    mount(state, me, { onReturn });
    fireEvent.click(screen.getByRole('button', { name: /về được, chọn ô/ }));
    const homes = returnSquares(state, c('b1')).map(nameOf);
    expect(homes.length).toBeGreaterThan(0);
    for (const h of homes) expect(sq(h).getAttribute('aria-label')).toContain(t('legalMove'));
    const other = nameOf(parseSquare(c('a5'))!);
    expect(sq(other).getAttribute('aria-label')).not.toContain(t('legalMove'));
    fireEvent.click(sq(homes[0]));
    expect(onReturn).toHaveBeenCalledWith({ returnId: c('b1'), to: homes[0] });
  });

  it('bấm ô ngoài returnSquares thì không gửi gì và huỷ chọn', () => {
    const onReturn = vi.fn();
    mount(resting(0), me, { onReturn });
    fireEvent.click(screen.getByRole('button', { name: /về được, chọn ô/ }));
    fireEvent.click(sq(c('a5')));
    expect(onReturn).not.toHaveBeenCalled();
  });

  it('quân nghỉ của đối thủ không bấm được dù left = 0', () => {
    const state = resting(0);
    mount({ ...state, turn: me === 'w' ? 'b' : 'w' }, me);
    expect((screen.getByRole('button', { name: /về được, chọn ô|còn 0 lượt/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('Con Bạc: chủ thấy hàng chờ "3 → 2", đối thủ không thấy', () => {
    const state = v4(fen('4k3/8/8/8/8/8/8/3QK3 w - - 0 1'), { [c('d1')]: ['gambler'] });
    const withQueue = { ...state, board: state.board.map((p) => (p?.id === c('d1') ? { ...p, gamble: [3, 2] } : p)) };
    mount(withQueue, me);
    expect(sq(c('d1')).getAttribute('aria-label')).toContain('3, 2');
    expect(sq(c('d1')).querySelector('.wcb-tag')?.textContent).toBe('3 → 2');
    cleanup();
    mount(withQueue, me === 'w' ? 'b' : 'w');
    expect(sq(c('d1')).querySelector('.wcb-tag')).toBeNull();
  });

  it('Con Bạc đã lộ (mọi ván ruleset 4 từ newWeirdGame): đối thủ cũng thấy hàng chờ', () => {
    const state = v4(fen('4k3/8/8/8/8/8/8/3QK3 w - - 0 1'), { [c('d1')]: ['gambler'] });
    const shown = { ...state, board: state.board.map((p) => (p?.id === c('d1') ? { ...p, gamble: [3, 2], shown: ['gambler' as const] } : p)) };
    mount(shown, me === 'w' ? 'b' : 'w');
    expect(sq(c('d1')).querySelector('.wcb-tag')?.textContent).toBe('3 → 2');
  });

  it('Dịch Chuyển: ô đổi chỗ là nước bằng ability, không phải ăn; bấm gửi nước đi', () => {
    const onMove = vi.fn();
    const state = v4(fen('4k3/8/8/8/8/8/8/R1B1K3 w - - 0 1'), { [c('a1')]: ['swap'] });
    mount(state, me, { onMove });
    fireEvent.click(sq(c('a1')));
    const target = sq(c('c1'));
    expect(target.getAttribute('aria-label')).toContain(t('byAbility'));
    expect(target.getAttribute('aria-label')).not.toContain(t('canCapture'));
    fireEvent.click(target);
    expect(onMove).toHaveBeenCalledWith({ from: c('a1'), to: c('c1') });
  });
});

describe('nhật ký sự kiện luật mới', () => {
  it('không lỗi và có dòng cho Ban Phước, nghỉ, về, tung xúc xắc', () => {
    const lines = [
      describeEvent({ type: 'bless', piece: 'e2', square: 'e2', cleansed: [], reserved: [] }, t, 'w')?.text,
      describeEvent({ type: 'rest', piece: 'b1', square: 'c3', left: 5 }, t, 'w')?.text,
      describeEvent({ type: 'return', piece: 'b1', square: 'b1' }, t, 'w')?.text,
      describeEvent({ type: 'gamble', piece: 'd1', roll: 4, kept: true }, t, 'w')?.text,
      describeEvent({ type: 'gamble', piece: 'd1', roll: 4, kept: false }, t, 'w')?.text,
    ];
    for (const line of lines) expect(line).toBeTruthy();
    expect(lines[1]).toContain('5');
  });
});

describe('ván luật cũ (không ruleset): bàn không có điều khiển luật mới', () => {
  /** Cùng thế cờ như các test trên nhưng không có ruleset 4. */
  function legacy(fen: string, abilities: Record<string, AbilityCode[]>, patch: Record<string, object> = {}): WeirdState {
    const base = weirdFromFen(fen);
    const board = base.board.map((p, i) => (p && abilities[nameOf(i)] ? { ...p, abilities: abilities[nameOf(i)], ...patch[nameOf(i)] } : p));
    return { ...base, board };
  }

  it('quân mang Ban Phước, Khiên (thế tự phá), Con Bạc có hàng chờ: không nút, không nhóm .wcw-v4, không nhãn hàng chờ', () => {
    const onBless = vi.fn();
    const onMove = vi.fn();
    const { container } = mount(legacy('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', { e2: ['bless'] }), 'w', { onBless, onMove });
    fireEvent.click(sq('e2'));
    expect(container.querySelector('.wcw-v4')).toBeNull();
    cleanup();
    const shield = mount(legacy('r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1', { g6: ['shield'] }, { g6: { shown: ['shield'] } }), 'w', { onBless, onMove });
    fireEvent.click(sq('g6'));
    expect(shield.container.querySelector('.wcw-v4')).toBeNull();
    expect(screen.queryByRole('button', { name: /Tự phá Khiên/ })).toBeNull();
    cleanup();
    mount(legacy('4k3/8/8/8/8/8/8/3QK3 w - - 0 1', { d1: ['gambler'] }, { d1: { gamble: [3, 2], shown: ['gambler'] } }), 'b');
    expect(sq('d1').getAttribute('aria-label')).not.toContain('Con Bạc');
    expect(onBless).not.toHaveBeenCalled();
    expect(onMove).not.toHaveBeenCalled();
  });
});
