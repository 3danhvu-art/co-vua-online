import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plan, type Game } from './games';
import { auditGame } from './metrics';

function audit(game: Game) {
  const expected = plan(Math.floor(game.id / 2));
  assert.equal(game.seed, expected.seed);
  assert.equal(game.climate, expected.climate);
  assert.equal(game.split, expected.split);
  assert.deepEqual([game.white, game.black], game.id % 2 ? [expected.b, expected.a] : [expected.a, expected.b]);
  return auditGame(game);
}

for (const file of process.argv.slice(2)) {
  for (const line of readFileSync(file, 'utf8').trim().split('\n')) console.log(JSON.stringify(audit(JSON.parse(line))));
}
