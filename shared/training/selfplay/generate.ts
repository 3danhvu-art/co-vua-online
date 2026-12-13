import assert from 'node:assert/strict';
import { generate, pairCount, replay } from './games';

const shard = Number(process.argv[2] ?? 0);
const count = Number(process.argv[3] ?? 1);
assert(Number.isInteger(shard) && Number.isInteger(count) && shard >= 0 && shard < count);
const offset = Number(process.argv[4] ?? 0);
assert(Number.isInteger(offset) && offset >= 0);
for (let i = offset + shard; i < pairCount; i += count) {
  const first = generate(i, false);
  const second = generate(i, true);
  assert.deepEqual(first.moves.slice(0, 4), second.moves.slice(0, 4));
  for (const game of [first, second]) {
    replay(game);
    console.log(JSON.stringify(game));
  }
}
