// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import {
  type AbilityCode,
  advanceWeird,
  DECK_PRESETS,
  type Candidate,
  chooseBotTurn,
  type CardSide,
  type MoveInput,
  nameOf,
  newWeirdGame,
  parseSquare,
  playAction,
  playWeird,
  PRESETS,
  presetFor,
  type Played,
  type Weather,
  viewMoves,
  weirdCanPass,
  weirdFromFen,
  weirdHintSnapshot,
  type WeirdState,
  weirdStatus,
} from 'shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('shared', async (original) => {
  const actual = await original<typeof import('shared')>();
  return { ...actual, advanceWeird: vi.fn(actual.advanceWeird), playWeird: vi.fn(actual.playWeird) };
});
import type { BotRequest, BotResponse } from './bot.worker';
import { fakeWorkers } from './fakeBotWorker.test-utils';
import { applyBotActions, applyBotTurn, type BotTurnPlayed, type BotWorker, useWeirdBot } from './useWeirdBot';

/** Thế cờ từ FEN; abilities: ô → ability của quân đứng ở ô đó. */
function setup(fen: string, abilities: Record<string, AbilityCode[]> = {}): WeirdState {
  const state = weirdFromFen(fen);
  const board = state.board.map((piece, square) =>
    piece ? { ...piece, abilities: abilities[nameOf(square)] ?? piece.abilities } : null,
  );
  return { ...state, board };
}

const sq = (name: string) => parseSquare(name)!;
const holes = (state: WeirdState, squares: string[], patch: Partial<Weather> = {}): WeirdState => ({
  ...state,
  weather: {
    kind: 'disaster', rng: 1, ply: 0, next: 99, warn: 8, plan: null, pending: null, burned: 0, fallen: 0, lost: null,
    tiles: [{ skill: 'collapse', squares: squares.map(sq), left: 6 }],
    ...patch,
  },
});
const at = (state: WeirdState, square: string) => state.board[sq(square)];
const candidate = (move: MoveInput, score = 0): Candidate => ({ move, score });
const DECKS = { w: DECK_PRESETS[0].deck, b: DECK_PRESETS[1].deck };
const LOADOUTS = { w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) };
/** Ván có bài (hạt giống 3); phần bài của Trắng ghi đè theo `white`. */
function carded(white: Partial<CardSide> = {}): WeirdState {
  const state = newWeirdGame(LOADOUTS, { seed: 3, decks: DECKS });
  return { ...state, cards: { ...state.cards!, w: { ...state.cards!.w, ...white } } };
}

