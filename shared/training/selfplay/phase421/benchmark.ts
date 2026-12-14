import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { analyseWeird, WEIRD_ANALYSIS_LIMITS } from '../../../src/weird/engine';
import { weirdPublicSnapshot } from '../../../src/weird/view';
import { digest, replay, type Game } from '../games';
import { compact, type measure } from '../metrics';

const [file, offset, count] = process.argv.slice(2);
for (const line of gunzipSync(readFileSync(file)).toString().trim().split('\n')) {
  const g: Game & { probe: ReturnType<typeof measure> | null } = JSON.parse(line);
  if (g.id % Number(count) !== Number(offset) || !g.probe) continue;
  const p = g.probe;
  const state = replay(g).played[p.ply - 1].state;
  assert.equal(digest(weirdPublicSnapshot(state)), p.hash);
  let preview = false;
  const r = analyseWeird(state, { mode: 'public', ...WEIRD_ANALYSIS_LIMITS.public,
    onPublicPreview: data => {
      assert(!preview);
      assert.equal(data.nodes, 768);
      preview = true;
    } });
  assert.equal(preview, r.nodes > 768);
  assert(r.nodes <= WEIRD_ANALYSIS_LIMITS.public.maxNodes && Number.isFinite(r.score));
  console.log(JSON.stringify({ id: g.id, ...compact(r) }));
}
