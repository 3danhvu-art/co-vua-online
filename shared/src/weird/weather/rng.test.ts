import { describe, expect, it } from 'vitest';
import { nextInt, pickSquares } from './rng';

describe('rng', () => {
  it('nextInt tất định và nằm trong khoảng', () => {
    let rng = 42;
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const [v, r] = nextInt(rng, 14, 21);
      seen.add(v);
      rng = r;
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([14, 15, 16, 17, 18, 19, 20, 21]);
    expect(nextInt(42, 1, 4)).toEqual(nextInt(42, 1, 4));
  });
  it('pickSquares khác nhau và tránh exclude', () => {
    const [sq] = pickSquares(7, 6, new Set([4, 60]));
    expect(new Set(sq).size).toBe(6);
    expect(sq.some((s) => s === 4 || s === 60)).toBe(false);
  });
});