describe('applyBotTurn', () => {
  it('bỏ qua ứng viên bị cấm', () => {
    // Tốt d5 của Đen có Pawn Boom ẩn: e4xd5 làm lộ Vua a4 trước Xe h4.
    const state = setup('7k/8/8/3p4/K1N1P2r/8/8/8 w - - 0 1', { d5: ['boom'] });
    expect(playWeird(state, { from: 'e4', to: 'd5' })).toBe('forbidden');
    const played = applyBotTurn(state, [
      candidate({ from: 'e4', to: 'd5' }, 50),
      candidate({ from: 'a4', to: 'a5' }, 10),
    ]);
    expect(at(played.state, 'a5')?.type).toBe('k');
    expect(at(played.state, 'e4')?.type).toBe('p');
    expect(at(played.state, 'd5')?.shown).toEqual([]);
    expect(played.state.turn).toBe('b');
    expect(played.move).toEqual({ from: 'a4', to: 'a5' });
  });

  it('mọi ứng viên sai → vẫn đi được', () => {
    const state = setup('7k/7p/8/8/8/8/8/K7 w - - 0 1');
    const played = applyBotTurn(state, [
      candidate({ from: 'a1', to: 'h8' }),
      candidate({ from: 'e4', to: 'e5' }),
    ]);
    expect(played.state.turn).toBe('b');
    expect(weirdStatus(played.state).over).toBe(false);
  });

  it('dự phòng tránh tự rơi hố', () => {
    // Vua h1, Tốt g2 bị Xe đen g3 chặn: chỉ còn Kg1 (hố) và Kh2.
    const state = holes(setup('k7/8/8/8/8/6r1/6P1/7K w - - 0 1'), ['g1']);
    const played = applyBotTurn(state, []);
    expect(at(played.state, 'h2')?.type).toBe('k');
    expect(played.move).toEqual({ from: 'h1', to: 'h2', via: 'normal' });
    expect(playWeird(state, played.move)).toMatchObject({ state: played.state });
    expect(at(played.state, 'g1')).toBeNull();
    expect(weirdStatus(played.state).over).toBe(false);
  });

  it('dự phòng không Force Castle vào hố (tính hết nửa nước thêm của Xe)', () => {
    // Ca AI test báo: hố a2 và g1, Hậu Trắng choáng ở a2. Force Castle e1→g1 chỉ rơi hố khi nửa nước thêm
    // của Xe kết thúc lượt, nên phải chấm hết nửa nước đó; Kd1 an toàn.
    const base = setup('7k/8/8/8/8/8/Q7/4K2R w K - 0 1', { h1: ['castle'] });
    const board = [...base.board];
    board[sq('a2')] = { ...board[sq('a2')]!, stun: 2 };
    const state = holes({ ...base, board }, ['a2', 'g1']);
    const played = applyBotTurn(state, []);
    expect(played.move.via).not.toBe('forceCastle');
    expect(weirdStatus(played.state).over).toBe(false);
  });

  it('dự phòng chỉ mô phỏng trên góc nhìn công khai (không hạt giống, không ability ẩn)', () => {
    // Xe a8 của Đen có Shield ẩn; thời tiết thật có hạt giống và kỹ năng chờ.
    const base = setup('r6k/8/8/8/8/8/8/R6K w - - 0 1', { a8: ['shield'] });
    const state = holes(base, ['a4'], { rng: 987654321, pending: { skill: 'collapse', at: 1, squares: [] } });
    const simulate = vi.mocked(advanceWeird);
    simulate.mockClear();
    applyBotTurn(state, []);
    expect(simulate).toHaveBeenCalled();
    for (const [simulated, , project] of simulate.mock.calls) {
      expect(project).toBe(true);
      expect(simulated.weather).toMatchObject({ rng: 0 });
      expect(simulated.board[sq('a8')]?.abilities).toEqual([]);
    }
  });

  it('nước an toàn đều bị luật thật cấm → vẫn đi nước mất Vua thay vì ném lỗi', () => {
    // Vua h1: Kh2 an toàn theo góc nhìn công khai, Kg1 rơi hố. Giả lập luật ẩn cấm Kh2.
    const state = holes(setup('k7/8/8/8/8/6r1/6P1/7K w - - 0 1'), ['g1']);
    const real = vi.mocked(playWeird).getMockImplementation()!;
    vi.mocked(playWeird).mockImplementation((position, move) =>
      move.from === 'h1' && move.to === 'h2' ? 'forbidden' : real(position, move));
    try {
      const played = applyBotTurn(state, []);
      expect(played.move).toEqual({ from: 'h1', to: 'g1', via: 'normal' });
      expect(weirdStatus(played.state)).toEqual({ over: true, winner: 'b', reason: 'fell' });
    } finally {
      vi.mocked(playWeird).mockImplementation(real);
    }
  });

  it('mọi nước đều mất Vua → vẫn đi một nước', () => {
    const state = holes(setup('k7/8/8/8/8/6r1/6P1/7K w - - 0 1'), ['g1', 'h2']);
    const played = applyBotTurn(state, []);
    expect(weirdStatus(played.state)).toEqual({ over: true, winner: 'b', reason: 'fell' });
  });
});

