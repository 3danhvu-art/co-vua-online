import { describe, expect, it } from 'vitest';
import type { Color } from '../../../rules';
import { parseSquare, type WeirdState } from '../../board';
import {
  isGhostActive, legalMoves, newWeirdGame, playAction, projectGhostPass, replayWeird,
  weirdCanPass, weirdInCheck, weirdStatus, type Played, type WeirdAction,
} from '../../game';
import { PRESETS, presetFor } from '../../loadout';
import { attacks } from '../../moves';
import { at, setup, withWeather } from '../../test-utils';
import { weirdHintSnapshot, weirdView } from '../../view';
import { cardTargets } from '../play';
import { TEST_DECK, withCards, withHand } from '../test-utils';
import { ghostMoves } from './ghost';
import { REINFORCE_WAIT } from './reinforce';

const sq = (key: string) => parseSquare(key)!;
const ok = (s: WeirdState, action: WeirdAction): Played => {
  const outcome = playAction(s, action);
  if (!outcome || outcome === 'forbidden') throw new Error(`Failed: ${JSON.stringify(action)} -> ${outcome}`);
  return outcome;
};
const start = (fen = 'k7/7p/8/8/8/8/7P/4K3 w - - 0 1') =>
  withHand(setup(fen), fen.includes(' b ') ? 'b' : 'w', ['reinforce']);
const cast = (s: WeirdState, dest: string, piece: 'q' | 'r' | 'b' | 'n' | 'p' = 'q') =>
  ok(s, { card: 'reinforce', hand: 0, targets: [dest], piece }).state;

