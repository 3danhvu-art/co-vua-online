import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playPairSide, replay } from '../games';
import { schedule, type Pair } from './schedule';

const [file, shard, count] = process.argv.slice(2);
if (shard === undefined) {
  console.log(JSON.stringify(schedule(file)));
} else {
  const pairs: Pair[] = JSON.parse(readFileSync(file, 'utf8'));
  assert(+count > 0 && +shard >= 0 && +shard < +count);
  for (const plan of pairs) {
    if (plan.pair % +count !== +shard) continue;
    for (const swap of [false, true]) {
      const game = playPairSide(plan.pair, swap, plan, plan.opening);
      assert.deepEqual(game.moves.slice(0,4), plan.opening);
      replay(game);
      console.log(JSON.stringify({ ...game, group: plan.group }));
    }
  }
}
