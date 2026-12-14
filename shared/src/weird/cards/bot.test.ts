import { describe, expect, it } from 'vitest';
import type { Color } from '../../rules';
import type { WeirdState } from '../board';
import { chooseBotTurn, type BotLevel } from '../bot/levels';
import { searchWeirdBot } from '../bot/search';
import { analyseWeird } from '../engine';
import {
  isCardAction, isGhostAction, isMoveAction, isSwapAction, newWeirdGame, playAction, weirdStatus,
  type Played, type WeirdAction,
} from '../game';
import { PRESETS, presetFor } from '../loadout';
import { setup } from '../test-utils';
import { stateFromHintSnapshot, weirdHintSnapshot } from '../view';
import { botCardActions } from './bot';
import { DECK_PRESETS, MAX_PLAYED } from './catalog';
import { withCards, withHand } from './test-utils';
import type { CardCode, Deck } from './types';

/** Ngân sách nút nhỏ thay cho giờ để test nhanh và lặp lại được. */
const NODES = 60;
const ok = (state: WeirdState, action: WeirdAction): Played => {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`không làm được: ${JSON.stringify(action)} → ${r}`);
  return r;
};
const hands = (fen: string, w: readonly CardCode[], b: readonly CardCode[] = []) => withHand(withHand(setup(fen), 'w', w), 'b', b);
const turnOf = (state: WeirdState, level: BotLevel, random: () => number = () => 0.5, maxNodes = NODES) =>
  chooseBotTurn(weirdHintSnapshot(state), level, { random, maxNodes });
/** Áp cả lượt của máy trên trạng thái thật; mọi hành động phải hợp lệ. */
const applyAll = (state: WeirdState, actions: readonly WeirdAction[]) => actions.reduce((s, a) => ok(s, a).state, state);

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