describe('Trợ Quân luật 3', () => {
  it('uses 5/3/3/2/0 waits; the real pawn ends its placement turn without Ghost', () => {
    expect(REINFORCE_WAIT).toEqual({ q: 5, r: 3, b: 3, n: 2, p: 0 });
    const s = start();
    for (const piece of ['q', 'r', 'b', 'n'] as const) {
      const r = cast(s, 'd3', piece);
      expect(r.turn).toBe('w');
      expect(r.cards?.ghost?.turns).toBe(REINFORCE_WAIT[piece]);
      expect(at(r, 'd3')).toMatchObject({ wait: REINFORCE_WAIT[piece], masked: true, type: piece });
      expect(legalMoves(r).filter(m => m.from === sq('d3'))).toEqual([]);
    }
    const pawn = cast(s, 'd2', 'p');
    expect(pawn.turn).toBe('b');
    expect(pawn.cards?.ghost).toBeNull();
    expect(at(pawn, 'd2')).toMatchObject({ type: 'p', wait: 0, moved: false });
    expect(at(pawn, 'd2')).not.toHaveProperty('masked');
    expect(playAction(pawn, { ghost: null })).toBeNull();
    expect(ok(ok(pawn, { from: 'a8', to: 'b8' }).state, { from: 'd2', to: 'd4' }).state.turn).toBe('b');
    expect(cardTargets(s, 'reinforce', false, 'p')).not.toContainEqual(['a1']);
    const check = start('8/8/8/8/4k3/8/7P/4K3 w - - 0 1');
    expect(cardTargets(check, 'reinforce', false, 'n')).toContainEqual(['d3']);
    expect(cardTargets(check, 'reinforce', false, 'p')).not.toContainEqual(['d3']);
    expect(playAction(check, { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'p' })).toBeNull();
  });

  it('moves a waiting queen like a noncapturing phantom pawn and never physically advances it', () => {
    const r = cast(start('k7/7p/8/6p1/8/8/7P/4K3 w - - 0 1'), 'h3');
    expect(ghostMoves(r).filter(m => m.from === 'h3')).toEqual([{ from: 'h3', to: 'h4' }]);
    expect(playAction(r, { ghost: { from: 'h3', to: 'g4' } })).toBeNull();
    expect(playAction(r, { ghost: { from: 'h3', to: 'h5' } })).toBeNull();
    const fake = ok(r, { ghost: { from: 'h3', to: 'h4' } }).state;
    expect(fake.cards?.ghost?.turns).toBe(4);
    expect(at(fake, 'h3')).toMatchObject({ id: 'Rw1', type: 'q', masked: true, wait: 4 });
    expect(at(fake, 'h4')).toBeNull();
    expect(at(weirdView(fake, 'b'), 'h3')).toBeNull();
    const seen = weirdView(fake, 'b');
    expect(at(seen, 'h4')).toMatchObject({ type: 'p', wait: 1, masked: true });
    expect(attacks(seen.board, sq('h4'))).toEqual([]);
    expect(weirdHintSnapshot(fake).cards?.ghost).toMatchObject({ at: {}, turns: Infinity, pieceId: '' });
    const miss = ok(fake, { from: 'g5', to: 'h4' });
    expect(miss.events.map(e => e.type)).toContain('ghostHit');
    expect(miss.events.map(e => e.type)).not.toContain('capture');
    expect(at(miss.state, 'h3')?.type).toBe('q');
  });

  it('lets a first phantom pawn double from home, then only one; black direction follows its own side', () => {
    const white = cast(start(), 'd2', 'r');
    expect(ghostMoves(white)).toContainEqual({ from: 'd2', to: 'd4' });
    const first = ok(white, { ghost: { from: 'd2', to: 'd4' } }).state;
    const next = ok(first, { from: 'a8', to: 'b8' }).state;
    expect(ghostMoves(next)).toContainEqual({ from: 'd4', to: 'd5' });
    expect(ghostMoves(next)).not.toContainEqual({ from: 'd4', to: 'd6' });
    const black = cast(start('k7/7p/8/8/8/8/7P/4K3 b - - 0 1'), 'e6', 'n');
    expect(ghostMoves(black).filter(m => m.from === 'e6')).toEqual([{ from: 'e6', to: 'e5' }]);
  });

  it('blocks pawn fakes onto ice walls, occupied squares, or promotion ranks', () => {
    const s = withHand(withWeather(setup('k7/7p/8/8/8/8/7P/4K3 w - - 0 1'), {
      kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('h4')], left: 4 }],
    }), 'w', ['reinforce']);
    const r = cast(s, 'h3');
    expect(ghostMoves(r).filter(m => m.from === 'h3')).toEqual([]);
    const advanced = withCards(r, c => ({ ...c, ghost: { ...c.ghost!, at: { Rw1: sq('b7') } } }));
    expect(ghostMoves(advanced).filter(m => m.from === 'b7')).toEqual([]);
  });

  it('lets a safe king fake without attacking from its decoy, then freezes true-check evasion', () => {
    const r = cast(start('r6k/7p/8/8/8/8/7P/4K3 w - - 0 1'), 'd2');
    expect(ghostMoves(r)).toContainEqual({ from: 'e1', to: 'e2' });
    const ghost = ok(r, { ghost: { from: 'e1', to: 'e2' } }).state;
    expect(at(ghost, 'e1')?.type).toBe('k');
    expect(at(ghost, 'e2')).toBeNull();
    const seen = weirdView(ghost, 'b');
    expect(at(seen, 'e1')).toBeNull();
    expect(at(seen, 'e2')).toMatchObject({ type: 'k', decoyKing: true });
    expect(attacks(seen.board, sq('e2'))).toEqual([]);
    // Identical marker when the visible king hasn't been faked: no Worker
    // field discloses which of these visible positions is genuine.
    const noDecoy = ok(r, { ghost: null }).state;
    expect(at(weirdView(noDecoy, 'b'), 'e1')).toMatchObject({ type: 'k', decoyKing: true });
    const checked = ok(ghost, { from: 'a8', to: 'a1' }).state;
    expect(weirdInCheck(checked)).toBe(true);
    expect(checked.cards?.ghost).toMatchObject({ paused: true, turns: 4, at: {} });
    expect(ghostMoves(checked)).toEqual([]);
    expect(playAction(checked, { ghost: null })).toBeNull();
    expect(projectGhostPass(checked)).toBeNull();
    const escaped = ok(checked, { from: 'e1', to: 'e2' }).state;
    expect(escaped.turn).toBe('b');
    expect(escaped.cards?.ghost).toMatchObject({ paused: true, turns: 4 });
    expect(at(escaped, 'd2')?.wait).toBe(4);
    const safe = ok(escaped, { from: 'h8', to: 'g8' }).state;
    expect(isGhostActive(safe)).toBe(true);
    expect(ghostMoves(safe)).toContainEqual({ from: 'e2', to: 'e3' });
    const played = ok(safe, { ghost: { from: 'e2', to: 'e3' } }).state;
    expect(played.cards?.ghost?.turns).toBe(3);
    expect(at(played, 'd2')?.wait).toBe(3);
  });

  it('admits a real non-king blocking defence and rejects ghost pass in real checkmate', () => {
    const placed = cast(start('r5k1/7p/8/8/8/8/1B5P/4K3 w - - 0 1'), 'd2');
    const quiet = ok(placed, { ghost: null }).state;
    const checked = ok(quiet, { from: 'a8', to: 'a1' }).state;
    expect(weirdInCheck(checked)).toBe(true);
    const blocked = ok(checked, { from: 'b2', to: 'c1' }).state;
    expect(at(blocked, 'c1')?.type).toBe('b');
    expect(at(blocked, 'd2')?.wait).toBe(4);
    const mate = withCards(withHand(setup('8/8/8/8/8/5k2/6q1/7K w - - 0 1'), 'w', []), c => ({
      ...c, ghost: { color: 'w', turns: 3, pieceId: 'legacy-test-fixture', at: {} },
    }));
    expect(weirdStatus(mate)).toEqual({ over: true, winner: 'b', reason: 'checkmate' });
    expect(weirdCanPass(mate)).toBe(false);
    expect(playAction(mate, { ghost: null })).toBeNull();
    expect(projectGhostPass(mate)).toBeNull();
  });

  it('removes misleading decoys without cancelling the real waiting phase', () => {
    const s = cast(withHand(start('k7/p7/P7/8/8/8/7K/7R w - - 0 1'), 'b', []), 'a1', 'n');
    const cramped = ok(s, { ghost: { from: 'h1', to: 'b1' } });
    expect(cramped.state.turn).toBe('b');
    expect(cramped.state.cards?.ghost?.turns).toBe(1);
    expect(cramped.state.cards?.ghost?.at).toEqual({});
    expect(cramped.events).toContainEqual({ type: 'ghostHit', piece: 'h1', square: 'b1' });
    expect(at(cramped.state, 'a1')?.wait).toBe(1);
    expect(isGhostActive(ok(cramped.state, { from: 'a8', to: 'b8' }).state)).toBe(true);
  });

  it('does not advance a paused counter even when a second real check follows immediately', () => {
    const s = cast(start('r6k/7p/8/8/8/8/7P/4K3 w - - 0 1'), 'd3');
    const quiet = ok(s, { ghost: null }).state;
    const checked = ok(quiet, { from: 'a8', to: 'a1' }).state;
    const escaped = ok(checked, { from: 'e1', to: 'e2' }).state;
    const again = ok(escaped, { from: 'a1', to: 'a2' }).state;
    expect(weirdInCheck(again)).toBe(true);
    expect(isGhostActive(again)).toBe(false);
    const twice = ok(again, { from: 'e2', to: 'e3' }).state;
    expect(twice.cards?.ghost).toMatchObject({ turns: 4, paused: true });
    expect(at(twice, 'd3')?.wait).toBe(4);
  });

  it('acknowledges stuck safe owner with a legal neutral ghost turn rather than prematurely drawing', () => {
    const trapped = withHand(setup('k7/7p/8/8/7P/8/8/7K w - - 0 1', {}, {
      h1: { stun: 2 }, h4: { stun: 2 },
    }), 'w', ['reinforce']);
    const s = cast(trapped, 'h3');
    expect(weirdInCheck(s)).toBe(false);
    expect(ghostMoves(s)).toEqual([]);
    expect(weirdStatus(s).over).toBe(false);
    const r = ok(s, { ghost: null }).state;
    expect(r.turn).toBe('b');
    expect(r.cards?.ghost?.turns).toBe(4);
    expect(at(r, 'h3')?.wait).toBe(4);
  });

  it('counts a valid skip-turn debt once, whereas card/swap actions do not tick it', () => {
    const pending = ok(cast(start(), 'd3'), { ghost: null }).state;
    const queued = withCards(pending, c => ({ ...c, skipTurns: { w: true, b: false } }));
    const skipped = ok(queued, { from: 'a8', to: 'b8' });
    expect(skipped.events).toContainEqual({ type: 'skipTurn', color: 'w' });
    expect(skipped.state.turn).toBe('b');
    expect(skipped.state.cards?.ghost?.turns).toBe(3);
    expect(at(skipped.state, 'd3')?.wait).toBe(3);
    const next = ok(skipped.state, { from: 'b8', to: 'a8' }).state;
    const withQueue = withHand(next, 'w', ['expose'], { queue: ['cool'] });
    const swapped = ok(withQueue, { swap: 'drop' }).state;
    const exposed = ok(swapped, { card: 'expose', hand: 0, targets: ['h7', 'a8'] }).state;
    expect(exposed.turn).toBe('w');
    expect(exposed.cards?.ghost?.turns).toBe(3);
    expect(at(exposed, 'd3')?.wait).toBe(3);
  });

  it('reveals the actual recruit anchor without a phantom promoted or relocated piece', () => {
    let p = cast(start(), 'd3', 'n');
    p = ok(p, { ghost: { from: 'd3', to: 'd4' } }).state;
    p = ok(p, { from: 'a8', to: 'b8' }).state;
    const reveal = ok(p, { ghost: { from: 'd4', to: 'd5' } });
    expect(reveal.events).toContainEqual({ type: 'reveal', piece: 'Rw1', square: 'd3', as: 'n' });
    expect(at(reveal.state, 'd3')).toMatchObject({ type: 'n', wait: 0 });
    expect(at(weirdView(reveal.state, 'b'), 'd5')).toBeNull();
    expect(at(weirdView(reveal.state, 'b'), 'd3')?.type).toBe('n');
  });

  it('keeps v2 serialized actions on the v2 timeline and v3 logs replay exactly', () => {
    const loadouts = { w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) };
    const decks = { w: TEST_DECK, b: TEST_DECK };
    const seed = Array.from({ length: 100 }, (_, n) => n).find(n =>
      newWeirdGame(loadouts, { seed: n, decks }).cards?.w.hand.includes('reinforce'))!;
    for (const version of [2, 3] as const) {
      const g = newWeirdGame(loadouts, { seed, decks, cardRules: version });
      const record: WeirdAction[] = [
        { card: 'reinforce', hand: g.cards!.w.hand.indexOf('reinforce'), targets: ['a3'], piece: 'p' },
        ...(version === 2 ? [{ ghost: null } as const] : []),
        { from: 'e7', to: 'e5' },
      ];
      const played = record.reduce((state, action) => ok(state, action).state, g);
      expect(replayWeird(loadouts, record, seed, decks, version).state).toEqual(played);
      if (version === 2) expect(() => replayWeird(loadouts, record, seed, decks, 3)).toThrow();
    }
  });
});
