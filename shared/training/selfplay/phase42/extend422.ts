/** Chỉ nối tiếp ba ván 4.2.1 đã gỡ kẹt nhưng chạm giới hạn 192 hành động. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { digest } from '../games';
import { generate, replay } from './games';

const limit = 512;
for (const line of gunzipSync(readFileSync(process.argv[2])).toString().trim().split('\n')) {
  const { id, resumed } = JSON.parse(line);
  if (resumed?.reason !== 'cap') continue;
  const game = generate(id, limit);
  const { states, end } = replay(game, limit);
  assert(game.actions.length > 192 && game.reason !== 'blocked');
  assert.equal(digest(states[192]), resumed.hash);
  console.log(JSON.stringify({ id, length: game.actions.length, reason: game.reason,
    winner: game.winner, clock: end.cards!.clock, hash: game.hash }));
}