describe('botCardActions', () => {
  it('mỗi lá tối đa `limit` bộ mục tiêu, mọi ứng viên đánh được bằng playAction', () => {
    // Trắng có Choáng, Lộ Diện, Trợ Quân, Tiếp Tế; Đen nhiều quân.
    const s = hands('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ['stun', 'expose', 'reinforce', 'supply', 'cool']);
    const list = botCardActions(s, 2);
    const count = (card: CardCode) => list.filter((a) => a.card === card).length;
    expect(count('stun')).toBe(2);
    expect(count('expose')).toBe(2);
    expect(count('reinforce')).toBe(2); // hàng 3 trống
    expect(count('supply')).toBe(1);
    expect(count('cool')).toBe(0); // không quân nào cháy
    for (const input of list) expect(playAction(s, input)).toBeTruthy();
  });

  it('Trợ Quân: chọn loại quân và ô theo điểm đánh giá nhanh (Hậu trước)', () => {
    const s = hands('4k3/p7/8/8/8/8/P7/4K3 w - - 0 1', ['reinforce']);
    const list = botCardActions(s, 3);
    expect(list).toHaveLength(3);
    expect(list.every((a) => a.piece === 'q')).toBe(true);
    for (const input of list) expect(playAction(s, input)).toBeTruthy();
  });

  it('đã đánh 1 lá lượt này hoặc đủ 10 lá: không có ứng viên', () => {
    const s = hands('4k3/p7/8/8/8/8/8/4K3 w - - 0 1', ['stun', 'supply']);
    expect(botCardActions(withHand(s, 'w', ['stun', 'supply'], { played: MAX_PLAYED }), 3)).toEqual([]);
    const used = ok(s, { card: 'supply', hand: 1 }).state;
    expect(botCardActions(used, 3)).toEqual([]);
  });
});

describe('chooseBotTurn', () => {
  it('máy có Choáng và người có Hậu sắp ăn Xe máy: máy cân nhắc Choáng (Trung bình/Khó chọn Choáng), áp được', () => {
    // Xe a8 của Đen bị Hậu d5 nhắm, không có đường thoát (a7 Tốt, b8 Tượng), không chặn được đường chéo; Vua b1 không bị Tượng chiếu.
    const s = hands('rb5k/p5pp/8/3Q4/8/8/8/1K6 b - - 0 1', [], ['stun']);
    for (const level of ['medium', 'hard'] as BotLevel[]) {
      const actions = turnOf(s, level, () => 0.5, 2000);
      expect(actions).toEqual([{ card: 'stun', hand: 0, targets: ['d5'] }]);
      const after = applyAll(s, actions);
      expect(after.turn).toBe('w');
      expect(after.board[35]).toMatchObject({ type: 'q', stun: 1 });
    }
  });

  it('Khó theo giờ (đồng hồ giả, không ngân sách nút): sau lá không tính nước, nước đi lấy từ tìm kiếm thật, không bỏ Hậu', () => {
    // Hậu d4 bị Tốt e5 đuổi (e5 được d6 giữ); Nxb5 ăn Tốt nhưng mất Hậu — chỉ chấm tĩnh 1 nước mới chọn Nxb5.
    const s = hands('6k1/8/3p4/1p2p3/3Q4/2N5/8/6K1 w - - 0 1', ['supply', 'cool', 'cool']);
    let t = 0;
    const clock = () => (t += 25);
    const actions = chooseBotTurn(weirdHintSnapshot(s), 'hard', { random: () => 0.5, now: clock });
    expect(actions[0]).toMatchObject({ card: 'supply' });
    const move = actions.at(-1)!;
    expect(move).toSatisfy(isMoveAction);
    const after = applyAll(s, actions);
    // Hậu không còn trong tầm Tốt đen ăn được.
    const queen = after.board.findIndex((p) => p?.type === 'q' && p.color === 'w');
    expect(queen).toBeGreaterThanOrEqual(0);
    expect([35, 37]).not.toContain(queen); // không ở d4 / f4 (Tốt e5 ăn)
    expect(move).not.toMatchObject({ from: 'c3', to: 'b5' });
  });

  it('không có lá: một nước đi như chooseBotMove', () => {
    const s = setup('4k3/7p/8/3q4/8/2N5/8/4K3 w - - 0 1');
    expect(turnOf(s, 'hard', () => 0.5, 2000)).toEqual([{ from: 'c3', to: 'd5', via: 'normal' }]);
  });

  it('Lượt Ma của máy: mỗi lượt kết thúc bằng đúng một nước giả, không bao giờ nước thật', () => {
    const s = hands('k7/p7/8/8/8/8/P7/4K1N1 w - - 0 1', ['ghost']);
    // Dễ với random() = 0 luôn dùng lá: Lượt Ma rồi nước giả ngay trong lượt đó.
    let state = s;
    let actions = turnOf(state, 'easy', () => 0);
    expect(actions[0]).toMatchObject({ card: 'ghost', hand: 0 });
    for (let turn = 0; turn < 3; turn++) {
      expect(actions.filter(isGhostAction)).toHaveLength(1);
      expect(actions.at(-1)).toSatisfy(isGhostAction);
      expect(actions.some(isMoveAction)).toBe(false);
      state = applyAll(state, actions);
      expect(state.turn).toBe('b');
      state = ok(state, turn % 2 === 0 ? { from: 'a8', to: 'b8' } : { from: 'b8', to: 'a8' }).state;
      if (turn < 2) {
        expect(state.cards!.ghost?.color).toBe('w');
        for (const level of ['easy', 'medium', 'hard'] as BotLevel[]) {
          const plan = turnOf(state, level);
          expect(plan.filter(isGhostAction)).toHaveLength(1);
          expect(plan.at(-1)).toSatisfy(isGhostAction);
          expect(plan.some(isMoveAction)).toBe(false);
        }
        actions = turnOf(state, 'medium');
      }
    }
    // Hết 3 lượt: Lượt Ma kết thúc đầu lượt kế, máy đi nước thật.
    expect(state.cards!.ghost).toBeNull();
    expect(turnOf(state, 'medium').at(-1)).toSatisfy(isMoveAction);
  });

  it('Sương Mù của Trắng che hết quân trừ Vua (Trắng K+R hàng 1–4), máy cầm Đen: vẫn có lượt hợp lệ, không treo', () => {
    const s = withCards(setup('4k3/8/8/8/8/8/R7/4K3 b - - 0 1'), (c) => ({ ...c, fog: { color: 'w', left: 4 } }));
    expect(weirdStatus(s).over).toBe(false);
    for (const level of ['easy', 'medium', 'hard'] as BotLevel[]) {
      const actions = turnOf(s, level);
      expect(actions.length).toBeGreaterThan(0);
      expect(applyAll(s, actions).turn).toBe('w');
    }
    // Bot vẫn đi; gợi ý không dùng bàn đang thiếu quân để kết luận.
    expect(analyseWeird(s, { mode: 'hint' })).toMatchObject({ limitedBy: 'fog', best: null, score: null });
  });

  it('chấm lá tính nước trong góc nhìn máy (tới lượt đối thủ) khi Sương Mù đối thủ che quân: vẫn có ứng viên', () => {
    // Vua Trắng e5 ngoài vùng sương, Xe a2 trong sương: góc nhìn Đen chỉ còn hai Vua.
    const s = withCards(setup('4k3/8/8/4K3/8/8/R7/8 b - - 0 1'), (c) => ({ ...c, fog: { color: 'w', left: 4 } }));
    const view = stateFromHintSnapshot(weirdHintSnapshot(s));
    // Như sau một lá tính nước của Đen: tới lượt Trắng, vẫn là góc nhìn của Đen.
    const afterCard: WeirdState = { ...view, turn: 'w' };
    expect(searchWeirdBot(afterCard, { maxNodes: NODES }).candidates).toEqual([]);
    expect(searchWeirdBot(afterCard, { maxNodes: NODES, viewer: 'b' }).candidates.length).toBeGreaterThan(0);
    // Máy cầm Đen với lá tính nước (Trợ Quân) vẫn chấm và đi được.
    const carded = withHand(s, 'b', ['reinforce']);
    for (const level of ['medium', 'hard'] as BotLevel[]) {
      const actions = turnOf(carded, level);
      expect(actions.length).toBeGreaterThan(0);
      expect(applyAll(carded, actions).turn).toBe('w');
    }
  });

  it('máy không mô phỏng bài của người: tay người chỉ là số lá, nội dung khác nhau cho cùng lượt', () => {
    const base = hands('rb5k/p5pp/8/3Q4/8/8/8/1K6 b - - 0 1', ['cool', 'cool'], ['stun']);
    const other = withHand(base, 'w', ['stun', 'weaken'], { queue: ['fog'] });
    const same = withHand(base, 'w', ['cool', 'cool'], { queue: ['supply'] });
    expect(weirdHintSnapshot(other)).toEqual(weirdHintSnapshot(same));
    expect(weirdHintSnapshot(other).cards!.w.hand).toEqual(['supply', 'supply']);
    expect(turnOf(other, 'medium', () => 0.5, 300)).toEqual(turnOf(same, 'medium', () => 0.5, 300));
  });

  it('đổi bài: lá chờ tốt hơn lá kém nhất trên tay thì đổi trước khi đi', () => {
    const s = hands('4k3/p7/8/8/8/8/8/4K3 w - - 0 1', ['supply', 'cool', 'cool', 'cool', 'cool']);
    const queued = withHand(s, 'w', ['supply', 'cool', 'cool', 'cool', 'cool'], { queue: ['reinforce'] });
    const actions = turnOf(queued, 'medium');
    expect(actions[0]).toEqual({ swap: 0 });
    applyAll(queued, actions);
  });

  it('không đánh quá 1 lá mỗi lượt; đủ 10 lá thì không đánh nữa', () => {
    const s = hands('4k3/p7/8/8/8/8/8/4K3 w - - 0 1', ['supply', 'reinforce', 'stun']);
    for (const level of ['easy', 'medium', 'hard'] as BotLevel[]) {
      for (const r of [0, 0.5]) {
        expect(turnOf(s, level, () => r).filter(isCardAction).length).toBeLessThanOrEqual(1);
        const full = withHand(s, 'w', ['supply', 'reinforce', 'stun'], { played: MAX_PLAYED });
        expect(turnOf(full, level, () => r).filter(isCardAction)).toEqual([]);
      }
    }
  });
});

describe('máy dùng bài tự đấu', () => {
  const LEVELS: BotLevel[] = ['easy', 'medium', 'hard'];
  /** Bộ nhiều lá ẩn (Sương Mù, Lượt Ma) để thử luật va chạm và nước giả trong tự đấu. */
  const HIDDEN: Deck = [
    ...Array<CardCode>(3).fill('fog'), ...Array<CardCode>(3).fill('ghost'), ...Array<CardCode>(3).fill('stun'),
    ...Array<CardCode>(3).fill('reinforce'), ...Array<CardCode>(3).fill('expose'), ...Array<CardCode>(3).fill('weaken'),
    ...Array<CardCode>(2).fill('shiftTile'),
  ];
  for (let seed = 1; seed <= 5; seed++) {
    it(`hạt giống ${seed}: 30 lượt máy-đấu-máy với bộ bài, mọi hành động áp được bằng playAction`, () => {
      const decks = seed > 3 ? { w: HIDDEN, b: HIDDEN } : { w: DECK_PRESETS[seed % 2].deck, b: DECK_PRESETS[(seed + 1) % 2].deck };
      let state = newWeirdGame({ w: presetFor('w', PRESETS[seed % PRESETS.length]), b: presetFor('b', PRESETS[0]) }, { seed, decks });
      const random = lcg(seed);
      const playedBy: Record<Color, number> = { w: 0, b: 0 };
      let cardsUsed = 0;
      for (let turn = 0; turn < 30 && !weirdStatus(state).over; turn++) {
        const side = state.turn;
        // Dễ thường xuyên dùng bài (random thấp) để thử nhiều lá.
        const level = LEVELS[turn % 3];
        const actions = turnOf(state, level, random);
        expect(actions.length).toBeGreaterThan(0);
        expect(actions.filter(isCardAction).length).toBeLessThanOrEqual(1);
        // Đổi bài không kết thúc lượt nên không bao giờ đứng cuối.
        expect(isSwapAction(actions.at(-1)!)).toBe(false);
        const before = state.cards![side].played;
        state = applyAll(state, actions);
        expect(state.cards![side].played - before).toBe(actions.filter(isCardAction).length);
        playedBy[side] += actions.filter(isCardAction).length;
        cardsUsed += actions.filter(isCardAction).length;
        expect(state.cards![side].played).toBe(playedBy[side]);
        expect(state.cards![side].played).toBeLessThanOrEqual(MAX_PLAYED);
        // Lượt máy kết thúc (đổi bên), trừ khi còn nửa nước thêm của Force Castle.
        if (state.extra === null) expect(state.turn).not.toBe(side);
      }
      expect(cardsUsed).toBeGreaterThan(0);
    }, 60_000);
  }
});

