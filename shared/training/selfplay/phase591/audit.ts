// Use the original game selection, checksums, replay, public and matched
// depth controls. The runner builds baseline.cjs from the 5.9 commit.
import '../phase59/audit';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { start, digest } from '../phase51/games';
import { load, replay } from '../phase56/common';
import { analyseWeird } from '../../../src/weird/engine';
import { weirdStatus } from '../../../src/weird/game';

const [source, folder, first] = process.argv.slice(2);
const file = join(folder, first + '.jsonl');
const rows = readFileSync(file,'utf8').trim().split('\n').map(line => JSON.parse(line));
const archive = gunzipSync(readFileSync(join(dirname(source),'../phase59/samples.jsonl.gz')));
const losses = new Set(archive.toString().trim().split('\n').map(line => JSON.parse(line))
  .filter(({review:r}) => r && (r.reference ?? r.before).played > -50000 && r.after.played < -50000)
  .map(r => r.id));
assert.equal(losses.size,26);
const pairs = load(source);
for (const row of rows) {
  if (!losses.has(row.id)) continue;
  const pair = pairs.find(p => p.id === row.id)!;
  const root = replay(start(row.id,3).state,pair.prefix);
  const {hash, action, after} = row.review;
  // The original audit records the best line, which can differ from
  // the played line (especially when both consist solely of board moves).
  find: for (const game of pair.games) {
    let state = root;
    for (const step of game.actions) {
      if (digest(state) === hash && JSON.stringify(step) === JSON.stringify(action)) {
        const r = analyseWeird(state,{mode:'review',profile:'browser',now:()=>0,maxDepth:3,maxNodes:4096,played:action});
        assert.equal(r.playedScore,after.played);
        assert.equal(r.playedScore,-99996);
        const line = r.playedActionLine ?? r.review?.line ?? r.actionLine ?? r.line;
        assert.deepEqual(line[0],action);
        const result = weirdStatus(replay(state,line));
        assert.deepEqual(result,{over:true,reason:'checkmate',winner:state.turn === 'w' ? 'b' : 'w'});
        row.retained = {line,result};
        break find;
      }
      state = replay(state,[step]);
    }
  }
  assert(row.retained,String(row.id));
}
writeFileSync(file,rows.map(row => JSON.stringify(row)).join('\n')+'\n');
