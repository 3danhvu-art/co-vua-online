import { describe, expect, it } from 'vitest';
import { abilityCases, capture } from '../../training/fixtures/ability-v2';
import type { AbilityCode, WeirdState } from './board';
import { withCards } from './cards/test-utils';
import { analyseWeird, MATE } from './engine';
import { evaluateWeirdPosition } from './evaluate';
import { advanceWeird, legalMoves } from './game';
import { setup, withWeather } from './test-utils';

const review = (state: WeirdState) => analyseWeird(state, { mode: 'review', maxDepth: 1, explain: true }).breakdown!;
const sample = (code: AbilityCode) => {
  const { fen, loadout } = abilityCases.find((entry) => entry.ability === code)!;
  return setup(fen, loadout);
};
const sum = (values: Record<string, number>) => Object.values(values).reduce((a, b) => a + b, 0);

describe('Giải thích điểm WeirdChess', () => {
  it.each(abilityCases)('$ability khớp điểm engine và phép thử bỏ riêng kỹ năng', ({ fen, loadout, ability }) => {
    const state = setup(fen, loadout);
    const options = { mode: 'review', maxDepth: 1 } as const;
    const { breakdown, ...analysis } = analyseWeird(state, { ...options, explain: true });
    expect(analysis).toEqual(analyseWeird(state, options));
    const { factors, current, forecast, impacts } = breakdown!;
    expect(sum(factors)).toBe(current);
    expect(current).toBe(evaluateWeirdPosition(state, 'w'));
    if (analysis.score === null) throw new Error('Expected a scored position');
    if (Math.abs(analysis.score) < MATE / 2) {
      expect(current + forecast!).toBe(state.turn === 'w' ? analysis.score : -analysis.score);
    } else expect(forecast).toBeNull();

    const item = impacts.find((row) => 'ability' in row.source && row.source.ability === ability)!;
    expect(sum(item.factors)).toBe(item.score);
    const without = setup(fen, { ...loadout, [item.square]: loadout[item.square].filter((a) => a !== ability) });
    expect(item.score).toBe(evaluateWeirdPosition(state, item.color) - evaluateWeirdPosition(without, item.color));
    expect(analyseWeird(state, { mode: 'public', maxDepth: 1, explain: true }).breakdown!.impacts).toEqual([]);
  });

  it('Shield giữ quân, làm mất lượt bên tấn công nhưng khóa quân được cứu', () => {
    const state = sample('shield');
    const [shield] = review(state).impacts;
    expect(shield.color).toBe('b');
    expect(shield.factors.risk).toBeGreaterThan(0);
    expect(shield.factors.tempo).toBeGreaterThan(0);
    expect(shield.factors.restriction).toBeLessThan(0);
    const blocked = advanceWeird(state, legalMoves(state).find((move) => move.to === 35)!).state;
    const after = review(blocked);
    expect(after.impacts).toHaveLength(1);
    expect(after.impacts[0].source).toEqual({ effect: 'wait', remaining: 1 });
    expect(after.impacts[0].destinations).toBeLessThan(0);
    expect(after.factors.tempo).toBe(0);
    expect(after.factors.reserve).toBe(0);
  });

  it('không cộng hai lần khi Break xuyên Shield, ẩn trang bị và lịch ẩn trong phần giải thích', () => {
    const state = sample('break');
    const result = review(state);
    const shield = result.impacts.find((row) => row.square === 'd5')!;
    expect(shield.score).toBe(0);
    const options = { mode: 'hint', maxDepth: 1, explain: true } as const;
    const hint = analyseWeird(withWeather(state, { kind: 'lava', rng: 71, next: 19 }), options);
    const plain = withWeather(setup(capture, { c3: ['break'] }), { kind: 'lava', rng: 234, next: 18 });
    expect(hint).toEqual(analyseWeird(plain, options));
    expect(hint.breakdown!.impacts.map((row) => row.source)).toEqual([{ ability: 'break' }]);
    expect(hint.breakdown!.impacts[0].score).toBe(0);
  });

  it('tách lượt Xe có thể nhận, lượt đang có và lượt đã bỏ qua', () => {
    const state = sample('castle');
    const extra = advanceWeird(state, legalMoves(state).find((move) => move.kind === 'forceCastle')!).state;
    const done = advanceWeird(extra, legalMoves(extra).find((move) => move.kind === 'pass')!).state;
    expect(review(state).factors.extra).toBeGreaterThan(0);
    expect(review(extra).factors.extra).toBeGreaterThan(0);
    expect(review(done).factors.extra).toBe(0);
    expect(review(done).factors.tempo).toBe(0);
  });

  it('chỉ ghi mất lượt khi toàn bên buộc phải chờ, không cộng chồng choáng và chờ', () => {
    const fen = '6k1/8/8/8/3R4/8/8/7K w - - 0 1';
    const held = (wait: number) => setup(fen, {}, { h1: { stun: 1 }, d4: { stun: 2, wait } });
    expect(review(held(1)).factors.tempo).toBeLessThan(0);
    expect(review(held(1)).current).toBe(review(held(0)).current);
    expect(review(setup(fen, {}, { d4: { wait: 1 } })).factors.tempo).toBe(0);
  });

  it('Fear giảm ô đi của Mã, Jump mở ô mới, phong cấp không nhân bốn ô', () => {
    const fear = setup('7k/8/8/8/3N4/8/7p/7K w - - 0 1', {}, { d4: { fear: 2 } });
    const [limited] = review(fear).impacts;
    expect(limited.destinations).toBe(-6);
    expect(limited.factors.restriction).toBeLessThan(0);
    expect(review(sample('jump')).impacts[0].destinations).toBe(3);
    const promotion = setup('7k/P7/8/8/8/8/8/7K w - - 0 1', {}, { a7: { wait: 1 } });
    expect(review(promotion).impacts[0].destinations).toBe(-1);
  });

  it('Struggle Round đổi quân và lượt để cứu Vua', () => {
    const crown = review(sample('struggle')).impacts.find((row) => row.square === 'a3')!;
    expect(crown.factors.king).toBeGreaterThan(0);
    expect(crown.factors.cost).toBeLessThan(0);
    expect(crown.factors.tempo).toBeLessThan(0);
  });

  it('không diễn giải điểm chiếu hết như một khoản vật chất hoặc dùng sai bộ đánh giá', () => {
    const state = setup('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
    expect(review(state).forecast).toBeNull();
    expect(analyseWeird(state, { explain: true, evaluate: () => 7 }).breakdown).toBeUndefined();
    const mate = setup('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1');
    expect(analyseWeird(mate, { explain: true }).breakdown).toBeUndefined();
  });
});

describe('Hiệu ứng của bộ thẻ v2', () => {
  it('tách Băng Lạnh trên quân khỏi vùng lạnh, không tính hai lần cùng một hạn chế', () => {
    const state = setup('7k/8/8/8/8/8/8/R3K3 w - - 0 1', {}, { a1: { chill: 3 } });
    const chilled = (s: WeirdState) => review(s).impacts.find(i => 'effect' in i.source && i.source.effect === 'chill');
    expect(chilled(state)?.destinations).toBeLessThan(0);
    expect(chilled(state)!.factors.restriction).toBeLessThan(0);
    const both = withWeather(state, { kind: 'ice', tiles: [{ skill: 'chill', squares: [0], left: 2 }] });
    expect(chilled(both)).toMatchObject({ destinations: 0, score: 0 });
  });

  it('chỉ tính giá trị dự phòng khi mới đặt dấu Phục Sinh', () => {
    const state = setup('7k/8/8/8/8/8/8/R3K3 w - - 0 1', {}, { a1: { revive: 2 } });
    const mark = review(state).impacts.find(i => 'effect' in i.source && i.source.effect === 'revive');
    expect(mark).toMatchObject({ score: 15, factors: { material: 0, reserve: 15 } });
  });

  it('không tính cơ hội ăn Hậu trong lượt chỉ được đi giả', () => {
    const base = setup('7k/8/8/3q4/8/2N5/8/R3K3 w - - 0 1');
    const ghost = withCards(base, c => ({ ...c, ghost: { color: 'w', at: {}, pieceId: 'a1', turns: 1 } }));
    expect(review(base).factors.risk).toBeGreaterThan(0);
    expect(review(ghost).factors).toMatchObject({ tempo: -34, risk: 0 });
  });
});
