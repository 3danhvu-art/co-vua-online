import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(s => JSON.parse(s));
const focus = JSON.parse(readFileSync(new URL('../phase58/summary.json', import.meta.url))).review.lower;
assert.equal(rows.length, 400);
assert.equal(new Set(rows.map(r => r.id)).size, 400);
assert(rows.every(r => r.outcomes.length === 2));
const meter = rows.filter(r => r.meter);
for (const { meter: m } of meter) assert.deepEqual(m.before, m.after);
const reviews = rows.filter(r => r.review);
const ids = condition => reviews.filter(r => condition(r.review)).map(r => r.id);
const higher = ids(r => r.after.depth > r.before.depth);
const lower = ids(r => r.after.depth < r.before.depth);
assert.deepEqual(lower, []);
assert(focus.every(id => higher.includes(id)));
assert(reviews.every(r => r.review.matched && r.review.after.nodes <= 4096 && r.review.after.hits <= 4096));

function stats(key) {
  const depth = {};
  let nodes = 0, hits = 0;
  for (const { review } of reviews) {
    const r = review[key];
    depth[r.depth] = (depth[r.depth] ?? 0) + 1;
    nodes += r.nodes;
    hits += r.hits;
  }
  return { depth, nodes, hits, visits: nodes + hits };
}

const recovered = reviews.filter(r => focus.includes(r.id)).map(({ id, review }) => {
  const { nodes, hits, score, played, hold } = review.after;
  return { id, card: review.action.card, nodes, hits, visits: nodes + hits, score, played, hold };
});
const extended = rows.filter(r => r.deeper).map(({ id, review, deeper }) => {
  const { before, after } = deeper;
  assert.deepEqual([before.depth, before.score, before.played, before.hold],
    [after.depth, after.score, after.played, after.hold], String(id));
  return { id, depth: after.depth, score: after.score, played: after.played, hold: after.hold,
    changedScore: review.after.score !== after.score, changedPlayed: review.after.played !== after.played };
});
assert.equal(extended.length, rows.filter(r => focus.includes(r.id) || r.review?.playedLine).length);
console.log(JSON.stringify({
  games: rows.length * 2, pairs: rows.length, samePublic: meter.length,
  review: {
    samples: reviews.length, cardSamples: ids(r => r.action.card).length,
    before: stats('before'), after: stats('after'), higher, lower,
    mismatchedAtMatchedDepth: ids(r => !r.matched),
    changedBestAtSameDepth: ids(r => r.before.depth === r.after.depth &&
      JSON.stringify(r.before.best) !== JSON.stringify(r.after.best)),
    withReuse: ids(r => r.after.hits > 0).length,
    over4096IncludingHits: ids(r => r.after.nodes + r.after.hits > 4096),
    playedLines: ids(r => r.playedLine), recovered, extended,
  },
}, null, 2));
