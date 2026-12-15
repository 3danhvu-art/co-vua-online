import { describe, expect, it } from 'vitest';
import { parseSquare } from './board';
import {
  playAction, replayWeird,
  weirdCanPass, weirdInCheck, weirdOptions, weirdStatus, weirdTargets,
} from './game';
import { withCards } from './cards/test-utils';
import { weirdHintSnapshot } from './view';
import { ghostLockV3Fixtures as fixtures } from './fixtures/ghost-anti-lock-v3';

function open(fixture: typeof fixtures[number]) {
  return replayWeird({ w: fixture.white, b: fixture.black }, fixture.moves, fixture.seed, fixture.decks, fixture.cardRules);
}

describe('Trợ Quân v3: khôi phục lượt thật khi bóng làm góc nhìn kẹt', () => {
  it('plays all 120 recorded actions in seed 497, removes only the blocking decoy, and offers a real escape', () => {
    const f = fixtures[0];
    const { state, played } = open(f);
    expect(played).toHaveLength(120);
    expect(state.turn).toBe(f.expectedTurn);
    expect(weirdStatus(state).over).toBe(false);
    expect(weirdInCheck(state)).toBe(false);
    expect(weirdCanPass(state)).toBe(false);
    expect(played.at(-1)?.events).toEqual([{ type: 'ghostHit', piece: 'f2', square: 'b8' }]);
    expect(state.cards!.ghost).toMatchObject({ turns: f.waiting, pieceId: f.privateRecruit, at: { f1: f.previousDecoys.f1 } });
    expect(state.cards!.ghost?.at).not.toHaveProperty('f2');
    expect(state.board.find(p => p?.id === f.privateRecruit)).toMatchObject({ type: 'r', wait: f.waiting, masked: true });
    expect(weirdTargets(state, 'a6')).toContainEqual({ to: 'a7', ability: false });
    expect(weirdOptions(state, 'a6', 'a7')).toContain('normal');
    expect(playAction(state, f.required)).toMatchObject({ notation: 'Ka6-a7' });
    expect(weirdHintSnapshot(state).cards!.ghost).toMatchObject({ turns: Infinity, at: {}, pieceId: '' });
  });

  it('leaves seed 2938 decoy intact because there is already a real weather pass, but does not allow arbitrary pass in 497', () => {
    const f = fixtures[1];
    const { state, played } = open(f);
    expect(played).toHaveLength(58);
    expect(state.turn).toBe(f.expectedTurn);
    expect(state.cards!.ghost).toMatchObject({ turns: f.waiting, pieceId: f.privateRecruit, at: f.previousDecoys });
    expect(weirdCanPass(state)).toBe(true);
    expect(playAction(state, f.required)).toMatchObject({ notation: '…' });
    expect(playAction(state, { from: 'c1', to: 'd1' })).toBe('forbidden');
    expect(playAction(open(fixtures[0]).state, { from: 'a6', to: 'a6', via: 'pass' })).toBeNull();
  });

  it('re-checks after a same-turn swap spends the final visible escape, without changing the side to move', () => {
    const f = fixtures[0];
    const { state } = open(f);
    const queued = withCards(state, c => ({
      ...c,
      ghost: { ...c.ghost!, at: f.previousDecoys },
      b: { ...c.b, queue: ['cool'] },
    }));
    expect(weirdTargets(queued, 'a6')).toEqual([{ to: 'a5', ability: false }]);
    expect(playAction(queued, { from: 'a6', to: 'a5' })).toBe('forbidden');
    const swapped = playAction(queued, { swap: 'drop' });
    expect(swapped).toMatchObject({
      state: { turn: 'b', cards: { ghost: { turns: f.waiting, at: { f1: f.previousDecoys.f1 } } } },
      events: [{ type: 'swap', color: 'b' }, { type: 'ghostHit', piece: 'f2', square: 'b8' }],
    });
    if (!swapped || swapped === 'forbidden') throw Error('swap did not finish');
    expect(weirdOptions(swapped.state, 'a6', 'a7')).toContain('normal');
  });

  it('does not apply the new escape or expose ghost data in legacy/replay projections', () => {
    const f = fixtures[0];
    const { state } = open(f);
    const legacy = withCards(state, c => ({
      ...c, rules: 2, ghost: { ...c.ghost!, at: f.previousDecoys },
      b: { ...c.b, queue: ['cool'] },
    }));
    const swapped = playAction(legacy, { swap: 'drop' });
    expect(swapped).toMatchObject({
      state: { cards: { rules: 2, ghost: { at: f.previousDecoys, turns: f.waiting } } },
      events: [{ type: 'swap', color: 'b' }],
    });
    const projection = weirdHintSnapshot(state);
    expect(projection.cards!.ghost).toMatchObject({ at: {}, pieceId: '', turns: Infinity });
    expect(projection.board[parseSquare('h5')!]?.id).toBe('f1');
  });
});
