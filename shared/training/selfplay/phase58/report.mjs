import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const rows = readFileSync(process.argv[2],'utf8').trim().split('\n').map(s => JSON.parse(s));
assert.equal(rows.length,400);
assert.equal(new Set(rows.map(r => r.id)).size,400);
assert(rows.every(r => r.outcomes.length === 2));
function compare(key) {
  const sample = rows.filter(r => r[key]);
  const ids = condition => sample.filter(r => condition(r[key].before,r[key].after)).map(r => r.id);
  const stats = side => {
    const depth = {}, pick = sample.map(r => r[key][side]);
    for (const result of pick) depth[result.depth] = (depth[result.depth] ?? 0) + 1;
    return { depth, nodes:pick.reduce((sum,r) => sum + r.nodes,0) };
  };
  return { samples:sample.length, before:stats('before'), after:stats('after'),
    lower:ids((a,b) => a.depth > b.depth), higher:ids((a,b) => a.depth < b.depth),
    changedScore:ids((a,b) => a.score !== b.score),
    changedAtSameDepth:ids((a,b) => a.depth === b.depth && a.score !== b.score),
    changedPlayedAtSameDepth:ids((a,b) => a.depth === b.depth && a.played !== b.played),
    lostMate:ids((a,b) => Math.abs(a.score) >= 50000 && Math.abs(b.score) < 50000),
  };
}
const meter = compare('meter'), review = compare('review');
const extended = rows.filter(r => r.review?.deeper);
assert.equal(extended.length,review.lower.length);
review.maxNodesForRecovery = Math.max(0,...extended.map(r => r.review.deeper.nodes));
review.cardSamples = rows.filter(r => r.review?.action.card).length;
review.changedPlayedLine = rows.filter(r => r.review?.playedLine).map(r=>r.id);
console.log(JSON.stringify({games:rows.length*2,pairs:rows.length,meter,review},null,2));
