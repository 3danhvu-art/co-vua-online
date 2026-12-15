import { afterEach, describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from '../board';
import {
  cardBlocked, newWeirdGame, playAction, type Played, replayWeird, viewMoves, type WeirdAction, weirdStatus,
} from '../game';
import { PRESETS, presetFor } from '../loadout';
import { at, setup, withWeather } from '../test-utils';
import { type CardEffect, cardTargets, EFFECTS } from './play';
import { TEST_DECK, withCards, withHand } from './test-utils';
import type { CardCode } from './types';

const LOADOUTS = { w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) };
const DECKS = { w: TEST_DECK, b: TEST_DECK };
const game = () => newWeirdGame(LOADOUTS, { seed: 7, decks: DECKS });

const ok = (state: WeirdState, action: WeirdAction): Played => {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`không làm được: ${JSON.stringify(action)} → ${r}`);
  return r;
};

/** Thay tạm một lá chưa làm bằng lá giả cho test; trả lại sau mỗi test. */
const saved = { ...EFFECTS };
afterEach(() => Object.assign(EFFECTS, saved));
function fake(code: CardCode, effect: Partial<CardEffect>) {
  EFFECTS[code] = { ...EFFECTS[code], ...effect };
}
/** Lá giả "tính nước": gỡ một quân địch không phải Vua. */
const removeEnemy: Partial<CardEffect> = {
  costsMove: true,
  targets: (state, color) => state.board.flatMap((p, i) => (p && p.color !== color && p.type !== 'k' ? [[nameOf(i)]] : [])),
  apply(state, input) {
    const board = [...state.board];
    board[parseSquare(input.targets![0])!] = null;
    return { state: { ...state, board }, events: [] };
  },
};

