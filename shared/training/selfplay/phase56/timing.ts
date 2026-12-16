import assert from 'node:assert/strict';
import { start } from '../phase51/games';
import { planBotTurn, LEVELS } from '../../../src/weird/bot/levels';
import { weirdHintSnapshot } from '../../../src/weird/view';
import { applyBotActions } from '../../../../web/src/weird/useWeirdBot';
import { toMoveInput } from '../../../src/weird/engine';
import { playAction, viewMoves, weirdStatus } from '../../../src/weird/game';
import { load, replay } from './common';

// A separate diagnostic with the real hard-mode clock. The four cases are
// those where a winning board reply seen at 96 nodes disappears from the
// visible-board audit at 384. No timings feed the deterministic corpus.
for (const pair of load(process.argv[2])) {
  if (![12709,12905,13337,13872].includes(pair.id)) continue;
  const root = replay(start(pair.id,3).state,pair.prefix);
  const snapshot = weirdHintSnapshot(root);
  const before = performance.now();
  const result = planBotTurn(snapshot,'hard',{now: () => performance.now()});
  const ms = Math.round(performance.now() - before);
  const { actions, state } = applyBotActions(root,result.actions,result.candidates);
  assert(state.turn !== root.turn && !weirdStatus(state).over);
  const winning = [];
  for (const m of viewMoves(state)) {
    const action = toMoveInput(m);
    const reply = playAction(state,action);
    if (!reply || reply === 'forbidden') continue;
    const end = weirdStatus(reply.state);
    if (end.over && end.winner === state.turn) winning.push(action);
  }
  console.log(JSON.stringify({ id:pair.id, ms, budget: LEVELS.hard.ms, actions, winning }));
}
