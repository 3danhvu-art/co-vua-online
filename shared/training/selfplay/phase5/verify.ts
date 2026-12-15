/** Compare the integrated worker search to the archived 4.2.2 public bar and replay both review lines. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { analyseWeird, WEIRD_ANALYSIS_LIMITS, type WeirdAnalysis } from '../../../src/weird/engine';
import { playAction, type WeirdAction } from '../../../src/weird/game';
import { weirdPublicSnapshot } from '../../../src/weird/view';
import { digest, replay, type Game } from '../games';
import { compact } from '../metrics';

const read = (path: string) => gunzipSync(readFileSync('shared/training/selfplay/' + path + '.jsonl.gz'))
  .toString().trim().split('\n').map(line => JSON.parse(line));
const games: (Game & { probe: { ply: number; hash: string } })[] = read('expanded/phase4-2000');
const reference = read('phase422/benchmark');
const totals = { public: 0, review: 0, top: 0, incomplete: 0, w: 0, b: 0, ice: 0, lava: 0, disaster: 0 };
for (const { id, ...expected } of reference) {
  if (id % 37) continue;
  const game = games[id];
  const { ply, hash } = game.probe;
  const state = replay(game).played[ply - 1].state;
  assert.equal(digest(weirdPublicSnapshot(state)), hash);
  const bar = analyseWeird(state, { mode: 'public', ...WEIRD_ANALYSIS_LIMITS.public });
  assert.deepEqual(compact(bar), expected);
  totals.public++;
  const played = game.moves[ply];
  if (!played) continue;
  const replayLine = (line: WeirdAction[]) => {
    let cursor = state;
    for (const action of line) {
      const step = playAction(cursor, action);
      assert(step && step !== 'forbidden', 'illegal action at game ' + id);
      cursor = step.state;
    }
  };
  const options = { mode: 'review', profile: 'browser', now: () => 0, maxNodes: 4096 } as const;
  const rounds: WeirdAnalysis[] = [];
  const r = analyseWeird(state, { ...options, played, onIteration: x => rounds.push(x) });
  assert(r.nodes <= options.maxNodes);
  if (!r.depth) {
    assert(!r.review && !rounds.length);
    totals.incomplete++;
    continue;
  }
  assert.deepEqual(r, { ...rounds.at(-1), nodes: r.nodes });
  assert(r.best && r.review && r.score !== null && r.playedScore === r.review.score && r.playedScore <= r.score);
  replayLine(r.line);
  replayLine(r.review.line);
  totals.review++;
  totals[state.turn]++;
  totals[game.climate]++;
  // Đưa nước số một lên đầu, giữ nguyên độ sâu. Thứ tự duyệt không được thay đổi điểm.
  const top = analyseWeird(state, { ...options, played: r.best, maxDepth: r.depth, maxNodes: 32768 });
  assert.equal(top.depth, r.depth);
  assert.equal(top.score, r.score);
  assert.equal(top.playedScore, top.score);
  assert(top.review && ['best', 'brilliant'].includes(top.review.kind));
  totals.top++;
}
assert(totals.public && totals.w && totals.b && totals.ice && totals.lava && totals.disaster);
console.log(JSON.stringify(totals));
