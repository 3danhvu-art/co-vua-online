import type { Color } from '../rules';
import type { WeirdState } from './board';
import { cardPotential } from './factors';
import { reviewReserve, REVIVE_RESERVE, evaluateWeirdPosition } from './evaluate';
import { currentBurn } from './weather/forecast';

// Per-review static evaluation only. Never cache a legal move, a search
// bound, or a terminal result by this key. The full state's status, check,
// and tactical extensions must still be tested independently.
export function staticProjection(state: WeirdState, side: Color, splitRevive = false) {
  const { cards, weather, turn, castling, ep, board } = state;
  if (!cards || cards.pendingRevive || cards.ghost || cards.fog || state.extra !== null
    || cards.skipTurns.w || cards.skipTurns.b || board.some(p => p?.masked)) return;

  // Without terrain or a forecast, burn contributes only currentBurn if
  // no capture can reach five stacks (at most 3 + 1 in applyMove).
  const passive = !weather?.tiles.length && !weather?.pending && !weather?.plan
    && board.every(p => !p || p.burn <= 3);
  let offset = 0, marks = 0;
  // Both hands are private. Neither their contents nor "shown" enters
  // the static evaluation of a fully visible board in post-game Review.
  const squares = board.map(p => {
    if (!p) return null;
    if (passive && p.burn) offset += (p.color === side ? -1 : 1) * currentBurn(p);
    const separate = splitRevive && p.color === side;
    if (separate && p.revive > 0) marks += REVIVE_RESERVE;
    return [p.id,p.color,p.type,p.abilities,p.spent,p.moved,p.boost,p.fear,p.wait,p.stun,
      p.weak,p.chill,separate ? 0 : p.revive,p.fresh,passive ? 0 : p.burn];
  });
  return { key: JSON.stringify([turn,castling,ep,weather,cards.legacyTiming,squares]), offset, marks, splitRevive };
}

type Projection = NonNullable<ReturnType<typeof staticProjection>>;
export type StaticValue = { base: number; reserve: number };

export function staticValue(state: WeirdState, side: Color, p: Projection): StaticValue {
  if (!p.splitRevive) return { base: evaluateWeirdPosition(state, side) - p.offset, reserve: 0 };
  const { base, reserve } = reviewReserve(state, side);
  return { base: base - p.offset, reserve: reserve - p.marks };
}

export function staticScore(state: WeirdState, value: StaticValue, p: Projection) {
  return value.base + p.offset + cardPotential(state, value.reserve + p.marks);
}

// The static evaluator uses real pieces, the reinforcement and its timer.
// A decoy's displayed square matters to legal actions and repetition, so this
// key is only usable at a depth-zero ghost leaf AFTER checking the real result.
export function ghostLeafKey(state: WeirdState) {
  const { board, turn, ep, castling, weather, cards } = state;
  if (!cards?.ghost || cards.pendingRevive || state.extra !== null) return;
  return JSON.stringify([board, turn, ep, castling, weather, { ...cards, ghost: { ...cards.ghost, at: null } }]);
}
