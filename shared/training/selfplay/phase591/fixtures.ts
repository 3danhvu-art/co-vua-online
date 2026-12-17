import assert from 'node:assert/strict';
import { digest, start } from '../phase51/games';
import { load, replay } from '../phase56/common';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';

export function fixtures(folder: string, ids: number[]) {
  const samples = gunzipSync(readFileSync(join(folder,'phase59/samples.jsonl.gz')))
    .toString().trim().split('\n').map(line=>JSON.parse(line));
  return ids.map(id=>{
    const pair = load(join(folder,'phase571/games.jsonl.gz')).find(row=>row.id===id)!;
    const {hash,action} = samples.find(row=>row.id===id).review;
    const root = replay(start(id,3).state,pair.prefix);
    for (const game of pair.games) {
      let state = root;
      for (const played of game.actions) {
        if (digest(state) === hash) {
          assert.deepEqual(played, action);
          return {id,state,played};
        }
        state = replay(state,[played]);
      }
    }
    throw Error('No sample for '+id);
  });
}
