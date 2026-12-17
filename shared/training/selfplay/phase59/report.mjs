import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const parse = data => data.toString().trim().split('\n').map(line => JSON.parse(line));
const rows = parse(readFileSync(process.argv[2]));
const baseline = parse(gunzipSync(readFileSync(new URL('../phase581/samples.jsonl.gz', import.meta.url))));
assert.equal(rows.length, 400);
assert.equal(new Set(rows.map(r => r.id)).size, 400);
for (const [i,r] of rows.entries()) {
  const old = baseline[i];
  assert.equal(r.id,old.id);
  assert.equal(r.outcomes.length,2);
  assert.deepEqual(r.outcomes,old.outcomes);
  assert.deepEqual(r.meter?.after,old.meter?.after);
  assert.equal(r.meter?.hash,old.meter?.hash);
  assert.equal(r.review?.hash,old.review?.hash);
  assert.deepEqual(r.review?.action,old.review?.action);
  assert.deepEqual(r.review?.before,old.review?.after);
}

const samples = rows.filter(r => r.review);
const ids = condition => samples.filter(r => condition(r.review,r)).map(r => r.id);
const higher = ids(r => r.after.depth > r.before.depth);
const lower = ids(r => r.after.depth < r.before.depth);
const short = ids(r => r.reason);
const budget = ids(r => r.reason === 'budget');
assert.equal(short.length,58);
assert.equal(budget.length,13);
assert.deepEqual(lower,[]);
assert(higher.every(id => budget.includes(id)));

function stats(side) {
  let nodes = 0, hits = 0;
  const depth = {};
  for (const { review } of samples) {
    const r = review[side];
    assert(r.nodes <= 4096 && r.hits <= 4096);
    depth[r.depth] = (depth[r.depth] ?? 0) + 1;
    nodes += r.nodes;
    hits += r.hits;
  }
  return { depth, nodes, hits, visits: nodes + hits, over4096WithHits: ids(r => r[side].nodes + r[side].hits > 4096).length };
}

const changed = samples.filter(r => !r.review.matched);
const newLoss = (before, after, key) => before[key] > -50000 && after[key] <= -50000;
function losses(key) {
  const found = changed.filter(({review:r}) => newLoss(r.reference ?? r.before,r.after,key));
  const confirmed = found.filter(({check,review}) =>
    check.deeper.depth === 4 && check.deeper[key] === review.after[key]);
  return { count:found.length, sameScoreAtFour:confirmed.length,
    exceptions:found.filter(r=>!confirmed.includes(r)).map(r=>r.id) };
}
const remaining = samples.filter(r=>r.diagnostic).map(r=>({
  id:r.id, card:r.review.action.card, depth:r.diagnostic.after.depth, nodes:r.diagnostic.after.nodes,
}));
assert.equal(remaining.length + higher.length,budget.length);
const report = {
  games:rows.length*2, pairs:rows.length, publicUnchanged:rows.filter(r=>r.meter).length,
  review: {
    samples:samples.length, cards:ids(r=>r.action.card).length,
    before:stats('before'), after:stats('after'),
    short:short.length, immediate:ids(r=>r.reason === 'win').length,
    forcedLoss:ids(r=>r.reason === 'loss').length, budget, higher, lower, remaining,
    changedAtMatchedDepth:changed.map(r=>r.id),
    deeperCompleted:changed.filter(r=>r.check.deeper.depth === 4).length,
    newlyLosingPosition:losses('score'), newlyLosingAction:losses('played'), newlyLosingHold:losses('hold'),
    newPlayedMateReplayed:changed.filter(r=>newLoss(r.review.reference ?? r.review.before,r.review.after,'played')
      && r.check.result.reason === 'checkmate' && r.check.line.length > 0).length,
    gradeConflict:changed.filter(r=>r.review.after.grade === 'blunder' && r.check.deeper.grade === 'best').map(r=>r.id),
  },
};
// Restricted positions where every root move loses must not receive a
// blunder label simply because only the played branch was extended.
for (const id of [12591,12743,13717]) {
  const {review,check} = rows.find(r => r.id === id);
  assert.equal(review.after.score,review.after.played);
  assert.equal(review.after.score,check.deeper.score);
  assert.equal(review.after.grade,'best');
}
assert.deepEqual(report.review.gradeConflict,[]);
assert.equal(report.review.deeperCompleted,changed.length);
for (const key of ['score','played','hold']) assert.deepEqual(losses(key).exceptions,[]);
for (const {review,check} of changed) {
  if (!newLoss(review.reference ?? review.before,review.after,'played')) continue;
  assert.deepEqual(check.line[0],review.action);
  assert.equal(check.result.reason,'checkmate');
}
for (const id of [12711,13383]) {
  const {review} = rows.find(r => r.id === id);
  assert.equal(review.after.score,99997);
  assert.equal(review.after.depth,3);
}
console.log(JSON.stringify(report,null,2));
