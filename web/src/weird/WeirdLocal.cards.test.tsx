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
import { eventHidden, pieceInfo, revealedOf } from './gameView';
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
    v: 3, cardRules: 2, white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]), seed, decks: TRICK, moves: actions,
  }));

/** Chạy hành động, lá chỉ ghi mã (vị trí trên tay tìm lúc chạy); trả danh sách đầy đủ và thế cuối. */
function run(seed: number, steps: readonly (WeirdAction | { play: CardCode; targets?: string[]; piece?: 'n' })[]) {
  let state: WeirdState = newWeirdGame(LOADOUTS, { seed, decks: TRICK, cardRules: 2 });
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
  // Sương Mù và Trợ Quân không bật cùng lúc được (cùng nhóm hiệu ứng ẩn lớn), nên kiểm riêng từng lá.
  const fogSeed = seedWith(['fog'], TRICK);
  const { actions: fogActions } = run(fogSeed, [{ play: 'fog' }]);
  const seed = seedWith(['reinforce'], TRICK);
  const { actions } = run(seed, [{ play: 'reinforce', targets: ['e3'], piece: 'n' }, { ghost: null }]);

  it('ván đang chơi: Đen thấy sương dày, không thấy quân Trắng trong sương', () => {
    store(fogSeed, fogActions);
    render(<WeirdLocal />);
    expect(label('e3')).toContain('sương dày');
    expect(label('e3')).not.toContain('Tốt trắng');
    expect(label('e2')).not.toContain('Tốt trắng');
  });

  it('ván đã hết (xem lại): hiện mọi thứ thật — không sương, quân Trợ Quân đúng loại', () => {
    store(fogSeed, fogActions);
    mocks.over = true;
    render(<WeirdLocal />);
    expect(label('e3')).not.toContain('sương');
    expect(label('e2')).toContain('Tốt trắng');
    cleanup();
    store(seed, actions);
    mocks.over = true;
    render(<WeirdLocal />);
    expect(label('e3')).toContain('Mã trắng');
    expect(label('e3')).toContain('Trợ Quân chờ');
  });

  it('sương dày không che quân của chính người xem, kể cả quân Trợ Quân đang giả dạng', () => {
    const { state } = run(fogSeed, [{ play: 'fog' }]);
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
    store(seedWith(['revive'], TRICK), []);
    render(<WeirdLocal />);
    fireEvent.keyDown(screen.getAllByRole('button', { name: 'Phục Sinh' })[0], { key: ' ' });
    fireEvent.click(screen.getByRole('gridcell', { name: /^e2\b/ }));
    expect(JSON.parse(localStorage.getItem(KEY)!).moves).toHaveLength(1);
    expect(mocks.sfx).toEqual([]);
    fireEvent.click(screen.getByRole('gridcell', { name: /^e2\b/ }));
    fireEvent.click(screen.getByRole('gridcell', { name: /^e4\b/ }));
    expect(mocks.sfx).toEqual(['move']);
  });
});

