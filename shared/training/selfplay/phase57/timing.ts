// Repeat the 42 pressure positions under wall-clock limits in Node. This is
// diagnostic data only, separate from the fixed-node regression assertions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start } from '../phase51/games';
import { load, replay } from '../phase56/common';
import { planBotTurn } from '../../../src/weird/bot/levels';
import { analyseWeird } from '../../../src/weird/engine';
import { weirdStatus } from '../../../src/weird/game';
import { weirdHintSnapshot } from '../../../src/weird/view';
import { applyBotActions } from '../../../../web/src/weird/useWeirdBot';

const ids = new Set(readFileSync(process.argv[3], 'utf8').trim().split('\n').map(line => JSON.parse(line).id));
assert.equal(ids.size, 42);
const now = () => performance.now();
for (const pair of load(process.argv[2])) {
  const { id } = pair;
  if (!ids.delete(id)) continue;
  const root = replay(start(id, 3).state, pair.prefix);
  const game = pair.games.find(g => g.current === root.turn)!;
  if ([13176, 12946, 12301].includes(id)) {
    // At 13176 the tactical card is in the responding side's hand.
    const state = id === 13176 ? replay(root, game.actions.slice(0, game.lengths[0])) : root;
    const before = now();
    const bot = planBotTurn(weirdHintSnapshot(state), 'hard', { now });
    const decision = applyBotActions(state, bot.actions, bot.candidates);
    console.log(JSON.stringify({ id, bot: decision.actions, end: weirdStatus(decision.state), ms: Math.round(now() - before) }));
  }
  const before = now();
  const review = analyseWeird(root, { mode: 'review', played: game.actions[0], profile: 'browser', now, explain: true });
  console.log(JSON.stringify({ id, proof: review.turnProof?.kind ?? null, depth: review.depth,
    ms: Math.round(now() - before), nodes: review.nodes }));
}
assert.equal(ids.size, 0);
