import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from './board';
import { CARD_CODES } from './cards/catalog';
import { withCards, withHand } from './cards/test-utils';
import type { CardCode, CardInput } from './cards/types';
import { evaluateWeirdPosition } from './evaluate';
import { analyseWeird, type WeirdAnalysis } from './engine';
import { playAction, type WeirdAction } from './game';
import { stateFromHintSnapshot, weirdPublicSnapshot } from './view';
import { setup, withWeather } from './test-utils';

const options = { mode: 'review', profile: 'browser', now: () => 0, maxDepth: 1 } as const;
const inputs: Record<CardCode, Omit<CardInput, 'hand' | 'card'>> = {
  cool: { targets: ['h7'] }, shorten: { targets: ['d4'] }, weaken: {}, cleanse: { targets: ['h2'] },
  breakTile: { targets: ['d4'] }, shiftTile: { targets: ['d4', 'd3'] }, stun: { targets: ['h7'] },
  expose: { targets: ['h7', 'a8'] }, reinforce: { targets: ['a1'], piece: 'n' }, fog: {}, revive: { targets: ['g1'] },
};
const base = withWeather(setup('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1', {}, {
  h7: { weak: 2 }, h2: { chill: 2 },
}), { kind: 'ice', tiles: [{ skill: 'wall', squares: [parseSquare('d4')!], left: 4 }] });

function apply(s: WeirdState, action: WeirdAction) {
  const result = playAction(s, action);
  if (!result || result === 'forbidden') throw new Error('Invalid action: ' + JSON.stringify(action));
  return result.state;
}