describe('đánh bài', () => {
  it('lá không tính nước (Hạ Nhiệt): không đổi lượt, vẫn đi tiếp được', () => {
    const s = withHand(game(), 'w', ['cool']);
    const r = ok(s, { card: 'cool', hand: 0, targets: ['g8'] });
    expect(r.state.turn).toBe('w');
    expect(r.state.cards!.w.played).toBe(1);
    expect(r.state.cards!.w.hand).toEqual([]);
    expect(r.state.cards!.turnCard).toBe(true);
    expect(r.events).toEqual([
      { type: 'card', card: 'cool', color: 'w', targets: ['g8'] },
      { type: 'chilled', piece: 'g8', turns: 3 },
    ]);
    // Không tính nước: khoá cuối được thay, thời tiết không chạy.
    expect(r.state.seen).toHaveLength(s.seen.length);
    expect(r.state.seen.at(-1)).not.toBe(s.seen.at(-1));
    expect(r.state.weather).toEqual(s.weather);
    expect(r.state.halfmove).toBe(s.halfmove);
    const moved = ok(r.state, { from: 'e2', to: 'e4' });
    expect(moved.state.turn).toBe('b');
    expect(moved.state.cards!.turnCard).toBe(false);
  });

  it('mỗi lượt tối đa 1 lá', () => {
    const s = withHand(game(), 'w', ['cool', 'cool']);
    const r = ok(s, { card: 'cool', hand: 0, targets: ['g8'] });
    expect(cardBlocked(r.state, 'cool')).toBe('turnCardUsed');
    expect(playAction(r.state, { card: 'cool', hand: 0, targets: ['b8'] })).toBeNull();
  });

  it('lá phải đúng vị trí trên tay và đúng mục tiêu', () => {
    const s = withHand(game(), 'w', ['cool', 'stun']);
    expect(playAction(s, { card: 'stun', hand: 0, targets: ['g8'] })).toBeNull();
    expect(playAction(s, { card: 'stun', hand: 2, targets: ['g8'] })).toBeNull();
    expect(playAction(s, { card: 'stun', hand: 1 })).toBeNull();
    expect(playAction(s, { card: 'stun', hand: 1, targets: ['e8'] })).toBeNull();
    expect(playAction(s, { card: 'stun', hand: 1, targets: ['g1'] })).toBeNull();
    expect(playAction(s, { card: 'cool', hand: 0, targets: ['e4'] })).toBeNull();
  });

  it('Choáng tính nước: quân địch choáng 2 lượt, sang lượt Đen, quân đó không đi được suốt 2 lượt', () => {
    const s = withHand(game(), 'w', ['stun', 'cool']);
    const r = ok(s, { card: 'stun', hand: 0, targets: ['g8'] });
    expect(r.state.turn).toBe('b');
    expect(at(r.state, 'g8')!.stun).toBe(2);
    expect(viewMoves(r.state).some((m) => nameOf(m.from) === 'g8')).toBe(false);
    expect(r.state.cards!.w.hand).toEqual(['cool']);
    expect(r.state.cards!.w.played).toBe(1);
    // Như một nước: halfmove, thời tiết, khoá thế cờ mới, lượt mới chưa đánh lá.
    expect(r.state.halfmove).toBe(s.halfmove + 1);
    expect(r.state.weather!.ply).toBe(s.weather!.ply + 1);
    expect(r.state.seen).toHaveLength(s.seen.length + 1);
    expect(r.state.cards!.turnCard).toBe(false);
    expect(r.events.slice(0, 2)).toEqual([
      { type: 'card', card: 'stun', color: 'w', targets: ['g8'] },
      { type: 'stunned', piece: 'g8', turns: 2 },
    ]);
    // Đen đi lượt 1: còn choáng 1 lượt; Trắng đi; Đen đi lượt 2 mới hết choáng.
    const b1 = ok(r.state, { from: 'e7', to: 'e5' }).state;
    expect(at(b1, 'g8')!.stun).toBe(1);
    const w2 = ok(b1, { from: 'e2', to: 'e4' }).state;
    expect(viewMoves(w2).some((m) => nameOf(m.from) === 'g8')).toBe(false);
    const b2 = ok(w2, { from: 'd7', to: 'd6' }).state;
    expect(at(b2, 'g8')!.stun).toBe(0);
  });

  it('Choáng không nhắm Vua, quân mình, và quân trên Tường Băng', () => {
    const s = withWeather(withHand(game(), 'w', ['stun']), { kind: 'ice', tiles: [{ skill: 'wall', squares: [parseSquare('g8')!], left: 2 }] });
    const targets = cardTargets(s, 'stun').map((t) => t[0]);
    expect(targets).toHaveLength(14);
    expect(targets).not.toContain('e8');
    expect(targets).not.toContain('g8');
    expect(targets).not.toContain('e2');
    expect(targets).toContain('b8');
  });

  it('đã đánh 10 lá: bị chặn maxPlayed, vẫn đổi bài được', () => {
    const s = withHand(game(), 'w', ['revive', 'stun', 'cool', 'cool', 'fog'], { played: 10, queue: ['shorten'] });
    expect(cardBlocked(s, 'revive')).toBe('maxPlayed');
    expect(cardBlocked(s, 'stun')).toBe('maxPlayed');
    expect(playAction(s, { card: 'cool', hand: 2, targets: ['g8'] })).toBeNull();
    const r = ok(s, { swap: 0 });
    expect(r.state.cards!.w.hand).toEqual(['stun', 'cool', 'cool', 'fog', 'shorten']);
    expect(r.state.turn).toBe('w');
    expect(r.state.seen).toHaveLength(s.seen.length);
    expect(r.events).toEqual([{ type: 'swap', color: 'w' }]);
  });

  it('lá tính nước khi đang bị chiếu: chỉ đánh nếu giải chiếu (Choáng không giải → noTarget); lá không tính nước vẫn đánh được', () => {
    const s = withHand(setup('k3r3/8/8/8/8/2n5/8/4K3 w - - 0 1'), 'w', ['stun', 'cool']);
    expect(cardTargets(s, 'stun')).toEqual([]);
    expect(cardBlocked(s, 'stun')).toBe('noTarget');
    expect(cardBlocked(s, 'cool')).toBeNull();
    // Không bị chiếu thì Choáng nhắm được cả Xe lẫn Mã.
    const quiet = withHand(setup('k3r3/8/8/8/8/2n5/8/5K2 w - - 0 1'), 'w', ['stun']);
    expect(cardTargets(quiet, 'stun').map((t) => t[0]).sort()).toEqual(['c3', 'e8']);
    // Lá giả gỡ quân: chỉ gỡ Xe đang chiếu mới giải chiếu.
    fake('weaken', removeEnemy);
    expect(cardTargets(withHand(s, 'w', ['weaken']), 'weaken')).toEqual([['e8']]);
  });

  it('lá không được tạo chiếu: cardTargets loại mục tiêu làm Vua đối thủ bị chiếu', () => {
    fake('breakTile', removeEnemy);
    const s = withHand(setup('k7/8/8/p7/8/8/1p6/R3K3 w - - 0 1'), 'w', ['breakTile']);
    // Gỡ a5 mở đường cho Xe a1 chiếu Vua a8.
    expect(cardTargets(s, 'breakTile')).toEqual([['b2']]);
  });

  it('giữa hai nửa nước Force Castle: extraMove', () => {
    const s = withHand(game(), 'w', ['cool']);
    expect(cardBlocked({ ...s, extra: parseSquare('f1') }, 'cool')).toBe('extraMove');
  });

  it('không có bài hoặc ván đã hết: notYourTurn, không đánh, không đổi', () => {
    const plain = newWeirdGame(LOADOUTS, { seed: 7 });
    expect(cardBlocked(plain, 'cool')).toBe('notYourTurn');
    expect(playAction(plain, { card: 'cool', hand: 0, targets: ['e8'] })).toBeNull();
    expect(playAction(plain, { swap: 'drop' })).toBeNull();
    // Chiếu hết hàng cuối, tay chỉ có Choáng.
    const mate = withHand(setup('k7/8/8/8/8/8/5PPP/r5K1 w - - 0 1'), 'w', ['cool', 'stun'], { queue: ['cool'] });
    expect(weirdStatus(mate)).toMatchObject({ over: true, reason: 'checkmate' });
    expect(cardBlocked(mate, 'cool')).toBe('notYourTurn');
    expect(playAction(mate, { card: 'cool', hand: 0, targets: ['a8'] })).toBeNull();
    expect(playAction(mate, { swap: 'drop' })).toBeNull();
  });

  it('hết nước nhưng còn lá tính nước giải chiếu: ván chưa hết', () => {
    fake('weaken', removeEnemy);
    const mate = withHand(setup('k7/8/8/8/8/8/5PPP/r5K1 w - - 0 1'), 'w', ['weaken']);
    expect(weirdStatus(mate)).toEqual({ over: false, turn: 'w', check: true });
    const r = ok(mate, { card: 'weaken', hand: 0, targets: ['a1'] });
    expect(r.state.turn).toBe('b');
    expect(at(r.state, 'a1')).toBeNull();
    // Đã đánh lá trong lượt (lá không tính nước trước đó) thì không còn cứu được.
    const used = withCards(mate, (c) => ({ ...c, turnCard: true }));
    expect(weirdStatus(used)).toMatchObject({ over: true, reason: 'checkmate' });
  });

  it('dựng lại ván từ danh sách hành động lẫn nước và bài cho cùng trạng thái', () => {
    const start = game();
    const card = start.cards!.w.hand[0];
    const target = cardTargets(start, card)[0];
    const actions: WeirdAction[] = CARD_INFO_FREE(card)
      ? [{ card, hand: 0, ...(target?.length ? { targets: target } : {}), ...(card === 'reinforce' ? { piece: 'n' as const } : {}) }, { from: 'e2', to: 'e4' }, { from: 'e7', to: 'e5' }]
      : [{ card, hand: 0, ...(target?.length ? { targets: target } : {}), ...(card === 'reinforce' ? { piece: 'n' as const } : {}) }, ...(card === 'reinforce' ? [{ ghost: null }] : []), { from: 'e7', to: 'e5' }];
    function CARD_INFO_FREE(code: CardCode) {
      return !EFFECTS[code].costsMove;
    }
    const a = replayWeird(LOADOUTS, actions, 7, DECKS);
    const b = replayWeird(LOADOUTS, actions, 7, DECKS);
    expect(a.state).toEqual(b.state);
    expect(a.played).toHaveLength(actions.length);
    let s = start;
    for (const action of actions) s = ok(s, action).state;
    expect(a.state).toEqual(s);
    expect(() => replayWeird(LOADOUTS, [{ card: 'stun', hand: 9, targets: ['g8'] }], 7, DECKS)).toThrow('Hành động sai');
  });

  it('khoá thế cờ có turnCard', () => {
    const s = withHand(game(), 'w', ['cool']);
    const t = withCards(s, (c) => ({ ...c, turnCard: true }));
    expect(t.seen.at(-1)).not.toBe(s.seen.at(-1));
  });
});

