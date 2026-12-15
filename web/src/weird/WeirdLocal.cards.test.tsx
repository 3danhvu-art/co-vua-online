// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type CardCode, DECK_PRESETS, newWeirdGame, playAction, replayWeird, PRESETS, presetFor, type WeirdAction, type WeirdState } from 'shared';

// over: giả ván đã hết (xem lại sau ván); luật bên trong shared vẫn là luật thật nên dựng lại ván bình thường.
const mocks = vi.hoisted(() => ({ over: false, sfx: [] as string[] }));
vi.mock('shared', async (orig) => {
  const real = await orig<typeof import('shared')>();
  return {
    ...real,
    weirdStatus: (state: Parameters<typeof real.weirdStatus>[0]) =>
      mocks.over ? { over: true as const, winner: null, reason: 'stalemate' as const } : real.weirdStatus(state),
  };
});
vi.mock('../audio/soundManager', async (importOriginal) => ({
  ...await importOriginal<typeof import('../audio/soundManager')>(),
  playSfx: (name: string) => void mocks.sfx.push(name),
}));
import { LOADOUTS, seedWith } from './cards.test-utils';
import { describe as describeEvent, sideOf } from './events';
import { eventHidden, revealedOf } from './gameView';
import { fogOf } from './WeirdBoard';
import WeirdLocal from './WeirdLocal';
import { vietnamese } from '../i18n/locale';

const KEY = 'co-vua:weird-chung-may';
const TRICK = { w: DECK_PRESETS[1].deck, b: DECK_PRESETS[0].deck };
const ready = (side: 'Trắng' | 'Đen') => fireEvent.click(screen.getByRole('button', { name: `Tôi là ${side}, sẵn sàng` }));
const logText = () => document.querySelector('.wcm-log ol')?.textContent ?? '';
const movesText = () => document.querySelector('.wcw-moves')?.textContent ?? '';
const status = () => screen.getByRole('status').textContent;
const cell = (sq: string) => screen.getByRole('gridcell', { name: new RegExp(`^${sq}\\b`) });
const label = (sq: string) => screen.getByRole('gridcell', { name: new RegExp(`^${sq}\\b`) }).getAttribute('aria-label') ?? '';
const store = (seed: number, actions: readonly WeirdAction[]) =>
  localStorage.setItem(KEY, JSON.stringify({
    v: 3, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]), seed, decks: TRICK, moves: actions,
  }));

/** Chạy hành động, lá chỉ ghi mã (vị trí trên tay tìm lúc chạy); trả danh sách đầy đủ và thế cuối. */
function run(seed: number, steps: readonly (WeirdAction | { play: CardCode; targets?: string[]; piece?: 'n' })[]) {
  let state: WeirdState = newWeirdGame(LOADOUTS, { seed, decks: TRICK });
  const actions: WeirdAction[] = [];
  for (const step of steps) {
    const action: WeirdAction = 'play' in step
      ? { card: step.play, hand: state.cards![state.turn].hand.indexOf(step.play), ...(step.targets ? { targets: step.targets } : {}), ...(step.piece ? { piece: step.piece } : {}) }
      : step;
    const result = playAction(state, action);
    if (!result || result === 'forbidden') throw new Error(`hành động sai: ${JSON.stringify(action)}`);
    state = result.state;
    actions.push(action);
  }
  return { actions, state };
}

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});
beforeEach(() => {
  localStorage.clear();
  mocks.over = false;
  mocks.sfx = [];
});
afterEach(cleanup);

