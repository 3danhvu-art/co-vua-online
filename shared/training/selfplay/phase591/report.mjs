import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const parse = data => data.toString().trim().split('\n').map(line => JSON.parse(line));
const rows = parse(readFileSync(process.argv[2]));
const old = parse(gunzipSync(readFileSync(new URL('../phase59/samples.jsonl.gz',import.meta.url))));
assert.equal(rows.length,400);
assert.equal(new Set(rows.map(r=>r.id)).size,400);
for (const [i,r] of rows.entries()) {
  const ref = old[i];
  assert.equal(r.id,ref.id);
  assert.equal(r.outcomes.length,2);
  assert.deepEqual(r.outcomes,ref.outcomes);
  assert.equal(r.meter?.hash,ref.meter?.hash);
  assert.deepEqual(r.meter?.after,ref.meter?.after);
  assert.equal(r.review?.hash,ref.review?.hash);
  assert.deepEqual(r.review?.action,ref.review?.action);
  assert.deepEqual(r.review?.before,ref.review?.after);
}
const samples = rows.filter(r => r.review);
const ids = fn => samples.filter(row=>fn(row.review,row)).map(row=>row.id);
const stats = key => {
  const depth = {};
  let nodes = 0, hits = 0, over4096WithHits = 0;
  for (const {review} of samples) {
    const v = review[key];
    assert(v.nodes <= 4096 && v.hits <= 4096);
    depth[v.depth] = (depth[v.depth] ?? 0) + 1;
    nodes += v.nodes;
    hits += v.hits;
    if (v.nodes + v.hits > 4096) over4096WithHits++;
  }
  return {depth,nodes,hits,visits:nodes+hits,over4096WithHits};
};
const recovered = samples.filter(r=>r.review.reason==='budget').map(({id,review:r})=>{
  assert.equal(r.after.depth,3);
  assert(r.matched);
  return {id,card:r.action.card,oldNodes:r.reference.nodes,...r.after};
});
assert.equal(recovered.length,5);
const changed = samples.filter(r=>!r.review.matched).map(({id,review:r,check})=>{
  const {before,after} = r;
  assert.equal(after.depth,3);
  assert.equal(check.deeper.depth,4);
  assert.equal(after.played,-99996);
  assert.equal(after.played,check.deeper.played);
  assert.deepEqual(check.line[0],r.action);
  assert.equal(check.result.reason,'checkmate');
  if (after.hold < -50000) assert.equal(after.hold,check.deeper.hold);
  return {id,before:before.played,after:after.played,hold:after.hold,control:check.deeper.played};
});
assert(changed.some(r=>r.id===12772));
for (const id of [12591,12743,13717]) {
  const {after} = samples.find(r=>r.id===id).review;
  assert.equal(after.grade,'best');
  assert.equal(after.played,after.score);
  assert.equal(after.score,-99996);
}
for (const id of [12711,13383]) assert.equal(samples.find(r=>r.id===id).review.after.score,99997);
const lower = ids(r=>r.after.depth<r.before.depth);
const retained = ids((r,row)=>row.retained?.result.reason==='checkmate');
assert.equal(retained.length,26);
assert.deepEqual(lower,[]);
assert.equal(samples.length,393);
const publicUnchanged = rows.filter(r=>r.meter).length;
assert.equal(publicUnchanged,393);
const immediate = ids(r=>r.reason==='win').length, forcedLoss = ids(r=>r.reason==='loss').length;
assert.equal(immediate,8);
assert.equal(forcedLoss,37);
console.log(JSON.stringify({baseline:'d2f8042592b728ad130084a854db28d57c04fcb1',
  games:rows.length*2,pairs:rows.length,publicUnchanged,review:{
    samples:samples.length,cards:ids(r=>r.action.card).length,before:stats('before'),after:stats('after'),
    lower,immediate,forcedLoss,retained,recovered,changed,
    changedBestAtEqualDepth:ids(r=>r.before.depth===r.after.depth&&JSON.stringify(r.before.best)!==JSON.stringify(r.after.best)),
  }},null,2));
