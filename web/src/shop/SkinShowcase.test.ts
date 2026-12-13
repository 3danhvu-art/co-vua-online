import { describe, expect, it } from 'vitest';
import { SHOWCASE_END, showcaseBoard } from './SkinShowcase';

describe('showcaseBoard', () => {
  it('starts with an empty board, then drops the pieces in rank by rank', () => {
    expect(Object.keys(showcaseBoard(0).pieces)).toHaveLength(0);
    expect(Object.keys(showcaseBoard(2).pieces)).toHaveLength(8);
    expect(showcaseBoard(2).pieces.e1).toBe('wk');
    expect(Object.keys(showcaseBoard(5).pieces)).toHaveLength(32);
    expect(showcaseBoard(5).fx).toBeNull();
  });

  it('ends on 1.e4 d5 2.exd5, with the capture as the last move', () => {
    const end = showcaseBoard(SHOWCASE_END);
    expect(Object.keys(end.pieces)).toHaveLength(31);
    expect(end.pieces.d5).toBe('wp');
    expect(end.pieces.e2).toBeUndefined();
    expect(end.fx).toMatchObject({ from: 'e4', to: 'd5', capture: true });
    expect(end.lastMove).toEqual({ from: 'e4', to: 'd5' });
  });
});
