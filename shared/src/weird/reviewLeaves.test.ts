import { describe, expect, it } from 'vitest';
import { withCards, withHand } from './cards/test-utils';
import { analyseWeird, type WeirdAnalysis } from './engine';
import { evaluateWeirdPosition } from './evaluate';
import { advanceWeird, legalMoves, playAction } from './game';
import { staticProjection, staticValue, staticScore } from './reviewLeaves';
import { setup, withWeather } from './test-utils';

const fen = 'r6k/8/8/8/8/8/5PPP/1N4K1 w - - 0 1';
const normal = withCards(setup(fen, { b1: ['shield'] }));
const clear = withWeather(normal, { kind: 'lava' });

describe('Dùng lại điểm tĩnh khi so sánh thẻ', () => {
  it('tách đúng điểm cháy của cả hai phe khi lộ kỹ năng và đổi tay bài', () => {
    const hot = withWeather(withHand(setup(fen, { b1: ['shield'] },
      { b1: { burn: 3, shown: ['shield'] }, a8: { burn: 1 } }), 'w', ['cleanse']), { kind: 'lava' });
    for (const side of ['w', 'b'] as const) {
      const a = staticProjection(clear, side)!;
      const b = staticProjection(hot, side)!;
      expect(a.key).toEqual(b.key);
      expect(a.offset).not.toBe(b.offset);
      expect(evaluateWeirdPosition(clear, side) - a.offset + b.offset).toBe(evaluateWeirdPosition(hot, side));
    }
  });

  it('không gộp khi cháy có thể gây chết quân, còn dự báo, địa hình hoặc thay đổi hiệu ứng', () => {
    const burning = (burn: number) => withWeather(withCards(setup(fen, { b1: ['shield'] }, { b1: { burn } })), { kind: 'lava' });
    const key = (s: typeof clear) => staticProjection(s, 'w')!.key;
    expect(key(burning(4))).not.toEqual(key(clear));
    for (const patch of [{ pending: { skill: 'rock', at: 2, squares: [1] } },
      { tiles: [{ skill: 'carpet', squares: [1], left: 2 }] }] as const) {
      const weather = { kind: 'lava' as const, ...patch };
      expect(key(withWeather(burning(2), weather))).not.toEqual(key(withWeather(clear, weather)));
    }
    for (const patch of [{ wait: 1 }, { stun: 1 }, { revive: 1 }, { spent: ['shield'] }] as const)
      expect(key(withCards(setup(fen, { b1: ['shield'] }, { b1: patch })))).not.toBe(key(normal));
    expect(staticProjection(withCards(normal, c => ({ ...c, skipTurns: { w: true, b: false } })), 'w')).toBeUndefined();
    expect(staticProjection(withCards(setup(fen, {}, { b1: { masked: true } })), 'w')).toBeUndefined();
  });

  const s = withHand(withHand(setup('7k/7p/8/8/8/8/7P/R5K1 w - - 0 1'),
    'w', ['expose'], { queue: [] }), 'b', [], { queue: [] });
  const opts = { mode: 'review', profile: 'browser', maxDepth: 3, maxNodes: 4096, now: () => 0,
    played: { card: 'expose', hand: 0, targets: ['h7', 'h8'] } } as const;

  it('xét hòa lặp thế trước khi dùng lại điểm của nhánh giữ lá', () => {
    const cast = playAction(s, opts.played);
    if (!cast || cast === 'forbidden') throw Error('Không thể đánh Lộ Diện');
    // Simulate two previous occurrences of every child after casting.
    // Holding the card preserves the same board but changes the repetition key.
    const history = legalMoves(cast.state).flatMap(m => {
      const key = advanceWeird(cast.state, m).state.seen.at(-1)!;
      return [key, key];
    });
    const result = analyseWeird({ ...s, seen: [...history, ...s.seen] }, { ...opts, maxDepth: 1 });
    expect(result.playedScore).toBe(0);
    expect(result.keepCard?.score).toBeGreaterThan(0);
    expect(result.score).toBe(result.keepCard?.score);
  });

  it('chỉ công bố vòng đã chấm đủ cả đánh và giữ bài khi hết giờ', () => {
    const rounds: WeirdAnalysis[] = [];
    const full = analyseWeird(s, { ...opts, onIteration: r => rounds.push(r) });
    expect(full.depth).toBe(3);
    expect(full.reusedLeaves).toBeGreaterThan(0);
    expect(full.reusedLeaves).toBeLessThanOrEqual(opts.maxNodes);
    const hold = analyseWeird(s, { ...opts, played: undefined });
    expect(hold.reusedLeaves).toBeUndefined();
    expect(full.keepCard?.score).toBe(hold.score);
    expect(full.playedScore).toBe(hold.score);
    let expired = false;
    const timed = analyseWeird(s, { ...opts, now: () => expired ? 5000 : 0,
      onIteration: r => { expired = r.depth === 2; } });
    expect(timed.nodes).toBeLessThan(full.nodes);
    expect(timed).toMatchObject({ depth: 2, score: rounds[1].score, keepCard: rounds[1].keepCard,
      playedScore: rounds[1].playedScore });
  });
});

it('làm tròn dự phòng sau khi cộng dấu Phục Sinh và kỹ năng của đúng phe', () => {
  const make = (revive: number) => withCards(setup('r6k/8/8/8/8/8/5PPP/1N4K1 w - - 0 1',
    { b1: ['boom'], a8: ['shield'] }, { b1: { revive }, f2: { revive: 1 }, a8: { revive: 1 } }));
  const unmarked = make(0), marked = make(2);
  const a = staticProjection(unmarked, 'w', true)!, b = staticProjection(marked, 'w', true)!;
  expect(b.key).toEqual(a.key);
  expect(staticProjection(marked, 'b', true)!.key).not.toBe(staticProjection(unmarked, 'b', true)!.key);
  expect(staticScore(marked, staticValue(unmarked, 'w', a), b)).toBe(evaluateWeirdPosition(marked, 'w'));
  expect(staticScore(unmarked, staticValue(marked, 'w', b), a)).toBe(evaluateWeirdPosition(unmarked, 'w'));
});