describe('Review: lá đã đánh so với giữ lá ở cùng thế', () => {
  it.each(CARD_CODES)('%s: hoàn tất đúng một lượt ở cả hai nhánh; phát lại được từ bàn gốc', (card) => {
    const state = withHand(base, 'w', ['cool', card]);
    const played = { card, hand: 1, ...inputs[card] };
    const result = analyseWeird(state, { ...options, played, evaluate: (s) => {
      if (s === state) return 0;
      expect(s.weather?.ply).toBe(1);
      expect(s.turn).toBe('b');
      return s.cards!.w.played === 1 ? 37 : -12;
    } });
    expect(result).toMatchObject({ depth: 1, score: 37, playedScore: 37, keepCard: { score: -12 }, specialActions: true });
    expect(result.actionLine?.[0]).toEqual(played);
    expect(result.actionLine!.reduce(apply, state).weather?.ply).toBe(1);
    expect(apply(state, result.keepCard!.move).cards!.w.played).toBe(0);
    if (card === 'reinforce') expect(result.actionLine?.[1]).toHaveProperty('ghost');
  });

  it('dùng điểm chính xác cho cả hai phía ngay cả khi giữ lá tốt hơn, không đảo dấu của Đen', () => {
    const state = withHand(setup('k7/7p/8/8/8/8/7P/4K1N1 b - - 0 1'), 'b', ['stun']);
    const played = { card: 'stun', hand: 0, targets: ['h2'] } as const;
    // A cutoff using the strong hold branch as alpha could return -5 instead of -120.
    const result = analyseWeird(state, { ...options, maxDepth: 2, played, evaluate: (s, side) => {
      expect(side).toBe('b');
      if (s.cards!.b.played === 0) return 80;
      return s.board[parseSquare('f3')!]?.type === 'n' ? -120 : -5;
    } });
    expect(result).toMatchObject({ depth: 2, score: 80, playedScore: -120, keepCard: { score: 80 } });
    expect(result.best).toEqual(result.keepCard!.move);
    expect(result.line.reduce(apply, state).turn).toBe('b');
  });

  it('lá miễn phí giữa Lượt Ma so với nước giả hoặc bỏ qua, không bịa nước bàn', () => {
    const initial = withHand(base, 'w', ['reinforce', 'cool']);
    const ghost = apply(initial, { card: 'reinforce', hand: 0, targets: ['a1'], piece: 'n' });
    const second = apply(apply(ghost, { ghost: null }), { from: 'a8', to: 'b8' });
    const played = { card: 'cool', hand: 0, targets: ['h7'] } as const;
    const r = analyseWeird(second, { ...options, played, evaluate: (s) => s.cards!.w.played });
    expect(r).toMatchObject({ depth: 1, playedScore: 2, keepCard: { score: 1 } });
    expect(r.keepCard!.move).toHaveProperty('ghost');
    expect(r.actionLine?.[1]).toHaveProperty('ghost');
    expect(r.actionLine!.reduce(apply, second).turn).toBe('b');
  });

  it('giải quyết lựa chọn Phục Sinh trước khi tính điểm cuối lượt ở cả hai nhánh', () => {
    const start = withHand(setup('8/3r3p/2k5/8/R2Q4/8/8/4K3 w - - 0 1'), 'w', ['revive', 'cool']);
    const marked = apply(start, { card: 'revive', hand: 0, targets: ['d4'] });
    const state = apply(apply(marked, { from: 'e1', to: 'f1' }), { from: 'd7', to: 'd4' });
    const played = { card: 'cool', hand: 0, targets: ['h7'] } as const;
    const r = analyseWeird(state, { ...options, played, evaluate: (s) => {
      expect(s.cards!.pendingRevive).toBeNull();
      return 100 * s.cards!.reviveSeq + s.cards!.w.played;
    } });
    expect(r).toMatchObject({ depth: 1, playedScore: 102, keepCard: { score: 101 } });
    expect(r.actionLine?.[2]).toHaveProperty('revive');
    expect(r.actionLine!.reduce(apply, state).cards!.skipTurns.w).toBe(true);
  });

  it('xử lý cả lượt Xe bổ sung của Force Castle trong cùng độ sâu', () => {
    const state = withHand(setup('4kr2/8/8/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] }), 'w', ['cool']);
    const played = { card: 'cool', hand: 0, targets: ['e8'] } as const;
    const r = analyseWeird(state, { ...options, played, evaluate: (s) => {
      expect(s.extra).toBeNull();
      return (s.board[parseSquare('g1')!]?.type === 'k' ? 100 : 0) + s.cards!.w.played;
    } });
    expect(r).toMatchObject({ depth: 1, playedScore: 101, keepCard: { score: 100 } });
    expect(r.actionLine?.[1]).toMatchObject({ via: 'forceCastle' });
    expect(r.actionLine!.reduce(apply, state).turn).toBe('b');
  });

  it('bỏ lượt do Phục Sinh không làm cả hai nhánh đi thêm khi đã hết độ sâu', () => {
    const state = withCards(withHand(base, 'w', ['stun']), (c) => ({ ...c, skipTurns: { w: false, b: true } }));
    const played = { card: 'stun', hand: 0, targets: ['h7'] } as const;
    const result = analyseWeird(state, { ...options, played, evaluate: (s) => s.weather!.ply });
    expect(result).toMatchObject({ playedScore: 2, keepCard: { score: 2 } });
    expect(apply(state, played).turn).toBe('w');
  });

  it('không ghép nửa vòng với điểm vòng trước khi hết ngân sách', () => {
    const state = withHand(base, 'w', ['cool']);
    const played = { card: 'cool', hand: 0, targets: ['h7'] } as const;
    const one = analyseWeird(state, { ...options, played });
    const two = analyseWeird(state, { ...options, played, maxDepth: 2 });
    expect(two.depth).toBe(2);
    const incomplete = analyseWeird(state, { ...options, played, maxNodes: one.nodes - 1 });
    expect(incomplete.depth).toBe(0);
    expect(incomplete.playedScore).toBeUndefined();
    expect(incomplete.keepCard).toBeUndefined();
    const progress: WeirdAnalysis[] = [];
    const result = analyseWeird(state, { ...options, played, maxDepth: 2, maxNodes: two.nodes - 1,
      onIteration: (iteration) => progress.push(iteration) });
    expect(progress).toEqual([one]);
    expect(result).toEqual({ ...one, nodes: two.nodes - 1 });
  });

  it('không so sánh lá sai, hành động bắt buộc, không có nước giữ lá hoặc Hint', () => {
    const state = withHand(base, 'w', ['stun']);
    const played = { card: 'stun', hand: 0, targets: ['h7'] } as const;
    for (const invalid of [{ ...played, hand: 1 }, { ...played, targets: ['a8'] }]) {
      const result = analyseWeird(state, { ...options, played: invalid });
      expect(result.keepCard).toBeUndefined();
      expect(result.playedScore).toBeUndefined();
    }
    const forced = withHand(setup('8/3p4/8/8/8/6q1/5k2/7K w - - 0 1'), 'w', ['reinforce']);
    const card = { card: 'reinforce', hand: 0, targets: ['a1'], piece: 'r' } as const;
    expect(analyseWeird(forced, { ...options, played: card }).keepCard).toBeUndefined();
    const hint = analyseWeird(state, { ...options, mode: 'hint', played });
    expect(hint).toEqual(analyseWeird(state, { ...options, mode: 'hint' }));
  });
});

it('thanh công khai giữ lượt bỏ sau Phục Sinh, giấu bài và vẫn cho giải chiếu', () => {
  const base = setup('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1');
  const snapshot = weirdPublicSnapshot(withCards(withHand(base, 'w', ['stun']), cards => ({
    ...cards, skipTurns: { w: false, b: true },
  })));
  expect(snapshot.cards).toMatchObject({ w: { hand: [], queue: [], deck: [] }, b: { hand: [], queue: [], deck: [] },
    rng: 0, lists: { w: [], b: [] } });
  const state = stateFromHintSnapshot(snapshot);
  const result = analyseWeird(state, { mode: 'public', maxDepth: 1, evaluate: s => s.turn === 'w' ? 25 : -25 });
  expect(result.score).toBe(25);
  const check = withCards(setup('k7/7p/8/8/8/8/7P/1R2K3 w - - 0 1'), cards => ({
    ...cards, skipTurns: { w: false, b: true },
  }));
  const next = apply(stateFromHintSnapshot(weirdPublicSnapshot(check)), { from: 'b1', to: 'a1' });
  expect(next.turn).toBe('b');
  expect(next.cards?.skipTurns.b).toBe(false);
});

it.each(CARD_CODES)('%s: dùng bộ chấm thật để so với nhánh giữ độc lập, không gắn nhãn nước bàn', card => {
  const state = withHand(base, 'w', [card]);
  const played = { card, hand: 0, ...inputs[card] };
  const config = { ...options, maxDepth: 2, maxNodes: 8192 };
  const hold = analyseWeird(state, config);
  const pair = analyseWeird(state, { ...config, played, explain: true });
  expect(pair.depth).toBe(2);
  expect(pair.depth).toBe(hold.depth);
  expect(pair.keepCard).toEqual({ move: hold.best, score: hold.score });
  expect(pair.playedScore).toBeTypeOf('number');
  expect(pair.score).toBe(Math.max(hold.score!, pair.playedScore!));
  expect(pair.review).toBeUndefined();
  expect(pair.specialActions).toBe(true);
  expect(pair.breakdown!.current + pair.breakdown!.forecast!).toBe(pair.score);
  const line = pair.actionLine ?? pair.line;
  expect(line[0]).toEqual(pair.playedScore! > hold.score! ? played : hold.best);
  expect(line.reduce(apply, state).weather!.ply).toBeGreaterThanOrEqual(2);
});

it('lá miễn phí trước cùng đòn chiếu hết không bị tính thêm một lượt', () => {
  const state = withHand(setup('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1'), 'w', ['cool']);
  const played = { card: 'cool', hand: 0, targets: ['g1'] } as const;
  const result = analyseWeird(state, { ...options, played });
  expect(result.keepCard?.move).toMatchObject({ from: 'a1', to: 'a8' });
  expect(result.playedScore).toBe(result.keepCard!.score);
});

it('không chốt điểm giữa nước ăn lại và chọn ô Phục Sinh ở cuối biến chiến thuật (ván 80)', () => {
  const state = withCards(setup('r1r4k/8/8/8/8/5B2/8/6K1 w - - 0 1', {}, { a8: { revive: 1 } }));
  const played = { from: 'f3', to: 'a8' };
  const prompt = apply(apply(state, played), { from: 'c8', to: 'a8' });
  const squares = prompt.cards!.pendingRevive!.squares.map(nameOf);
  const outcomes = [null, ...squares].map(revive => evaluateWeirdPosition(apply(prompt, { revive }), 'w'));
  const result = analyseWeird(state, { ...options, played, maxNodes: 4096 });
  // Đen chọn phương án bất lợi nhất cho Trắng. Ăn Xe rồi mất Tượng không còn đứng đầu.
  expect(result.playedScore).toBe(Math.min(...outcomes));
  expect(result.score).toBeGreaterThan(result.playedScore!);
  expect(result.specialActions).toBe(true);
  expect(result.review).toBeUndefined();
});

it('Trợ Quân đảo chiều điểm so với giữ lá, không gán nhãn nước bàn', () => {
  const state = withHand(setup('7k/7p/8/8/8/8/8/K7 w - - 0 1'), 'w', ['reinforce']);
  const played = { card: 'reinforce', hand: 0, piece: 'n', targets: ['b3'] } as const;
  const config = { ...options, maxDepth: 3, maxNodes: 4096 };
  const result = analyseWeird(state, { ...config, played });
  expect(result.depth).toBe(3);
  expect(result.keepCard?.score).toBe(analyseWeird(state, config).score);
  expect(result.keepCard!.score).toBeLessThan(0);
  expect(result.playedScore).toBeGreaterThan(0);
  expect(result.score).toBe(result.playedScore);
  expect(result.actionLine?.[0]).toEqual(played);
  expect(result.review).toBeUndefined();
});

it('chỉ báo lượt thực sự phải bỏ sau Phục Sinh, không tính lượt giải chiếu', () => {
  const board = setup('7k/7p/8/8/8/8/8/R6K w - - 0 1');
  const state = withCards(board, c => ({ ...c, skipTurns: { w: false, b: true } }));
  const move = (to: string) => analyseWeird(state, { ...options, played: { from: 'a1', to } });
  expect(move('a2').review?.skipped).toEqual(['b']);
  expect(move('a8').review?.skipped).toBeUndefined();
  expect(move('a8').review).toBeDefined();
});
