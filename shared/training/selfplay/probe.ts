import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyseWeird } from '../../src/weird/engine';
import { nextInt } from '../../src/weird/weather/rng';
import { replay, type Game } from './games';
import { compact, measure } from './metrics';

function probe(game: Game) {
  const { start, played } = replay(game);
  const at = (ply: number) => ply === 0 ? start : played[ply - 1].state;
  const indices = played.map((_, i) => i).filter(i => i >= 8);
  const sample = (list: number[], seed: number) => list[nextInt(seed, 0, list.length - 1)[0]];
  // Một vị trí trong mỗi phần tư của ván. Không chọn theo điểm hay bên thắng.
  const probes = [];
  for (let q = 0; q < 4; q++) {
    const chunk = indices.slice(Math.floor(q * indices.length / 4), Math.floor((q + 1) * indices.length / 4));
    if (!chunk.length) continue;
    const ply = sample(chunk, game.seed ^ (q + 37));
    probes.push(measure(at(ply), ply, q));
  }
  // Mẫu riêng cho xem lại, có thông tin đầy đủ. Không dùng làm nhãn điểm công khai.
  const tactical = indices.filter(i => played[i].events.some(e =>
    e.type === 'ability' || e.type === 'fell' || e.type === 'burned' || e.type === 'crown' || e.type === 'stunned'));
  const selected = new Set([...game.fallback, ...game.rejected]);
  if (tactical.length) selected.add(sample(tactical, game.seed ^ 123));
  const reviews = [...selected].map(ply => {
    const r = analyseWeird(at(ply), { mode: 'review', played: game.moves[ply], maxDepth: 5, maxNodes: 4096 });
    assert.equal(!!r.review, r.depth > 0);
    if (r.review) assert(r.review.score <= r.score);
    return { ply, ...compact(r), line: r.line, review: r.review };
  });
  return { id: game.id, probes, reviews };
}

for (const line of readFileSync(process.argv[2], 'utf8').trim().split('\n')) {
  const game: Game = JSON.parse(line);
  console.log(JSON.stringify(probe(game)));
}
