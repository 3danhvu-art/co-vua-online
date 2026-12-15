import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { ChallengeFixture } from './gameContent';
import { applyChallengeAction, initialChallengeState, normalTargets } from './eventChallengeRules';
import { SUN_MOON_PUZZLES } from './sunMoonPuzzles';

describe('Sun/Moon preview puzzle collection', () => {
  it('has 40 distinct boards with unique, traceable source puzzles', () => {
    expect(SUN_MOON_PUZZLES).toHaveLength(40);
    for (const field of ['id', 'fen', 'source'] as const) {
      expect(new Set(SUN_MOON_PUZZLES.map((p) => p[field])).size).toBe(40);
    }
    for (const side of ['sun', 'moon'] as const) {
      const puzzles = SUN_MOON_PUZZLES.filter((p) => p.side === side);
      expect(puzzles).toHaveLength(20);
      const bands = [[0, 800], [801, 1400], [1401, 1799], [1800, Infinity]];
      puzzles.forEach((p, i) => {
        expect(p.number).toBe(i + 1);
        expect(p.id).toBe(side + (i + 1));
        expect(p.source).toMatch(/^https:\/\/lichess\.org\/training\/[0-9A-Za-z]{5}$/);
        expect(p.tier).toBe(Math.floor(i / 5) + 1);
        const [min, max] = bands[p.tier - 1];
        expect(p.rating).toBeGreaterThanOrEqual(min);
        expect(p.rating).toBeLessThanOrEqual(max);
        expect(p.rating).toBeGreaterThanOrEqual(puzzles[i - 1]?.rating ?? 0);
      });
    }
  });

  it.each(SUN_MOON_PUZZLES)('$id can be completed by the event engine in $tier player moves', (p) => {
    const challenge: ChallengeFixture = {
      ...p, copy: { vi: ['', '', '', ''], en: ['', '', '', ''] },
    };
    const chess = new Chess(p.fen);
    const sun = p.side === 'sun';
    expect(chess.turn()).toBe(sun ? 'w' : 'b');
    expect(chess.inCheck()).toBe(!sun);
    expect(p.solution).toHaveLength(2 * p.tier - 1);
    let state = initialChallengeState(challenge);
    p.solution.forEach((token, i) => {
      expect(token).toMatch(/^move:[a-h][1-8]:[a-h][1-8]$/);
      const [, from, to] = token.split(':');
      expect(normalTargets(challenge, state, from)).toContain(to);
      const moves = chess.moves();
      if (sun && i % 2 === 1) expect(moves).toHaveLength(1);
      const matingMoves = moves.filter((san) => san.endsWith('#'));
      expect(matingMoves).toHaveLength(sun && i === p.solution.length - 1 ? 1 : 0);
      chess.move({ from, to });
      const next = applyChallengeAction(challenge, state, token);
      expect(next?.fen).toBe(chess.fen());
      if (!next) throw new Error('Unplayable move ' + token);
      state = next;
    });
    expect(state.actions).toEqual(p.solution);
    expect(chess.isCheckmate()).toBe(sun);
  });
});
