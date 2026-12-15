import { describe, expect, it } from 'vitest';
import { parseSquare, type WeirdState } from './board';
import { CARD_CODES } from './cards/catalog';
import { withCards, withHand } from './cards/test-utils';
import type { CardCode, CardInput } from './cards/types';
import { analyseWeird, type WeirdAnalysis } from './engine';
import { playAction, type WeirdAction } from './game';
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