describe('luật nước thừa kế (Struggle Round, lá cứu)', () => {
  it('Struggle Round không lên ngôi khi bên bị chiếu còn lá tính nước giải chiếu', () => {
    fake('weaken', removeEnemy);
    const mated = setup('k7/2R5/1K6/8/7p/8/8/8 w - - 0 1', { h4: ['struggle'] });
    const bare = ok(withHand(mated, 'b', []), { from: 'c7', to: 'c8' });
    expect(bare.events.some((e) => e.type === 'crown')).toBe(true);
    const saved = ok(withHand(mated, 'b', ['weaken']), { from: 'c7', to: 'c8' });
    expect(saved.events.some((e) => e.type === 'crown')).toBe(false);
    expect(saved.state.turn).toBe('b');
    expect(weirdStatus(saved.state)).toEqual({ over: false, turn: 'b', check: true });
    expect(ok(saved.state, { card: 'weaken', hand: 0, targets: ['c8'] }).state.turn).toBe('w');
  });

  it('lá không tính nước bị chặn khi hết nước đi mà còn lá tính nước cứu được', () => {
    fake('weaken', removeEnemy);
    const mate = setup('k7/8/8/8/8/8/5PPP/r5K1 w - - 0 1');
    const both = withHand(mate, 'w', ['cool', 'weaken']);
    expect(cardBlocked(both, 'cool')).toBe('noTarget');
    expect(playAction(both, { card: 'cool', hand: 0, targets: ['a8'] })).toBeNull();
    expect(cardBlocked(both, 'weaken')).toBeNull();
    // Còn nước đi thì lá không tính nước vẫn đánh được.
    expect(cardBlocked(withHand(game(), 'w', ['cool', 'weaken']), 'cool')).toBeNull();
  });
});
