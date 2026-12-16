import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { planBotTurn } from '../../../src/weird/bot/levels';
import { playAction, type WeirdAction } from '../../../src/weird/game';
import { weirdHintSnapshot } from '../../../src/weird/view';
import { applyBotActions } from '../../../../web/src/weird/useWeirdBot';
import type { WeirdState } from '../../../src/weird/board';
import type { Pair } from './arena';

export function load(path: string): Pair[] {
  return gunzipSync(readFileSync(path)).toString().trim().split('\n').map(line => JSON.parse(line));
}

export function replay(s: WeirdState, actions: WeirdAction[]) {
  for (const action of actions) {
    const result = playAction(s, action);
    assert(result && result !== 'forbidden', JSON.stringify(action));
    s = result.state;
  }
  return s;
}

export function plan(state: WeirdState, planner: typeof planBotTurn, seed: number, index: number, maxNodes: number, hold = false) {
  const snapshot = weirdHintSnapshot(state);
  // For the comparison branch only, disable card choices in the bot's view during
  // the first decision. Apply the resulting move to the untouched real position.
  if (hold) snapshot.cards = { ...snapshot.cards!, turnCard: true };
  let rand = (seed ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  const random = () => ((rand = (Math.imul(rand, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const result = planner(snapshot, 'hard', { random, now: () => 0, maxNodes });
  const played = applyBotActions(state, hold ? [] : result.actions, result.candidates);
  assert(played.actions.length > 0);
  return played;
}