describe('applyBotActions', () => {
  it('áp lần lượt bằng playAction: lá không tính nước rồi nước đi từ ứng viên', () => {
    const state = carded({ hand: ['cool', 'revive', 'fog'] });
    const played = applyBotActions(state, [{ card: 'cool', hand: 0, targets: ['e2'] }], [candidate({ from: 'e2', to: 'e4' })]);
    expect(played.actions).toEqual([{ card: 'cool', hand: 0, targets: ['e2'] }, { from: 'e2', to: 'e4' }]);
    expect(played.state.turn).toBe('b');
    expect(played.state.cards!.w.played).toBe(1);
    expect(at(played.state, 'e4')?.type).toBe('p');
  });

  it('hành động không áp được trên ván thật bị bỏ qua, lượt vẫn kết thúc', () => {
    const state = carded({ hand: ['cool', 'cool', 'cool'] });
    // Lá không có trên tay, đổi bài khi không có lá chờ: bỏ qua.
    const played = applyBotActions(state, [{ card: 'revive', hand: 0, targets: ['e2'] }, { swap: 'drop' }], [candidate({ from: 'd2', to: 'd4' })]);
    expect(played.actions).toEqual([{ from: 'd2', to: 'd4' }]);
    expect(played.state.turn).toBe('b');
  });

  it('dùng nước bỏ lượt mà người chơi được phép đi nếu mọi nước thấy trong sương đều bị cấm', () => {
    // Vua Đen ở c1: Hậu b3 (ẩn do sương của Trắng) khoá tất cả ô thoát,
    // trừ d2 đã có Tốt Đen đang choáng. Không chiếu và Đen chỉ được bỏ lượt.
    const base = setup('4K3/8/8/8/8/1Q6/3p4/2k5 b - - 0 1');
    const board = [...base.board];
    board[sq('d2')] = { ...board[sq('d2')]!, stun: 1 };
    const state = { ...base, board, cards: { ...carded().cards!, fog: { color: 'w' as const, left: 2 } } };
    const attempted = { from: 'c1', to: 'd1' };
    expect(viewMoves(state).some(({ kind }) => kind === 'pass')).toBe(false);
    expect(weirdCanPass(state)).toBe(true);
    expect(playAction(state, attempted)).toBe('forbidden');

    const pass = { from: 'c1', to: 'c1' };
    const played = applyBotActions(state, [attempted], [candidate(attempted)]);
    expect(played.actions).toEqual([pass]);
    expect(played.state).toEqual((playAction(state, pass) as Played).state);
    expect(played.state.turn).toBe('w');
  });

  it('không đoán nước đi từ bàn thật nếu đường dự phòng không được phép bỏ lượt', () => {
    const base = setup('4K3/8/8/8/8/1Q6/8/2k5 b - - 0 1');
    const state = { ...base, cards: { ...carded().cards!, fog: { color: 'w' as const, left: 2 } } };
    const tried = vi.mocked(playWeird);
    const real = tried.getMockImplementation()!;
    // Giả lập luật ẩn từ chối mọi đích công khai ở lượt này.
    tried.mockClear();
    tried.mockReturnValue('forbidden');
    try {
      expect(weirdCanPass(state)).toBe(false);
      expect(() => applyBotTurn(state, [])).toThrow(/không có nước đi/);
      expect(tried).toHaveBeenCalled();
      const visible = viewMoves(state);
      for (const [, move] of tried.mock.calls) {
        expect(move.from).not.toBe(move.to);
        expect(visible.some(({ from, to, kind }) => nameOf(from) === move.from && nameOf(to) === move.to && kind === move.via)).toBe(true);
      }
    } finally {
      tried.mockImplementation(real);
    }
  });

  it('lá tính nước kết thúc lượt: không đi thêm nước', () => {
    const state = carded({ hand: ['fog', 'cool', 'cool'] });
    const card = { card: 'fog', hand: 0 } as const;
    const played = applyBotActions(state, [card], [candidate({ from: 'e2', to: 'e4' })]);
    expect(played.actions).toEqual([card]);
    expect(played.state.turn).toBe('b');
    expect(at(played.state, 'e2')?.type).toBe('p');
  });

  it('trong pha đi giả Trợ Quân của máy mà không có nước giả áp được: đi nước giả rỗng, không bao giờ nước thật', () => {
    const state = carded({ hand: ['reinforce', 'cool', 'cool'] });
    const ghost = applyBotActions(state, [{ card: 'reinforce', hand: 0, targets: ['d3'], piece: 'n' }], [candidate({ from: 'e2', to: 'e4' })]);
    expect(ghost.actions).toEqual([{ card: 'reinforce', hand: 0, targets: ['d3'], piece: 'n' }, { ghost: null }]);
    expect(ghost.state.turn).toBe('b');
    expect(ghost.state.cards!.ghost).toMatchObject({ color: 'w', turns: 1 });
    expect(at(ghost.state, 'e2')?.type).toBe('p');
  });

  it.each(['easy', 'medium', 'hard'] as const)('Bot %s giải chiếu thật rồi tiếp tục Lượt Ma v3', (level) => {
    const cards = carded({ hand: ['reinforce'] }).cards;
    const start = { ...setup('r6k/7p/8/8/8/8/7P/4K3 w - - 0 1'), cards };
    const cast = { card: 'reinforce', hand: 0, targets: ['d2'], piece: 'q' } as const;
    let state = applyBotActions(start, [cast, { ghost: { from: 'e1', to: 'e2' } }], []).state;
    const check = playAction(state, { from: 'a8', to: 'a1' });
    if (!check || check === 'forbidden') throw new Error('Missing checking move');
    state = check.state;
    const answer = chooseBotTurn(weirdHintSnapshot(state), level, { maxNodes: 100, now: () => 0, random: () => 0 });
    const defense = applyBotActions(state, answer, []);
    expect(defense.actions[0]).toHaveProperty('from');
    expect(defense.actions).not.toContainEqual({ ghost: null });
    expect(defense.state.cards?.ghost).toMatchObject({ turns: 4, paused: true });
    const safe = playAction(defense.state, { from: 'h8', to: 'g8' });
    if (!safe || safe === 'forbidden') throw new Error('Missing non-checking reply');
    const resumed = chooseBotTurn(weirdHintSnapshot(safe.state), level, { maxNodes: 100, now: () => 0, random: () => 0 });
    const moved = applyBotActions(safe.state, resumed, []);
    expect(moved.actions.at(-1)).toHaveProperty('ghost');
    expect(moved.state.cards?.ghost?.turns).toBe(3);
  });

  it('Tốt vào ngay tính trọn lượt, không ép máy đi thêm khi đối thủ bị bỏ lượt', () => {
    const base = carded({ hand: ['reinforce'] });
    const state = { ...base, cards: { ...base.cards!, skipTurns: { w: false, b: true } } };
    const pawn = { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'p' } as const;
    const played = applyBotActions(state, [pawn], [candidate({ from: 'e2', to: 'e4' })]);
    expect(played.actions).toEqual([pawn]);
    expect(played.state.turn).toBe('w');
    expect(played.state.cards?.ghost).toBeNull();
    expect(at(played.state, 'd3')).toMatchObject({ type: 'p', wait: 0 });
  });

  it('lá tính nước đã lập hỏng trên ván thật và không còn nước thật: đánh lá tính nước khác đánh được thay vì ném lỗi', () => {
    // Trắng hết nước (Vua a1 bị Hậu b3 vây, không bị chiếu) nhưng còn Choáng trên tay: ván chưa hết.
    const base = carded({ hand: ['stun', 'cool', 'cool'] });
    const state = { ...setup('7k/7p/8/8/8/1q6/8/K7 w - - 0 1'), weather: base.weather, cards: base.cards };
    expect(weirdStatus(state).over).toBe(false);
    const planned = { card: 'stun', hand: 0, targets: ['e5'] } as const;
    const played = applyBotActions(state, [planned], []);
    expect(played.actions).toHaveLength(1);
    expect(played.actions[0]).toMatchObject({ card: 'stun', hand: 0 });
    expect(played.actions[0]).not.toEqual(planned);
    expect(played.state.turn).toBe('b');
    expect(played.state.cards!.w.played).toBe(1);
  });

  it('sau nước ăn lại kẻ giết quân mang dấu Phục Sinh (mở pendingRevive): máy tự chọn ô phục sinh hợp lệ và kết thúc lượt', () => {
    const start = newWeirdGame(LOADOUTS, { seed: 1, decks: DECKS });
    const base = setup('6k1/3r3p/8/8/R2Q4/8/8/4K3 w - - 0 1');
    let cur: WeirdState = { ...base, weather: start.weather, cards: { ...start.cards!, w: { ...start.cards!.w, hand: ['revive', 'cool', 'cool'] } } };
    cur = playAction(cur, { card: 'revive', hand: 0, targets: ['d4'] })! as never;
    const step1 = (cur as unknown as { state: WeirdState }).state;
    const w1 = (playAction(step1, { from: 'e1', to: 'd1' }) as { state: WeirdState }).state;
    const b1 = (playAction(w1, { from: 'd7', to: 'd4' }) as { state: WeirdState }).state;
    const played = applyBotActions(b1, [], [candidate({ from: 'a4', to: 'd4' })]);
    expect(played.actions).toHaveLength(2);
    expect(played.actions[0]).toMatchObject({ from: 'a4', to: 'd4' });
    expect('revive' in played.actions[1] && (played.actions[1] as { revive: string | null }).revive).toBeTruthy();
    expect(played.state.cards!.pendingRevive).toBeNull();
    expect(played.state.turn).toBe('b');
  });
});