describe('WeirdLocal thẻ bài: xem lại sau ván, sương, âm thanh', () => {
  // Trắng đặt Mã (Trợ Quân) ở e3, Đen đi, Trắng phủ Sương Mù; tới lượt Đen.
  const seed = seedWith(['reinforce', 'fog'], TRICK);
  const { actions } = run(seed, [{ play: 'reinforce', targets: ['e3'], piece: 'n' }, { from: 'e7', to: 'e5' }, { play: 'fog' }]);

  it('ván đang chơi: Đen thấy sương dày, không thấy quân Trắng trong sương', () => {
    store(seed, actions);
    render(<WeirdLocal />);
    expect(label('e3')).toContain('sương dày');
    expect(label('e3')).not.toContain('Mã trắng');
    expect(label('e2')).not.toContain('Tốt trắng');
  });

  it('ván đã hết (xem lại): hiện mọi thứ thật — không sương, quân Trợ Quân đúng loại', () => {
    store(seed, actions);
    mocks.over = true;
    render(<WeirdLocal />);
    expect(label('e3')).toContain('Mã trắng');
    expect(label('e3')).toContain('Trợ Quân chờ');
    expect(label('e3')).not.toContain('sương');
    expect(label('e2')).toContain('Tốt trắng');
  });

  it('sương dày không che quân của chính người xem, kể cả quân Trợ Quân đang giả dạng', () => {
    const { state } = run(seed, [{ play: 'fog' }]);
    const board = [...state.board];
    board[20] = board[52]; // Tốt đen e7 vào e3 (vùng sương của Trắng)
    board[52] = null;
    board[19] = { ...board[59]!, id: 'Rb0', type: 'q', masked: true, wait: 3 }; // quân Trợ Quân đen (giả dạng) ở d3
    board[59] = null;
    const fog = fogOf({ ...state, board }, 'b');
    expect(fog.e3).toBe('thin');
    expect(fog.d3).toBe('thin');
    expect(fog.c3).toBe('thick');
  });

  it('đánh bài không kêu tiếng đi quân; nước đi thì có', () => {
    store(seedWith(['supply'], TRICK), []);
    render(<WeirdLocal />);
    fireEvent.keyDown(screen.getAllByRole('button', { name: 'Tiếp Tế' })[0], { key: ' ' });
    expect(JSON.parse(localStorage.getItem(KEY)!).moves).toHaveLength(1);
    expect(mocks.sfx).toEqual([]);
    fireEvent.click(screen.getByRole('gridcell', { name: /^e2\b/ }));
    fireEvent.click(screen.getByRole('gridcell', { name: /^e4\b/ }));
    expect(mocks.sfx).toEqual(['move']);
  });
});

