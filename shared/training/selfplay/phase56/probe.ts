import assert from 'node:assert/strict';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { start } from '../phase51/games';
import { planBotTurn } from '../../../src/weird/bot/levels';
import { legalMoves, weirdStatus, type WeirdAction } from '../../../src/weird/game';
import { REINFORCE_WAIT } from '../../../src/weird/cards/effects/reinforce';
import { load, plan, replay } from './common';

const { planBotTurn: baseline } = require('./baseline.cjs') as { planBotTurn: typeof planBotTurn };
const [source, folder, first, stride] = process.argv.slice(2);
const pairs = load(source);
for (let i = Number(first); i < pairs.length; i += Number(stride)) {
  const pair = pairs[i];
  if (pair.group === 'opening') continue;
  const { state } = start(pair.id, 3);
  const root = replay(state, pair.prefix);
  const rows = pair.games.map(game => {
    const planner = (turn: string) => turn === game.current ? planBotTurn : baseline;
    const regular = plan(root, planner(root.turn), pair.seed, 0, pair.nodes);
    assert.deepEqual(regular.actions, game.actions.slice(0, game.lengths[0]));
    if (pair.group !== 'fog' && pair.group !== 'reinforce') {
      const deep = plan(root, planner(root.turn), pair.seed, 0, pair.nodes * 4);
      return { current: game.current, deep: deep.actions };
    }
    // Counterfactual continuation. Replace the original cast (including the
    // placement fake) with a board move. Subsequent choices use normal rules.
    const cut = pair.prefix.length - (pair.group === 'fog' ? 1 : 2);
    let s = replay(state, pair.prefix.slice(0, cut));
    const cast = pair.prefix[cut];
    assert('card' in cast && cast.card === pair.group);
    if (!legalMoves(s).length) return { current: game.current, hold: null };
    const duration = pair.group === 'fog' ? 5 : REINFORCE_WAIT[cast.piece!];
    const target = s.weather!.ply + 1 + 2 * duration;
    const hold: WeirdAction[] = [];
    for (let step = -1; s.weather!.ply < target && !weirdStatus(s).over; step++) {
      assert(step < 60);
      const decision = plan(s, planner(s.turn), pair.seed, step, pair.nodes, step === -1);
      if (step === -1) assert('from' in decision.actions[0]);
      s = decision.state;
      hold.push(...decision.actions);
    }
    return { current: game.current, hold };
  });
  writeFileSync(join(folder, pair.id + '.json'), JSON.stringify({ id: pair.id, rows }));
}
