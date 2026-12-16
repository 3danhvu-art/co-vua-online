import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { planBotTurn } from '../../../src/weird/bot/levels';
import { toMoveInput } from '../../../src/weird/engine';
import { isGhostActive, playAction, viewMoves, weirdStatus, type WeirdAction } from '../../../src/weird/game';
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

// A positive witness is meaningful even in fog. An empty list does not
// exclude a free card plus move, a second rook move or a hidden threat.
export function winningBoardReplies(root: WeirdState, state: WeirdState) {
  const winning: ReturnType<typeof toMoveInput>[] = [];
  if (state.turn === root.turn || weirdStatus(state).over || isGhostActive(state)
      || state.cards?.pendingRevive || state.extra !== null) return winning;
  for (const move of viewMoves(state)) {
    const action = toMoveInput(move);
    const reply = playAction(state, action);
    if (!reply || reply === 'forbidden') continue;
    const end = weirdStatus(reply.state);
    if (end.over && end.winner === state.turn) winning.push(action);
  }
  return winning;
}