describe('hai người một máy: màn chuyền máy và ẩn thông tin', () => {
  // Như trên: Trắng đặt Mã (Trợ Quân) ở e3, Đen đi, Trắng phủ Sương Mù; tới lượt Đen.
  const seed = seedWith(['reinforce', 'fog'], TRICK);
  const { actions } = run(seed, [{ play: 'reinforce', targets: ['e3'], piece: 'n' }, { from: 'e7', to: 'e5' }, { play: 'fog' }]);

  it('Trắng đánh Trợ Quân Hậu: sau màn chuyền máy, Đen thấy Tốt ở ô đó, nhật ký không có chữ "Hậu"', () => {
    store(seedWith(['reinforce'], TRICK), []);
    render(<WeirdLocal />);
    fireEvent.keyDown(screen.getAllByRole('button', { name: 'Trợ Quân' })[0], { key: ' ' });
    fireEvent.click(screen.getByRole('button', { name: 'Hậu (chờ 5 lượt)' }));
    fireEvent.click(cell('e3'));
    // Màn che: không có bàn cờ, không có bài của ai.
    expect(screen.getByText('Chuyền máy cho Đen')).toBeTruthy();
    expect(screen.queryByRole('gridcell')).toBeNull();
    expect(screen.queryByLabelText('Bài trên tay')).toBeNull();
    ready('Đen');
    expect(status()).toBe('Lượt Đen');
    expect(label('e3')).toContain('Tốt trắng');
    expect(label('e3')).not.toContain('Hậu');
    expect(logText()).toContain('Trắng đánh Trợ Quân: đặt 1 quân ở e3');
    expect(logText()).not.toContain('Hậu');
    // Đen đi; tới Trắng (chủ lá): thấy loại thật trong nhật ký.
    fireEvent.click(cell('e7'));
    fireEvent.click(cell('e5'));
    ready('Trắng');
    expect(logText()).toContain('Trắng đánh Trợ Quân: đặt Hậu ở e3');
  });

  it('Trắng đánh Sương Mù: màn Đen không có quân Trắng ở hàng 1–4 và không có nhãn trạng thái ở đó', () => {
    // Trắng có quân Trợ Quân (Mã, nhãn ⌛) ở e3 trong vùng sương.
    store(seed, actions);
    render(<WeirdLocal />);
    expect(status()).toBe('Lượt Đen');
    for (const file of 'abcdefgh') {
      for (const rank of '1234') {
        const sq = file + rank;
        expect(label(sq)).not.toContain('trắng');
        const tag = cell(sq).querySelector('.wcb-tag');
        // Chỉ còn cảnh báo thời tiết (công khai), không nhãn trạng thái quân.
        expect(tag === null || tag.textContent === '!').toBe(true);
      }
    }
  });

  it('nước trong sương: Đen không thấy ký hiệu nước hay ô nước cuối; hết ván thì hiện thật', () => {
    const { actions: more } = run(seed, [...actions, { from: 'd7', to: 'd6' }, { from: 'd2', to: 'd4' }]);
    store(seed, more);
    render(<WeirdLocal />);
    expect(status()).toBe('Lượt Đen');
    expect(movesText()).not.toContain('d2-d4');
    expect(movesText()).toContain('(nước ẩn)');
    expect(cell('d4').className).not.toMatch(/\blast\b/);
    expect(cell('d2').className).not.toMatch(/\blast\b/);
    cleanup();
    mocks.over = true;
    render(<WeirdLocal />);
    expect(movesText()).toContain('d2-d4');
    expect(movesText()).not.toContain('(nước ẩn)');
  });

  it('quân Trợ Quân hiện hình trong sương: Đen không đọc được trong nhật ký; hết ván thì có', () => {
    const { actions: more } = run(seed, [...actions, { from: 'd7', to: 'd6' }, { from: 'd2', to: 'd4' }]);
    // Mã ở e3 hết chờ đúng cuối lượt Trắng d2-d4, lúc sương còn.
    const { played, state } = replayWeird(LOADOUTS, more, seed, TRICK);
    expect(played.at(-1)!.events).toContainEqual({ type: 'reveal', piece: expect.any(String), square: 'e3', as: 'n' });
    expect(state.cards!.fog).not.toBeNull();
    store(seed, more);
    render(<WeirdLocal />);
    expect(status()).toBe('Lượt Đen');
    expect(logText()).not.toContain('hiện hình');
    expect(logText()).not.toContain('Mã ở e3');
    cleanup();
    mocks.over = true;
    render(<WeirdLocal />);
    expect(logText()).toContain('Trợ Quân trắng hiện hình: Mã ở e3');
  });

  it('ability dùng khi quân đang trong sương: chưa tính là lộ với đối thủ', () => {
    const { state } = run(seed, actions);
    const event = { type: 'ability', ability: 'shield', piece: 'd2', square: 'd2' } as const; // Tốt d2 trong sương Trắng
    const played = [{ state, events: [event], notation: '' }];
    expect(eventHidden(state, state, event, 'b')).toBe(true);
    expect(eventHidden(state, state, event, 'w')).toBe(false);
    expect(revealedOf(played, state, 'b').w.has('shield')).toBe(false);
    expect(revealedOf(played, state, 'w').w.has('shield')).toBe(true);
    expect(revealedOf(played, state, null).w.has('shield')).toBe(true);
  });

  it('nước giả của Lượt Ma: đối thủ chỉ thấy [Lượt Ma], chủ thấy ô', () => {
    const ghostSeed = seedWith(['ghost'], TRICK);
    const { actions: ghost } = run(ghostSeed, [{ play: 'ghost' }, { ghost: { from: 'e2', to: 'e4' } }]);
    store(ghostSeed, ghost);
    render(<WeirdLocal />);
    expect(status()).toBe('Lượt Đen');
    expect(movesText()).not.toContain('e2-e4');
    expect(movesText()).toContain('[Lượt Ma]');
  });

  it('trong Lượt Ma của bên đang đi: không có nút Gợi ý (gợi ý tìm nước thật)', () => {
    const ghostSeed = seedWith(['ghost'], TRICK);
    store(ghostSeed, []);
    render(<WeirdLocal />);
    expect(screen.getByRole('button', { name: vietnamese('puzzleGame.hint') })).toBeTruthy();
    cleanup();
    store(ghostSeed, run(ghostSeed, [{ play: 'ghost' }]).actions);
    render(<WeirdLocal />);
    expect(status()).toBe('Lượt Trắng');
    expect(screen.queryByRole('button', { name: vietnamese('puzzleGame.hint') })).toBeNull();
  });

  it('ván không bài: không có màn chuyền máy', () => {
    localStorage.setItem(KEY, JSON.stringify({ v: 3, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]), seed: 5, moves: [] }));
    render(<WeirdLocal />);
    fireEvent.click(cell('e2'));
    fireEvent.click(cell('e4'));
    expect(status()).toBe('Lượt Đen');
    expect(screen.queryByText('Chuyền máy cho Đen')).toBeNull();
  });
});

