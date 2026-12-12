// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type CardCode, DECK_PRESETS, newWeirdGame, playAction, PRESETS, presetFor, type WeirdAction, type WeirdState } from 'shared';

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
vi.mock('../audio/soundManager', () => ({ playSfx: (name: string) => void mocks.sfx.push(name) }));
import { LOADOUTS, seedWith } from './cards.test-utils';
import { fogOf } from './WeirdBoard';
import WeirdLocal from './WeirdLocal';

const KEY = 'co-vua:weird-chung-may';
const TRICK = { w: DECK_PRESETS[1].deck, b: DECK_PRESETS[0].deck };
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

  it('sương dày không che quân của chính người xem', () => {
    const { state } = run(seed, [{ play: 'fog' }]);
    const board = [...state.board];
    board[20] = board[52]; // Tốt đen e7 vào e3 (vùng sương của Trắng)
    board[52] = null;
    const fog = fogOf({ ...state, board }, 'b');
    expect(fog.e3).toBe('thin');
    expect(fog.d3).toBe('thick');
  });

  it('đánh bài không kêu tiếng đi quân; nước đi thì có', () => {
    store(seedWith(['supply'], TRICK), []);
    render(<WeirdLocal />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Tiếp Tế' })[0]);
    expect(JSON.parse(localStorage.getItem(KEY)!).moves).toHaveLength(1);
    expect(mocks.sfx).toEqual([]);
    fireEvent.click(screen.getByRole('gridcell', { name: /^e2\b/ }));
    fireEvent.click(screen.getByRole('gridcell', { name: /^e4\b/ }));
    expect(mocks.sfx).toEqual(['move']);
  });
});
