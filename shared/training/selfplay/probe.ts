import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyseWeird, type WeirdAnalysis } from '../../src/weird/engine';
import { positionFactors } from '../../src/weird/evaluate';
import { balance, total } from '../../src/weird/factors';
import { legalMoves, withSeen } from '../../src/weird/game';
import { stateFromHintSnapshot, weirdPublicSnapshot } from '../../src/weird/view';
import { nextInt } from '../../src/weird/weather/rng';
import { warnings } from '../../src/weird/weather/env';
import { digest, replay, type Game } from './games';

function compact({ best, depth, score, nodes }: WeirdAnalysis) {
  return { best: best && [best.from, best.to, best.promotion ?? '', best.via].join(''), depth, score, nodes };
}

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
    const state = at(ply);
    const snap = weirdPublicSnapshot(state);
    const visible = withSeen(stateFromHintSnapshot(snap));
    const factors = balance(positionFactors(visible), visible.turn);
    const previous = total(balance(positionFactors(visible, undefined, 0.42), visible.turn));
    const search = (maxDepth: number, maxNodes: number) => {
      const r = analyseWeird(state, { mode: 'public', maxDepth, maxNodes });
      assert(Number.isFinite(r.score) && r.nodes <= maxNodes && r.depth <= maxDepth);
      assert.equal(r.best === null, r.depth === 0);
      return r;
    };
    const base = search(2, 384);
    const more = base.depth === 2 ? base : search(2, 768);
    const deep = search(3, 4096);
    const wx = visible.weather!;
    probes.push({
      ply, q, hash: digest(snap), side: visible.turn, choices: legalMoves(visible).length,
      tiles: wx.tiles.map(t => t.skill), warnings: warnings(wx).map(t => t.skill),
      extra: visible.extra !== null, factors, previous, base: compact(base), more: compact(more),
      deep: { ...compact(deep), line: deep.line },
    });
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
