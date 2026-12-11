import { describe, expect, it } from 'vitest';
import { newWeirdGame } from '../game';
import { setup, withWeather } from '../test-utils';
import { weirdView } from '../view';
import { initWeather } from './index';

const EMPTY = { w: {}, b: {} };

describe('weather init', () => {
  it('cùng hạt giống ra cùng thời tiết; không hạt giống thì không có thời tiết', () => {
    expect(newWeirdGame(EMPTY, { seed: 9 }).weather).toEqual(newWeirdGame(EMPTY, { seed: 9 }).weather);
    expect(newWeirdGame(EMPTY).weather).toBeNull();
    const kinds = new Set(Array.from({ length: 60 }, (_, s) => initWeather(s).kind));
    expect(kinds).toEqual(new Set(['ice', 'lava', 'disaster']));
    const w = initWeather(9);
    expect(w.next).toBeGreaterThanOrEqual(14);
    expect(w.next).toBeLessThanOrEqual(21);
  });
  it('góc nhìn bỏ hạt giống, giữ phần còn lại', () => {
    const s = newWeirdGame(EMPTY, { seed: 9 });
    const v = weirdView(s, 'w');
    expect(v.weather!.rng).toBe(0);
    expect({ ...v.weather, rng: 9 }).toEqual({ ...s.weather, rng: 9 });
  });
  it('khoá thế cờ khác nhau khi trạng thái quân hoặc ô thời tiết khác', () => {
    const base = withWeather(setup('4k3/8/8/8/8/8/8/4K3 w - - 0 1'), { kind: 'lava' });
    const burnt = withWeather(setup('4k3/8/8/8/8/8/8/4K3 w - - 0 1', {}, { e1: { burn: 1 } }), { kind: 'lava' });
    const tiled = withWeather(base, { kind: 'lava', tiles: [{ skill: 'carpet', squares: [20], left: 3 }] });
    expect(new Set([base.seen.at(-1), burnt.seen.at(-1), tiled.seen.at(-1)]).size).toBe(3);
  });
});
