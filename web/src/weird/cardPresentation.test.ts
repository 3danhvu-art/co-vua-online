import { describe, expect, it } from 'vitest';
import { CARD_CODES, playAction, parseSquare, type CardCode, type CardInput, type WeirdAction, type WeirdState } from 'shared';
import { withCards, withHand } from '../../../shared/src/weird/cards/test-utils';
import { setup, withWeather } from '../../../shared/src/weird/test-utils';
import { cardLaunchTargets, cardLoopsOf, cardStep } from './cardPresentation';

const inputs: Record<CardCode, Omit<CardInput, 'card' | 'hand'>> = {
  cool: { targets: ['h7'] }, shorten: { targets: ['d4'] }, weaken: {}, cleanse: { targets: ['h2'] },
  breakTile: { targets: ['d4'] }, shiftTile: { targets: ['d4', 'd3'] }, stun: { targets: ['h7'] },
  expose: { targets: ['h7', 'a8'] }, reinforce: { targets: ['a1'], piece: 'n' }, fog: {}, revive: { targets: ['g1'] },
};
const expected: Record<CardCode, string> = {
  cool: 'card.cool.chill', shorten: 'card.shorten.expire.wall', weaken: 'card.weaken.pin', cleanse: 'card.cleanse',
  breakTile: 'card.breakTile.wall', shiftTile: 'card.shiftTile.target.wall', stun: 'card.stun', expose: 'card.expose',
  reinforce: 'card.reinforce', fog: 'card.fog', revive: 'card.revive',
};
const square = (s: string) => parseSquare(s)!;
const base = withWeather(setup('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1', { h7: ['shield'] }, {
  h7: { weak: 2 }, h2: { chill: 2 },
}), { kind: 'ice', tiles: [{ skill: 'wall', squares: [square('d4')], left: 4 }] });

function apply(state: WeirdState, action: WeirdAction) {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`Unexpected invalid action: ${JSON.stringify(action)}`);
  return r;
}

describe('Approved card VFX from actual WeirdChess outcomes', () => {
  it.each(CARD_CODES)('%s starts only from an accepted engine action', (card) => {
    const before = withHand(base, 'w', [card]);
    const action = { card, hand: 0, ...inputs[card] };
    const accepted = apply(before, action);
    const owner = cardStep(before, accepted, action, 'w');
    const opponent = cardStep(before, accepted, action, 'b');
    expect(cardLaunchTargets(owner, action)).not.toBeNull();
    if (card === 'fog') {
      expect(owner.fogCast).toBe(true);
      expect(opponent.fogCast).toBe(true);
      expect(cardLaunchTargets(owner, action)).toEqual([]);
      expect(owner.shots).toEqual([]);
    } else {
      expect(owner.shots.map((s) => s.name)).toContain(expected[card]);
    }
    if (card === 'revive' || card === 'reinforce') {
      expect(opponent.shots).toEqual([]);
      expect(cardLaunchTargets(opponent, action)).toBeNull();
    }
    if (card === 'shiftTile') {
      expect(owner.shots).toEqual([
        { name: 'card.shiftTile.source.wall', squares: ['d4'] },
        { name: 'card.shiftTile.target.wall', squares: ['d3'] },
      ]);
      expect(cardLaunchTargets(owner, action)).toEqual(['d3']);
    }
    if (card === 'expose') expect(cardLaunchTargets(owner, action)).toHaveLength(1);
  });

  it('does not show success or a point of impact when Dời Ô is spent on a hidden king', () => {
    const state = withWeather(setup('8/p7/3k4/8/8/8/7P/4K3 w - - 0 1'), {
      kind: 'ice', next: 99, tiles: [{ skill: 'wall', squares: [square('d4')], left: 3 }],
    });
    const before = withCards(withHand(state, 'w', ['shiftTile']), (cards) => ({ ...cards, fog: { color: 'b', left: 4 } }));
    const action = { card: 'shiftTile', hand: 0, targets: ['d4', 'd6'] } as const;
    const accepted = apply(before, action);
    expect(accepted.state.cards?.w.played).toBe(1);
    for (const viewer of ['w', 'b'] as const) {
      const plan = cardStep(before, accepted, action, viewer);
      expect(plan.shots).toEqual([]);
      expect(plan.terrainDelay).toEqual([]);
      expect(cardLaunchTargets(plan, action)).toBeNull();
    }
  });

  it('Lộ Diện illuminates a real ability, but a decoy only dissolves and recruit waits stay private', () => {
    const state = setup('r2b1rk1/1p1p3p/8/p1n5/4P3/1PN2N2/P4PPP/R2Q2K1 b - - 0 1', { c5: ['shield'] });
    const start = withHand(withHand(state, 'b', ['reinforce']), 'w', ['expose']);
    const placement = apply(start, { card: 'reinforce', hand: 0, targets: ['f6'], piece: 'q' });
    const illusion = apply(placement.state, { ghost: { from: 'f6', to: 'f5' } });
    const action = { card: 'expose', hand: 0, targets: ['c5', 'f5'] } as const;
    const exposed = apply(illusion.state, action);
    expect(cardStep(illusion.state, exposed, action, 'w').shots).toEqual([
      { name: 'card.expose', squares: ['c5'], sprite: 'bn' }, { name: 'card.ghostHit', squares: ['f5'] },
    ]);
    const before = ['card.wait', 'card.ghost'];
    expect(cardLoopsOf(start, [placement, illusion], 'b').map((l) => l.name)).toEqual(expect.arrayContaining(before));
    expect(cardLoopsOf(start, [placement, illusion], 'w').filter((l) => before.includes(l.name))).toEqual([]);
    expect(cardLoopsOf(start, [placement, illusion, exposed], 'w').filter((l) => before.includes(l.name))).toEqual([]);
    expect(cardLoopsOf(start, [placement, illusion, exposed], 'b').map((l) => l.name)).toContain('card.wait');
  });
});
