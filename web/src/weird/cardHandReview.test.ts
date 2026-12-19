import { describe, expect, it } from 'vitest';
import { reconcileHandUids, type HandSnapshot } from './cardMotion';

describe('review hand identity', () => {
  it('keeps the exact surviving duplicate when a particular copy is played', () => {
    const before: HandSnapshot = { hand: ['cool', 'cool', 'stun'], deckCount: 17, played: 0, queueCount: 0 };
    const after: HandSnapshot = { ...before, hand: ['cool', 'stun'], played: 1 };
    const ids = [11, 12, 13];
    expect(reconcileHandUids(before, ids, after, () => 14, true, 0)).toEqual({
      uids: [12, 13], drawnUids: [], overflowCount: 0,
    });
    expect(reconcileHandUids(before, ids, after, () => 14, true, 1)).toEqual({
      uids: [11, 13], drawnUids: [], overflowCount: 0,
    });
  });

  it('receives the queue replacement even if all visible codes look unchanged', () => {
    const before: HandSnapshot = { hand: ['cool', 'cool', 'stun', 'fog', 'cool'], deckCount: 14, played: 0, queueCount: 1 };
    const after: HandSnapshot = { ...before, queueCount: 0 };
    const ids = [11, 12, 13, 14, 15];
    expect(reconcileHandUids(before, ids, after, () => 16, true, 4)).toEqual({
      uids: [11, 12, 13, 14, 16], drawnUids: [16], overflowCount: 0,
    });
    expect(reconcileHandUids(before, ids, after, () => 16, true)).toEqual({
      uids: [11, 12, 13, 14, 15], drawnUids: [], overflowCount: 0,
    });
  });
});