function fakeWorker() {
  const sent: BotRequest[] = [];
  const worker: BotWorker & { terminated: boolean } = {
    onmessage: null,
    onerror: null,
    terminated: false,
    postMessage: (request) => void sent.push(request),
    terminate() {
      this.terminated = true;
    },
  };
  const reply = (response: BotResponse) =>
    act(() => {
      vi.advanceTimersByTime(500);
      worker.onmessage?.({ data: response } as MessageEvent<BotResponse>);
    });
  return { worker, sent, reply };
}

const KINGS = setup('7k/7p/8/8/8/8/8/K7 w - - 0 1');

describe('useWeirdBot', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('chỉ gửi snapshot', () => {
    const state = newWeirdGame({ w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) }, { seed: 1 });
    const { worker, sent } = fakeWorker();
    const { result } = renderHook(() =>
      useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed: vi.fn(), createWorker: () => worker }));
    expect(result.current.thinking).toBe(true);
    expect(sent).toHaveLength(1);
    const { snapshot, level } = sent[0];
    expect(level).toBe('easy');
    // Danh sách trường cho phép ghi cứng theo WeirdHintSnapshot (shared/src/weird/view.ts), không suy từ chính hàm tạo snapshot.
    expect(Object.keys(snapshot).sort()).toEqual(['board', 'cards', 'castling', 'ep', 'extra', 'fullmove', 'halfmove', 'turn', 'weather']);
    expect(Object.keys(snapshot.weather!).sort()).toEqual(['burned', 'fallen', 'kind', 'lost', 'next', 'pending', 'plan', 'ply', 'tiles', 'warn']);
    expect(snapshot).toEqual(weirdHintSnapshot(state));
    // Ability chưa lộ của người (Đen) không có trong snapshot; của máy (Trắng) thì có.
    expect(state.board[sq('a8')]?.abilities).toEqual(['castle']);
    expect(snapshot.board[sq('a8')]?.abilities).toEqual([]);
    for (const piece of snapshot.board) {
      if (piece?.color === 'b') expect(piece.abilities.every((code) => piece.shown.includes(code))).toBe(true);
    }
    expect(snapshot.board[sq('a1')]?.abilities).toEqual(['castle']);
  });

  it('snapshot gửi worker không chứa tay bài, hàng chờ, thứ tự bộ của người, cũng không thứ tự bộ của máy', () => {
    const start = newWeirdGame(LOADOUTS, { seed: 3, decks: DECKS });
    const state = { ...start, cards: { ...start.cards!, b: { ...start.cards!.b, hand: ['stun', 'fog', 'revive'], queue: ['expose'] } } } as WeirdState;
    const { worker, sent } = fakeWorker();
    renderHook(() => useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed: vi.fn(), createWorker: () => worker }));
    const cards = sent[0].snapshot.cards!;
    const human = state.cards!.b;
    expect(cards.b.hand).toEqual(['cool', 'cool', 'cool']);
    expect(cards.b.queue).toEqual(['cool']);
    expect(cards.b.deck).toEqual(human.deck.map(() => 'cool'));
    expect(cards.b.played).toBe(human.played);
    expect(cards.rng).toBe(0);
    // Máy biết lá còn trong bộ mình nhưng không biết thứ tự (không đoán được lá rút kế).
    expect(cards.w.deck).toEqual([...state.cards!.w.deck].sort());
    expect(cards.w.hand).toEqual(state.cards!.w.hand);
  });

  it('không gửi số lượt chờ thật của Trợ Quân người chơi cho worker đối thủ', () => {
    const start = carded({ hand: ['reinforce'] });
    function stateFor(piece: 'n' | 'q') {
      const cast = playAction(start, { card: 'reinforce', hand: 0, piece, targets: ['d3'] });
      if (!cast || cast === 'forbidden') throw new Error('could not play Reinforce');
      const ghost = playAction(cast.state, { ghost: null });
      if (!ghost || ghost === 'forbidden') throw new Error('could not skip ghost move');
      return ghost.state;
    }
    const knight = stateFor('n'), queen = stateFor('q');
    expect(knight.cards?.ghost?.turns).toBe(1);
    expect(queen.cards?.ghost?.turns).toBe(4);
    const { create, workers } = fakeWorkers();
    const { rerender } = renderHook(({ state }) =>
      useWeirdBot({ state, botSide: 'b', level: 'medium', onPlayed: vi.fn(), createWorker: create }),
    { initialProps: { state: knight } });
    rerender({ state: queen });
    expect(workers).toHaveLength(2);
    const first = workers[0].sent[0].snapshot, second = workers[1].sent[0].snapshot;
    expect(first).toEqual(second);
    expect(second.cards?.ghost).toEqual({ color: 'w', turns: Infinity, at: {}, pieceId: '' });
  });

  it('phản hồi có chuỗi hành động: áp lần lượt, onPlayed nhận đủ hành động', () => {
    const state = carded({ hand: ['cool', 'revive', 'fog'] });
    const { worker, sent, reply } = fakeWorker();
    const onPlayed = vi.fn<(played: BotTurnPlayed) => void>();
    renderHook(() => useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed, createWorker: () => worker }));
    reply({ id: sent[0].id, actions: [{ card: 'cool', hand: 0, targets: ['e2'] }], candidates: [candidate({ from: 'g1', to: 'f3' })] });
    expect(onPlayed).toHaveBeenCalledTimes(1);
    const played = onPlayed.mock.calls[0][0];
    expect(played.actions).toEqual([{ card: 'cool', hand: 0, targets: ['e2'] }, { from: 'g1', to: 'f3' }]);
    expect(played.state.turn).toBe('b');
    expect(played.state.cards!.w.played).toBe(1);
  });

  it('đến lượt người thì không gửi', () => {
    const state = setup('7k/7p/8/8/8/8/8/K7 w - - 0 1');
    const { worker, sent } = fakeWorker();
    const { result } = renderHook(() =>
      useWeirdBot({ state, botSide: 'b', level: 'easy', onPlayed: vi.fn(), createWorker: () => worker }));
    expect(sent).toHaveLength(0);
    expect(result.current.thinking).toBe(false);
  });

  it('áp dụng phản hồi đúng id', () => {
    const state = setup('7k/7p/8/8/8/8/8/K7 w - - 0 1');
    const { worker, sent, reply } = fakeWorker();
    const onPlayed = vi.fn<(played: Played) => void>();
    renderHook(() => useWeirdBot({ state, botSide: 'w', level: 'medium', onPlayed, createWorker: () => worker }));
    reply({ id: sent[0].id, candidates: [candidate({ from: 'a1', to: 'b1' })] });
    expect(onPlayed).toHaveBeenCalledTimes(1);
    expect(at(onPlayed.mock.calls[0][0].state, 'b1')?.type).toBe('k');
  });

  it('phản hồi cũ bị bỏ', () => {
    const first = setup('7k/7p/8/8/8/8/8/K7 w - - 0 1');
    const second = setup('7k/7p/8/8/8/8/8/1K6 w - - 0 1');
    const { worker, sent, reply } = fakeWorker();
    const onPlayed = vi.fn();
    const { rerender } = renderHook(({ state }) =>
      useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed, createWorker: () => worker }), { initialProps: { state: first } });
    const old = sent[0].id;
    rerender({ state: second });
    expect(sent).toHaveLength(2);
    expect(sent[1].id).not.toBe(old);
    reply({ id: old, candidates: [candidate({ from: 'a1', to: 'a2' })] });
    expect(onPlayed).not.toHaveBeenCalled();
  });

  it('phản hồi đúng id nhưng state đã đổi thì bỏ', () => {
    const first = setup('7k/7p/8/8/8/8/8/K7 w - - 0 1');
    const { worker, sent, reply } = fakeWorker();
    const onPlayed = vi.fn();
    const { rerender } = renderHook(({ state }) =>
      useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed, createWorker: () => worker }), { initialProps: { state: first } });
    const id = sent[0].id;
    // Đến lượt người: không gửi gì mới, id mới nhất vẫn là id cũ.
    rerender({ state: { ...first, turn: 'b' } });
    expect(sent).toHaveLength(1);
    reply({ id, candidates: [candidate({ from: 'a1', to: 'a2' })] });
    expect(onPlayed).not.toHaveBeenCalled();
  });

  it('Force Castle gửi tiếp cùng lượt', () => {
    const start = setup('4kr2/8/8/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] });
    const { worker, sent, reply } = fakeWorker();
    let state = start;
    const onPlayed = vi.fn((played: Played) => {
      state = played.state;
    });
    const { rerender, result } = renderHook(({ state }) =>
      useWeirdBot({ state, botSide: 'w', level: 'hard', onPlayed, createWorker: () => worker }), { initialProps: { state } });
    reply({ id: sent[0].id, candidates: [candidate({ from: 'e1', to: 'g1', via: 'forceCastle' })] });
    expect(onPlayed).toHaveBeenCalledTimes(1);
    expect(state.extra).not.toBeNull();
    expect(state.turn).toBe('w');
    rerender({ state });
    expect(sent).toHaveLength(2);
    expect(sent[1].id).toBeGreaterThan(sent[0].id);
    expect(sent[1].snapshot.extra).toBe(state.extra);
    expect(result.current.thinking).toBe(true);
  });

  it('ván xong không gửi', () => {
    const state = holes(setup('k7/8/8/8/8/8/8/7K w - - 0 1'), [], { lost: { color: 'b', reason: 'fell' } });
    expect(weirdStatus(state).over).toBe(true);
    const { worker, sent } = fakeWorker();
    const { result } = renderHook(() =>
      useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed: vi.fn(), createWorker: () => worker }));
    expect(sent).toHaveLength(0);
    expect(result.current.thinking).toBe(false);
  });

  it('lỗi worker → đi nước dự phòng', () => {
    const state = setup('7k/7p/8/8/8/8/8/K7 w - - 0 1');
    const { worker } = fakeWorker();
    const onPlayed = vi.fn<(played: Played) => void>();
    renderHook(() => useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed, createWorker: () => worker }));
    act(() => worker.onerror?.(new ErrorEvent('error')));
    act(() => vi.advanceTimersByTime(500));
    expect(onPlayed).toHaveBeenCalledTimes(1);
    expect(onPlayed.mock.calls[0][0].state.turn).toBe('b');
  });

  it('worker lỗi ở lượt 1 → lượt 2 dùng worker mới và vẫn có nước', () => {
    const { create, workers, reply } = fakeWorkers();
    const onPlayed = vi.fn<(played: Played) => void>();
    const { rerender } = renderHook(({ state }) =>
      useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed, createWorker: create }), { initialProps: { state: KINGS } });
    act(() => workers[0].onerror?.(new ErrorEvent('error')));
    act(() => vi.advanceTimersByTime(500));
    expect(onPlayed).toHaveBeenCalledTimes(1);
    expect(workers[0].terminated).toBe(true);
    const afterBot = onPlayed.mock.calls[0][0].state;
    rerender({ state: afterBot });
    const human = playWeird(afterBot, { from: 'h7', to: 'h6' }) as Played;
    rerender({ state: human.state });
    expect(workers).toHaveLength(2);
    expect(workers[1].sent).toHaveLength(1);
    reply(workers[1], { id: workers[1].sent[0].id, candidates: [] });
    expect(onPlayed).toHaveBeenCalledTimes(2);
    expect(onPlayed.mock.calls[1][0].state.turn).toBe('b');
  });

  it('yêu cầu cũ: dừng worker đang tìm, gửi id mới cho worker mới và áp dụng phản hồi đó', () => {
    const second = setup('7k/7p/8/8/8/8/8/1K6 w - - 0 1');
    const { create, workers, reply } = fakeWorkers();
    const onPlayed = vi.fn<(played: Played) => void>();
    const { rerender } = renderHook(({ state }) =>
      useWeirdBot({ state, botSide: 'w', level: 'hard', onPlayed, createWorker: create }), { initialProps: { state: KINGS } });
    rerender({ state: second });
    expect(workers[0].terminated).toBe(true);
    expect(workers).toHaveLength(2);
    const { id } = workers[1].sent[0];
    expect(id).toBeGreaterThan(workers[0].sent[0].id);
    reply(workers[1], { id, candidates: [candidate({ from: 'b1', to: 'c1' })] });
    expect(onPlayed).toHaveBeenCalledTimes(1);
    expect(at(onPlayed.mock.calls[0][0].state, 'c1')?.type).toBe('k');
  });

  it('lỗi của tìm kiếm cũ không kích hoạt dự phòng cho yêu cầu mới', () => {
    const second = setup('7k/7p/8/8/8/8/8/1K6 w - - 0 1');
    const { create, workers } = fakeWorkers();
    const onPlayed = vi.fn();
    const { rerender } = renderHook(({ state }) =>
      useWeirdBot({ state, botSide: 'w', level: 'hard', onPlayed, createWorker: create }), { initialProps: { state: KINGS } });
    rerender({ state: second });
    act(() => workers[0].onerror?.(new ErrorEvent('error')));
    expect(onPlayed).not.toHaveBeenCalled();
    expect(workers[1].terminated).toBe(false);
  });

  it('createWorker ném lỗi → đi nước dự phòng, lượt sau thử tạo lại', async () => {
    const { create, workers } = fakeWorkers();
    const flaky = vi.fn<() => BotWorker>()
      .mockImplementationOnce(() => {
        throw new Error('no Worker');
      })
      .mockImplementation(create);
    const onPlayed = vi.fn<(played: Played) => void>();
    let hook!: ReturnType<typeof renderHook<{ thinking: boolean }, { state: WeirdState }>>;
    await act(async () => {
      hook = renderHook(({ state }) =>
        useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed, createWorker: flaky }), { initialProps: { state: KINGS } });
    });
    act(() => vi.advanceTimersByTime(500));
    expect(onPlayed).toHaveBeenCalledTimes(1);
    const afterBot = onPlayed.mock.calls[0][0].state;
    expect(afterBot.turn).toBe('b');
    hook.rerender({ state: afterBot });
    expect(hook.result.current.thinking).toBe(false);
    const human = playWeird(afterBot, { from: 'h7', to: 'h6' }) as Played;
    hook.rerender({ state: human.state });
    expect(workers).toHaveLength(1);
    expect(workers[0].sent).toHaveLength(1);
  });

  it('StrictMode: chỉ một worker sống giữ yêu cầu mới nhất, phản hồi được áp dụng', () => {
    const { create, workers, reply } = fakeWorkers();
    const onPlayed = vi.fn<(played: Played) => void>();
    renderHook(() => useWeirdBot({ state: KINGS, botSide: 'w', level: 'easy', onPlayed, createWorker: create }), { reactStrictMode: true });
    const live = workers.filter((worker) => !worker.terminated);
    expect(live).toHaveLength(1);
    const latest = live[0].sent.at(-1)!;
    reply(live[0], { id: latest.id, candidates: [candidate({ from: 'a1', to: 'b1' })] });
    expect(onPlayed).toHaveBeenCalledTimes(1);
  });

  it('applyBotTurn ném lỗi → bỏ worker, thôi nghĩ, không gọi onPlayed; thế mới thì nghĩ lại', () => {
    const { create, workers, reply } = fakeWorkers();
    const onPlayed = vi.fn();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const real = vi.mocked(playWeird).getMockImplementation()!;
    vi.mocked(playWeird).mockReturnValue(null);
    const { result, rerender } = renderHook(({ state }) =>
      useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed, createWorker: create }), { initialProps: { state: KINGS } });
    try {
      expect(() => reply(workers[0], { id: workers[0].sent[0].id, candidates: [] })).not.toThrow();
    } finally {
      vi.mocked(playWeird).mockImplementation(real);
    }
    expect(onPlayed).not.toHaveBeenCalled();
    expect(workers[0].terminated).toBe(true);
    expect(result.current.thinking).toBe(false);
    expect(error).toHaveBeenCalled();
    error.mockRestore();
    // Không tự gửi lại cho cùng thế; thế mới (ví dụ sau Đi lại) thì gửi cho worker mới.
    expect(workers).toHaveLength(1);
    rerender({ state: setup('7k/7p/8/8/8/8/8/1K6 w - - 0 1') });
    expect(result.current.thinking).toBe(true);
    expect(workers).toHaveLength(2);
    reply(workers[1], { id: workers[1].sent[0].id, candidates: [candidate({ from: 'b1', to: 'c1' })] });
    expect(onPlayed).toHaveBeenCalledTimes(1);
  });

  describe('hẹn giờ canh worker', () => {
    it('đợi đủ 500 ms, bỏ phản hồi trùng; Đi lại cũng huỷ được nước đã tính xong', () => {
      const { create, workers, reply } = fakeWorkers();
      const onPlayed = vi.fn<(played: Played) => void>();
      const { rerender } = renderHook(({ state }) =>
        useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed, createWorker: create }), { initialProps: { state: KINGS } });
      const send = () => {
        const worker = workers.at(-1)!;
        const id = worker.sent.at(-1)!.id;
        reply(worker, { id, candidates: [candidate({ from: 'a1', to: 'b1' })] }, 0);
        reply(worker, { id, candidates: [candidate({ from: 'a1', to: 'a2' })] }, 499);
        expect(onPlayed).not.toHaveBeenCalled();
      };
      send();
      rerender({ state: { ...KINGS, turn: 'b' } });
      act(() => vi.advanceTimersByTime(8000));
      rerender({ state: KINGS });
      send();
      act(() => vi.advanceTimersByTime(1));
      expect(onPlayed).toHaveBeenCalledTimes(1);
      expect(at(onPlayed.mock.calls[0][0].state, 'b1')?.type).toBe('k');
    });

    it('không có phản hồi trong 8 giây → bỏ worker, đi nước dự phòng', () => {
      const { create, workers, reply } = fakeWorkers();
      const onPlayed = vi.fn<(played: Played) => void>();
      renderHook(() => useWeirdBot({ state: KINGS, botSide: 'w', level: 'medium', onPlayed, createWorker: create }));
      act(() => vi.advanceTimersByTime(7999));
      expect(onPlayed).not.toHaveBeenCalled();
      expect(workers[0].terminated).toBe(false);
      act(() => vi.advanceTimersByTime(1));
      expect(workers[0].terminated).toBe(true);
      expect(onPlayed).toHaveBeenCalledTimes(1);
      expect(onPlayed.mock.calls[0][0].state.turn).toBe('b');
      // Phản hồi muộn của worker đã bỏ không được áp dụng.
      reply(workers[0], { id: workers[0].sent[0].id, candidates: [candidate({ from: 'a1', to: 'b1' })] });
      expect(onPlayed).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);
    });

    it('xoá hẹn giờ khi có phản hồi', () => {
      const { create, workers, reply } = fakeWorkers();
      const onPlayed = vi.fn();
      renderHook(() => useWeirdBot({ state: KINGS, botSide: 'w', level: 'easy', onPlayed, createWorker: create }));
      expect(vi.getTimerCount()).toBe(1);
      reply(workers[0], { id: workers[0].sent[0].id, candidates: [candidate({ from: 'a1', to: 'b1' })] });
      expect(vi.getTimerCount()).toBe(0);
      act(() => vi.advanceTimersByTime(60_000));
      expect(onPlayed).toHaveBeenCalledTimes(1);
      expect(workers[0].terminated).toBe(false);
    });

    it('xoá hẹn giờ khi worker lỗi', () => {
      const { create, workers } = fakeWorkers();
      const onPlayed = vi.fn();
      renderHook(() => useWeirdBot({ state: KINGS, botSide: 'w', level: 'easy', onPlayed, createWorker: create }));
      act(() => workers[0].onerror?.(new ErrorEvent('error')));
      act(() => vi.advanceTimersByTime(500));
      expect(vi.getTimerCount()).toBe(0);
      act(() => vi.advanceTimersByTime(60_000));
      expect(onPlayed).toHaveBeenCalledTimes(1);
    });

    it('xoá hẹn giờ khi yêu cầu cũ (tới lượt người) và khi unmount', () => {
      const { create } = fakeWorkers();
      const onPlayed = vi.fn();
      const { rerender, unmount } = renderHook(({ state }) =>
        useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed, createWorker: create }), { initialProps: { state: KINGS } });
      rerender({ state: { ...KINGS, turn: 'b' } });
      expect(vi.getTimerCount()).toBe(0);
      rerender({ state: KINGS });
      expect(vi.getTimerCount()).toBe(1);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
      act(() => vi.advanceTimersByTime(60_000));
      expect(onPlayed).not.toHaveBeenCalled();
    });
  });

  it('huỷ worker khi unmount', () => {
    const state = setup('7k/7p/8/8/8/8/8/K7 w - - 0 1');
    const { worker } = fakeWorker();
    const { unmount } = renderHook(() =>
      useWeirdBot({ state, botSide: 'w', level: 'easy', onPlayed: vi.fn(), createWorker: () => worker }));
    unmount();
    expect(worker.terminated).toBe(true);
  });
});

