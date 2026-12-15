import { describe, expect, it } from 'vitest';
import { horrorficGroundVariant, horrorficResultStyle, horrorficSquareOrigin } from './HorrorficEnvironment';

describe('Horrorfic environment result routing', () => {
  it('keeps the engraved color tied to the official winner, not to the viewer', () => {
    expect(horrorficGroundVariant('w')).toBe('white-winner');
    expect(horrorficGroundVariant('b')).toBe('black-winner');
    expect(horrorficGroundVariant('draw')).toBe('draw');
    expect(horrorficResultStyle('w', 'w')).toBe('win');
    expect(horrorficResultStyle('w', 'b')).toBe('lose');
    expect(horrorficResultStyle('b', 'b')).toBe('win');
    expect(horrorficResultStyle('b', 'w')).toBe('lose');
  });

  it('uses the player outcome when display orientation is independent of player side', () => {
    expect(horrorficResultStyle('w', 'b', 'win')).toBe('win');
    expect(horrorficResultStyle('w', 'w', 'lose')).toBe('lose');
    expect(horrorficResultStyle('draw', 'b', 'win')).toBe('draw');
    expect(horrorficResultStyle(undefined, 'w', 'win')).toBeUndefined();
  });

  it('maps dust to the native tile before the parent rotates the board', () => {
    expect(horrorficSquareOrigin('a8')).toEqual([0, 0]);
    expect(horrorficSquareOrigin('h1')).toEqual([280, 280]);
    expect(horrorficSquareOrigin('d3')).toEqual([120, 200]);
    expect(horrorficSquareOrigin('a0')).toBeUndefined();
    expect(horrorficSquareOrigin('g8x')).toBeUndefined();
  });
});
