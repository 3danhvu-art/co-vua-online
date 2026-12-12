import { describe, expect, it } from 'vitest';
import { evaluateWeirdBaseline } from '../engine';
import { setup, withWeather } from '../test-utils';
import { evaluateWeirdBot } from './evaluate';

const FEN = '4k3/8/8/3n4/3N4/8/8/4K3 w - - 0 1';

describe('evaluateWeirdBot', () => {
  it('evaluate: không thời tiết thì bằng baseline', () => {
    const s = setup(FEN);
    expect(evaluateWeirdBot(s, 'w')).toBe(evaluateWeirdBaseline(s, 'w'));
  });

  it('evaluate: cháy bỏng 4 tệ hơn cháy bỏng 1', () => {
    const burn = (n: number) => evaluateWeirdBot(setup(FEN, {}, { d4: { burn: n } }), 'w');
    expect(burn(4)).toBeLessThan(burn(1));
    expect(burn(1)).toBeLessThan(burn(0));
    expect(burn(0) - burn(4)).toBe(775);
  });

  it('evaluate: Vua cháy tính theo 900', () => {
    const base = evaluateWeirdBot(setup(FEN), 'w');
    expect(base - evaluateWeirdBot(setup(FEN, {}, { e1: { burn: 2 } }), 'w')).toBe(50 * 9);
  });

  it('evaluate: đối xứng', () => {
    const s = withWeather(setup(FEN, {}, { d4: { burn: 2, stun: 1, weak: 1 }, d5: { burn: 1 } }), {
      kind: 'lava', tiles: [{ skill: 'carpet', squares: [27], left: 3 }],
    });
    expect(evaluateWeirdBot(s, 'w')).toBe(-evaluateWeirdBot(s, 'b'));
  });

  it('evaluate: choáng, suy yếu, thảm lửa, đóng băng, hố', () => {
    const diff = (patch: Parameters<typeof setup>[2], weather?: Parameters<typeof withWeather>[1]) => {
      const base = setup(FEN);
      const s = setup(FEN, {}, patch);
      return evaluateWeirdBot(weather ? withWeather(base, weather) : base, 'w')
        - evaluateWeirdBot(weather ? withWeather(s, weather) : s, 'w');
    };
    expect(diff({ d4: { stun: 2 } })).toBe(30);
    expect(diff({ d4: { weak: 1 } })).toBe(10);
    const tile = (skill: 'carpet' | 'wall' | 'collapse', squares: number[]) =>
      ({ kind: 'lava' as const, tiles: [{ skill, squares, left: 3 }] });
    const none = evaluateWeirdBot(withWeather(setup(FEN), { kind: 'lava' }), 'w');
    const on = (skill: 'carpet' | 'wall' | 'collapse', squares: number[]) =>
      none - evaluateWeirdBot(withWeather(setup(FEN), tile(skill, squares)), 'w');
    expect(on('carpet', [27])).toBe(30); // d4
    expect(on('wall', [27])).toBe(20);
    expect(on('wall', [4])).toBe(0); // e1: Vua đóng băng không phạt thêm
    expect(on('collapse', [12])).toBe(40); // e2 kề Vua trắng
    expect(on('collapse', [60 - 8 * 5])).toBe(0); // e3... xa Vua
  });
});
