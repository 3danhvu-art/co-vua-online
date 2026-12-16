import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { start, digest } from '../phase51/games';
import { playAction, weirdStatus, type WeirdAction } from '../../../src/weird/game';

const file = (path: string) => readFileSync(new URL(path, import.meta.url));
const summary = JSON.parse(file('summary.json').toString());
const games = gunzipSync(file('games.jsonl.gz')).toString().trim().split('\n');
const seen = new Set<string>();
const counts: Record<string, number> = { win: 0, draw: 0, loss: 0, cap: 0 };
const cards: Record<string, number> = {};
let total = 0;
for (const line of games) {
  const { current, actions, hash, outcome, reason, ...meta } = JSON.parse(line);
  const { info, state: initial } = start(meta.id, 3);
  assert.deepEqual(meta, info);
  assert(['w', 'b'].includes(current));
  const key = info.id + current;
  assert(!seen.has(key));
  seen.add(key);
  let state = initial;
  for (const action of actions as WeirdAction[]) {
    const step = playAction(state, action);
    assert(step && step !== 'forbidden', key + ' ' + JSON.stringify(action));
    state = step.state;
    if ('card' in action) cards[action.card] = (cards[action.card] ?? 0) + 1;
    total++;
  }
  assert.equal(digest(state), hash);
  const status = weirdStatus(state);
  assert.equal(reason, status.over ? status.reason : 'cap');
  assert.equal(outcome, !status.over ? 'cap' : status.winner === null ? 'draw' : status.winner === current ? 'win' : 'loss');
  counts[outcome]++;
}
for (const key of seen) assert(seen.has(key.slice(0, -1) + (key.endsWith('w') ? 'b' : 'w')));
assert.deepEqual(counts, summary.outcomes);
assert.equal(total, summary.actions);
assert.equal(seen.size, summary.pairs * 2);
console.log({ games: seen.size, total, counts, cards });
