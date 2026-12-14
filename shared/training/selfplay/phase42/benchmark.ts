import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { analyseWeird, WEIRD_ANALYSIS_LIMITS } from '../../../src/weird/engine';
import { weirdPublicSnapshot } from '../../../src/weird/view';
import { digest, replay, type Game } from '../games';
import { compact, type measure } from '../metrics';

const [path, offset, count] = process.argv.slice(2);
const rows = gunzipSync(readFileSync(path)).toString().trim().split('\n');
for (const row of rows) {
  const game: Game & { probe: ReturnType<typeof measure> | null } = JSON.parse(row);
  if (game.id % Number(count) !== Number(offset)) continue;
  const p = game.probe;
  if (!p) continue;
  const state = replay(game).played[p.ply-1].state;
  assert.equal(digest(weirdPublicSnapshot(state)), p.hash);
  const search = (adaptivePublic: boolean) => {
    const limits = adaptivePublic ? WEIRD_ANALYSIS_LIMITS.public : { maxDepth: 2, maxNodes: 768 };
    const r = analyseWeird(state, { mode: 'public', ...limits, adaptivePublic });
    assert(r.nodes <= limits.maxNodes && Number.isFinite(r.score));
    return compact(r);
  };
  const [first, last] = [search(game.id % 2 === 0), search(game.id % 2 !== 0)];
  const [base, more] = game.id % 2 === 0 ? [last, first] : [first, last];
  console.log(JSON.stringify({ id: game.id, base, more }));
}
