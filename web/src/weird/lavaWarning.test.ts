import { describe, expect, it } from 'vitest';
import type { Weather } from 'shared';
import { lavaEnvelope, lavaSnapshot, nextLavaWarning, type LavaSnapshot } from './lavaWarning';

const base: LavaSnapshot = { game: 'seed:42', actions: 14, ply: 14, due: null, lava: true, live: true, rockShot: null };
const atOne = { ...base, actions: 15, ply: 15, due: 16 };
const burning = { ...atOne, actions: 16, ply: 16, due: null, rockShot: 16 };
const warning = { at: 16, phase: 'warn' } as const;

describe('Dung Nham public pre-impact frame', () => {
  it('uses a forecast from the public plan or pending slot only on its last shared move', () => {
    const w = { kind: 'lava', ply: 15, next: 16, warn: 8, rng: 1, tiles: [], burned: 0, fallen: 0, lost: null,
      plan: { skill: 'rock', at: 16, squares: [31, 46] }, pending: null } satisfies Weather;
    expect(lavaSnapshot('a', 1, w, true, null).due).toBe(16);
    expect(lavaSnapshot('a', 1, { ...w, plan: null, pending: w.plan }, true, null).due).toBe(16);
    expect(lavaSnapshot('a', 1, { ...w, ply: 14 }, true, null).due).toBeNull();
    expect(lavaSnapshot('a', 1, { ...w, plan: { ...w.plan, skill: 'carpet' } }, true, null).due).toBeNull();
    expect(lavaSnapshot('a', 1, { ...w, kind: 'ice' }, true, null).due).toBeNull();
  });

  it('arms on forward entry, not reload, repeated state, rereading history, or invalid kind', () => {
    expect(nextLavaWarning(base, atOne, null)).toEqual(warning);
    expect(nextLavaWarning(atOne, { ...atOne }, warning)).toBe(warning);
    expect(nextLavaWarning(atOne, { ...atOne, actions: 16 }, warning)).toBe(warning);
    expect(nextLavaWarning(null, atOne, null)).toBeNull();
    expect(nextLavaWarning(atOne, { ...atOne, live: false }, warning)).toBeNull();
    expect(nextLavaWarning(atOne, { ...atOne, lava: false }, warning)).toBeNull();
    expect(nextLavaWarning(atOne, { ...atOne, game: 'new' }, warning)).toBeNull();
    expect(nextLavaWarning(atOne, base, warning)).toBeNull();
    expect(nextLavaWarning({ ...base, live: false }, atOne, null)).toBeNull();
  });

  it('cools on the actual new meteor, not a duplicate replay, missing forecast or unseen fast hop', () => {
    expect(nextLavaWarning(atOne, burning, warning)).toEqual({ at: 16, phase: 'cool', shot: 16 });
    expect(nextLavaWarning({ ...atOne, actions: 16 }, burning, warning)).toEqual({ at: 16, phase: 'cool', shot: 16 }); // staged view
    expect(nextLavaWarning(base, burning, null)).toBeNull();
    expect(nextLavaWarning(atOne, { ...burning, rockShot: null }, warning)).toBeNull();
    expect(nextLavaWarning({ ...atOne, rockShot: 16 }, burning, warning)).toBeNull();
    expect(nextLavaWarning(atOne, { ...burning, ply: 17 }, warning)).toBeNull();
    const cooling = { at: 16, phase: 'cool', shot: 16 } as const;
    expect(nextLavaWarning(burning, { ...burning, actions: 17, ply: 17, rockShot: null }, cooling)).toBe(cooling);
  });

  it('smoothly ignites, settles once, then cools from the displayed level without a flash', () => {
    expect(lavaEnvelope(0, null)).toEqual([0, 0, true]);
    expect(lavaEnvelope(220, null)[1]).toBeCloseTo(.5);
    expect(lavaEnvelope(440, null)).toEqual([11, 1, true]);
    expect(lavaEnvelope(900, null)[1]).toBe(1);
    expect(lavaEnvelope(60_000, null)).toEqual([33, .66, false]);
    expect(lavaEnvelope(200, 0, .2)).toEqual([23, .2, true]);
    expect(lavaEnvelope(440, 240, .2)[1]).toBeCloseTo(.1);
    expect(lavaEnvelope(840, 480, .2)).toEqual([34, 0, false]);
  });
});
