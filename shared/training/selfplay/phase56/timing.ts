import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { start } from '../phase51/games';
import { planBotTurn, LEVELS } from '../../../src/weird/bot/levels';
import { weirdHintSnapshot } from '../../../src/weird/view';
import { applyBotActions } from '../../../../web/src/weird/useWeirdBot';
import { weirdStatus } from '../../../src/weird/game';
import { load, replay, winningBoardReplies } from './common';

// Pass a saved JSONL file to repeat the same sample, or default to the four
// original cases. Wall-clock timings never feed the deterministic games.
const ids = process.argv[3]
  ? readFileSync(process.argv[3], 'utf8').trim().split('\n').map(line => JSON.parse(line).id as number)
  : [12709,12905,13337,13872];
for (const pair of load(process.argv[2])) {
  if (!ids.includes(pair.id)) continue;
  const root = replay(start(pair.id,3).state,pair.prefix);
  const snapshot = weirdHintSnapshot(root);
  const before = performance.now();
  const result = planBotTurn(snapshot,'hard',{now: () => performance.now()});
  const ms = Math.round(performance.now() - before);
  const { actions, state } = applyBotActions(root,result.actions,result.candidates);
  assert(actions.length && (state.weather!.ply > root.weather!.ply || weirdStatus(state).over));
  const winning = winningBoardReplies(root, state);
  console.log(JSON.stringify({ id:pair.id, ms, budget: LEVELS.hard.ms, actions, winning }));
}