describe('nhật ký bài theo bên xem', () => {
  it('quân Trợ Quân: đúng phe, tên chung không lộ loại', () => {
    expect(sideOf('Rw1')).toBe('w');
    expect(sideOf('Rb0')).toBe('b');
    expect(sideOf('e7')).toBe('b');
    expect(describeEvent({ type: 'stunned', piece: 'Rb2', turns: 1 })).toEqual({ side: 'b', kind: 'ability', text: 'Trợ Quân đen bị choáng 1 lượt' });
  });

  it('lá Trợ Quân: chủ thấy loại, đối thủ chỉ thấy ô; rút bài không bao giờ ghi tên lá', () => {
    const event = { type: 'card', card: 'reinforce', color: 'w', targets: ['c3'] } as const;
    expect(describeEvent(event, undefined, 'b', false, { viewer: 'w', placed: 'q' })?.text).toBe('đánh Trợ Quân: đặt Hậu ở c3');
    expect(describeEvent(event, undefined, 'b', false, { viewer: 'b', placed: 'q' })?.text).toBe('đánh Trợ Quân: đặt 1 quân ở c3');
    expect(describeEvent(event, undefined, 'b', false, { viewer: null, placed: 'q' })?.text).toBe('đánh Trợ Quân: đặt Hậu ở c3');
    expect(describeEvent({ type: 'card', card: 'stun', color: 'b', targets: ['g1'] })).toEqual({ side: 'b', kind: 'card', text: 'đánh Choáng vào g1' });
    expect(describeEvent({ type: 'draw', color: 'w', count: 2 })?.text).toBe('rút 2 lá');
    expect(describeEvent({ type: 'swap', color: 'b' })?.text).toBe('đổi bài');
  });

  it('các sự kiện bài khác', () => {
    const text = (e: never) => describeEvent(e)?.text;
    expect(describeEvent({ type: 'expose', piece: 'd7', square: 'd7', abilities: ['shield'] })).toEqual({
      side: 'w', kind: 'card', text: 'Lộ Diện: Tốt d7 lộ Shield',
    });
    expect(text({ type: 'expose', piece: 'd7', square: 'd7', abilities: [] } as never)).toBe('Lộ Diện: Tốt d7 không có ability ẩn');
    expect(text({ type: 'reveal', piece: 'Rw1', square: 'e3', as: 'q' } as never)).toBe('Trợ Quân trắng hiện hình: Hậu ở e3');
    expect(text({ type: 'bump', piece: 'f8', at: 'c5', by: 'b4' } as never)).toBe('Tượng f8 bị chặn bởi quân ẩn ở b4, dừng ở c5');
    expect(describeEvent({ type: 'ghostHit', piece: 'g1', square: 'f3' })).toEqual({ side: 'b', kind: 'card', text: 'Bóng giả của Mã g1 ở f3 tan' });
    expect(text({ type: 'ghostEnd', color: 'w', pieces: [] } as never)).toBe('hết Lượt Ma: bóng giả trượt về');
    expect(text({ type: 'capture', piece: 'd7', target: 'Rw0', square: 'e3', revealed: 'q' } as never)).toBe('Tốt d7 ăn Trợ Quân trắng (thật ra là Hậu)');
  });
});