describe('applyBotActions, bộ tính nước không trả kế hoạch (ruleset 4)', () => {
  const v4 = (fen: string, abilities: Record<string, AbilityCode[]>, patch: Partial<WeirdState> = {}): WeirdState =>
    ({ ...setup(fen, abilities), ruleset: 4 as const, ...patch });

  it('vẫn đặt quân Nghỉ Cái Đã tới hạn về rồi đi nước', () => {
    const full = v4('4k3/8/8/8/8/8/4P3/1N2K3 w - - 0 1', { b1: ['rest'] });
    const piece = { ...at(full, 'b1')!, spent: ['rest'] as AbilityCode[], shown: ['rest'] as AbilityCode[] };
    const state = { ...full, board: full.board.map((p, i) => (i === sq('b1') ? null : p)), resting: [{ piece, left: 0 }] };
    const played = applyBotActions(state, [], []);
    expect(played.actions[0]).toMatchObject({ returnId: 'b1' });
    expect(played.state.turn).toBe('b');
  });

  it('vẫn dùng Ban Phước khi quanh quân mang có hai quân mình dính hiệu ứng xấu', () => {
    const state = v4('4k3/8/8/8/8/8/3PP3/4K3 w - - 0 1', { e2: ['bless'] });
    const board = state.board.map((p, i) => (p && (i === sq('d2') || i === sq('e1')) ? { ...p, weak: 2 } : p));
    const played = applyBotActions({ ...state, board }, [], []);
    expect(played.actions[0]).toEqual({ bless: 'e2' });
    expect(played.state.turn).toBe('b');
  });
});