describe('hai người một máy: màn chuyền máy và ẩn thông tin', () => {
  // Như trên: Trắng phủ Sương Mù; tới lượt Đen.
  const seed = seedWith(['fog'], TRICK);
  const { actions } = run(seed, [{ play: 'fog' }]);

  it('Trắng đánh Trợ Quân Hậu: sau màn chuyền máy, Đen thấy Tốt ở ô đó, nhật ký không có chữ "Hậu"', () => {
    store(seedWith(['reinforce'], TRICK), []);
    render(<WeirdLocal />);
    fireEvent.keyDown(screen.getAllByRole('button', { name: 'Trợ Quân' })[0], { key: ' ' });
    fireEvent.click(screen.getByRole('button', { name: 'Hậu (chờ 8 lượt)' }));
    fireEvent.click(cell('e3'));
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ nước giả' }));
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

  it('quân Trợ Quân hiện hình: sự kiện trong sương bị ẩn với đối thủ; hết chờ thật hiện trên nhật ký', () => {
    const { state: fogState } = run(seed, actions);
    expect(fogState.cards!.fog).not.toBeNull();
    const reveal = { type: 'reveal', piece: 'd2', square: 'd2', as: 'n' } as const;
    expect(eventHidden(fogState, fogState, reveal, 'b')).toBe(true);
    expect(eventHidden(fogState, fogState, reveal, 'w')).toBe(false);
    expect(eventHidden(fogState, fogState, reveal, null)).toBe(false);

    const rSeed = seedWith(['reinforce'], TRICK);
    const { actions: revealed } = run(rSeed, [
      { play: 'reinforce', targets: ['e3'], piece: 'n' },
      { ghost: null },
      { from: 'e7', to: 'e5' },
      { ghost: null },
      { from: 'd7', to: 'd6' },
      { ghost: null },
    ]);
    const { played } = replayWeird(LOADOUTS, revealed, rSeed, TRICK, 2);
    expect(played.at(-1)!.events).toContainEqual({ type: 'reveal', piece: expect.any(String), square: 'e3', as: 'n' });
    store(rSeed, revealed);
    render(<WeirdLocal />);
    expect(status()).toBe('Lượt Đen');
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

  it('nước giả của Trợ Quân: đối thủ thấy ký hiệu như nước Mã thường', () => {
    const ghostSeed = seedWith(['reinforce'], TRICK);
    const { actions: ghost } = run(ghostSeed, [{ play: 'reinforce', targets: ['c3'], piece: 'n' }, { ghost: { from: 'b1', to: 'a3' } }]);
    store(ghostSeed, ghost);
    render(<WeirdLocal />);
    expect(status()).toBe('Lượt Đen');
    expect(movesText()).toContain('Nb1-a3');
    expect(movesText()).not.toContain('[Nước giả]');
  });

  it('trong pha đi giả của bên đang đi: không có nút Gợi ý (gợi ý tìm nước thật)', () => {
    const ghostSeed = seedWith(['reinforce'], TRICK);
    store(ghostSeed, []);
    render(<WeirdLocal />);
    expect(screen.getByRole('button', { name: vietnamese('puzzleGame.hint') })).toBeTruthy();
    cleanup();
    store(ghostSeed, run(ghostSeed, [{ play: 'reinforce', targets: ['c3'], piece: 'n' }]).actions);
    render(<WeirdLocal />);
    expect(status()).toBe('Lượt Trắng');
    expect(screen.getByText('Trợ Quân: đi một nước giả')).toBeTruthy();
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
    expect(text({ type: 'ghostEnd', color: 'w', pieces: [] } as never)).toBe('hết pha đi giả: bóng giả trượt về');
    expect(text({ type: 'capture', piece: 'd7', target: 'Rw0', square: 'e3', revealed: 'q' } as never)).toBe('Tốt d7 ăn Trợ Quân trắng (thật ra là Hậu)');
    expect(sideOf('Vwq1')).toBe('w');
    expect(describeEvent({ type: 'chilled', piece: 'e7', turns: 3 })).toEqual({
      side: 'b', kind: 'ability', text: 'Tốt e7 bị Băng Lạnh (3 lượt)',
    });
    expect(describeEvent({ type: 'revive', piece: 'Vwp1', square: 'd4', kind: 'p' })).toEqual({
      side: 'w', kind: 'ability', text: 'Tốt phục sinh ở d4',
    });
    expect(describeEvent({ type: 'skipTurn', color: 'w' })).toEqual({
      side: 'w', kind: 'ability', text: 'Trắng mất 1 lượt sau Phục Sinh',
    });
  });
});

describe('WeirdLocal cơ chế mới: Phục Sinh, Băng Lạnh, tạm ngắt đi giả', () => {
  const reviveSeed = seedWith(['revive'], TRICK);
  const watchSteps: Parameters<typeof run>[1] = [
    { play: 'revive', targets: ['e2'] },
    { from: 'e2', to: 'e4' },
    { from: 'd7', to: 'd5' },
    { from: 'd2', to: 'd3' },
    { from: 'd5', to: 'e4' },
  ];

  it('mục tiêu Phục Sinh và bảng thông tin quân Băng Lạnh / Phục Sinh', () => {
    const { actions: watchActions } = run(reviveSeed, watchSteps);
    store(reviveSeed, watchActions);
    render(<WeirdLocal />);
    expect(label('e4')).toContain('mục tiêu Phục Sinh');

    const basePiece = newWeirdGame(LOADOUTS).board[12]!;
    const info = pieceInfo({ ...basePiece, chill: 3, revive: 2 }, 'e2', vietnamese, 'w');
    expect(info.status).toContain('băng lạnh 3 lượt');
    expect(info.status).toContain('Phục Sinh 2 lượt');
  });

  it('pendingRevive: hiện lời nhắc, bấm ô trống sáng để hồi sinh quân và ghi nhật ký', () => {
    const { actions } = run(reviveSeed, [...watchSteps, { from: 'd3', to: 'e4' }]);
    store(reviveSeed, actions);
    render(<WeirdLocal />);
    expect(screen.getByText('Phục Sinh Tốt: chọn 1 ô sáng quanh vị trí đã ngã')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bỏ phục sinh' })).toBeTruthy();
    fireEvent.click(cell('d4'));
    expect(screen.getByText('Chuyền máy cho Đen')).toBeTruthy();
    ready('Đen');
    expect(logText()).toContain('Tốt phục sinh ở d4');
  });

  it('pendingRevive: bấm Bỏ phục sinh kết thúc chọn ô và sang lượt đối thủ', () => {
    const { actions } = run(reviveSeed, [...watchSteps, { from: 'd3', to: 'e4' }]);
    store(reviveSeed, actions);
    render(<WeirdLocal />);
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ phục sinh' }));
    expect(screen.getByText('Chuyền máy cho Đen')).toBeTruthy();
    ready('Đen');
    expect(status()).toBe('Lượt Đen');
    expect(logText()).not.toContain('phục sinh ở');
  });

  it('pha đi giả tạm ngắt vì Vua bị chiếu ở đầu lượt: hiện thông báo giải chiếu', () => {
    const rSeed = seedWith(['reinforce'], TRICK);
    const { actions } = run(rSeed, [
      { from: 'f2', to: 'f3' },
      { from: 'e7', to: 'e5' },
      { play: 'reinforce', targets: ['c3'], piece: 'n' },
      { ghost: null },
      { from: 'd8', to: 'h4' },
    ]);
    store(rSeed, actions);
    render(<WeirdLocal />);
    expect(screen.getByText('Pha đi giả tạm ngắt vì đang bị chiếu: hãy giải chiếu trước.')).toBeTruthy();
  });
  it('chung máy có bài: bàn và tay bài quay về bên tới lượt sau màn chuyền máy', () => {
    const corner = () => screen.getAllByRole('gridcell')[0].getAttribute('aria-label') ?? '';
    const fogSeed = seedWith(['fog'], TRICK);
    store(fogSeed, run(fogSeed, [{ play: 'fog' }]).actions);
    render(<WeirdLocal />);
    expect(status()).toBe('Lượt Đen');
    expect(corner()).toMatch(/^h1\b/);
    fireEvent.click(cell('e7'));
    fireEvent.click(cell('e5'));
    ready('Trắng');
    expect(status()).toBe('Lượt Trắng');
    expect(corner()).toMatch(/^a8\b/);
  });
});
