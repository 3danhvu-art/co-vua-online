import { describe, expect, it } from 'vitest';
import type { WeirdState } from './board';
import { withCards, withHand } from './cards/test-utils';
import { analyseWeird } from './engine';
import { evaluateWeirdPosition } from './evaluate';
import { playAction, toMoveInput, weirdStatus, type WeirdAction } from './game';
import { mateAfterDefense } from './reviewDanger';
import { ghostLeafKey } from './reviewLeaves';
import { setup } from './test-utils';

function apply(s: WeirdState, action: WeirdAction) {
  const step = playAction(s, action);
  if (!step || step === 'forbidden') throw Error(JSON.stringify(action));
  return step.state;
}

describe('Review ở giới hạn độ sâu', () => {
  it('xác nhận chiếu hết bằng luật thật và phân biệt hết ngân sách', () => {
    const s = setup('7k/8/5KQ1/8/8/8/8/8 w - - 0 1');
    expect(mateAfterDefense(s, () => false)).toBeNull();
    const check = mateAfterDefense(s, () => true)!;
    const end = apply(s, toMoveInput(check));
    expect(weirdStatus(end)).toEqual({ over: true, reason: 'checkmate', winner: 'w' });
    expect(mateAfterDefense(end, () => true)).toBeUndefined();
    expect(mateAfterDefense({ ...s, halfmove: 100 }, () => true)).toBeUndefined();
  });

  it('không kết luận chiếu hết khi Vua có đường thoát', () => {
    const s = setup('7k/8/8/8/8/8/8/K1R5 w - - 0 1');
    expect(mateAfterDefense(s, () => true)).toBeUndefined();
  });

  it('chỉ dùng chung điểm tĩnh của nước giả khi bàn thật và thời gian chờ trùng nhau', () => {
    const root = withHand(setup('kq6/p7/8/8/8/8/7P/4K3 w - - 0 1'), 'w', ['reinforce']);
    const played = { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'q' } as const;
    const placed = apply(root, played);
    const wait = apply(placed, { ghost: null });
    const fake = apply(placed, { ghost: { from: 'h2', to: 'h3' } });
    expect(wait.seen.at(-1)).not.toBe(fake.seen.at(-1));
    expect(ghostLeafKey(wait)).toBeDefined();
    expect(ghostLeafKey(fake)).toBe(ghostLeafKey(wait));
    expect(evaluateWeirdPosition(fake, 'w')).toBe(evaluateWeirdPosition(wait, 'w'));
    const later = withCards(fake, c => ({ ...c, ghost: { ...c.ghost!, turns: 1 } }));
    expect(ghostLeafKey(later)).not.toBe(ghostLeafKey(wait));
    const opts = { mode: 'review', profile: 'browser', now: () => 0, maxDepth: 1, played } as const;
    const r = analyseWeird(root, opts);
    expect(r.reusedLeaves).toBeGreaterThan(0);
    expect(r.playedScore).toBe(evaluateWeirdPosition(wait, 'w'));
    expect(analyseWeird(root, { ...opts, evaluate: evaluateWeirdPosition }).reusedLeaves).toBeUndefined();
    // A real repetition must override the cached score from passing.
    const key = fake.seen.at(-1)!;
    const repeated = { ...root, seen: [key, key, ...root.seen] };
    expect(weirdStatus(apply(apply(repeated, played), { ghost: { from: 'h2', to: 'h3' } })))
      .toEqual({ over: true, winner: null, reason: 'threefold' });
    expect(r.playedScore).toBeLessThan(0);
    expect(analyseWeird(repeated, opts).playedScore).toBe(0);
  });
});
