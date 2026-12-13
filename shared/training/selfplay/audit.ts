import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyseWeird } from '../../src/weird/engine';
import { playWeird, weirdForbiddenReason } from '../../src/weird/game';
import { parseSquare } from '../../src/weird/board';
import { plan, replay, type Game } from './games';

function audit(game: Game) {
  const expected = plan(Math.floor(game.id / 2));
  assert.equal(game.seed, expected.seed);
  assert.equal(game.climate, expected.climate);
  assert.equal(game.split, expected.split);
  assert.deepEqual([game.white, game.black], game.id % 2 ? [expected.b, expected.a] : [expected.a, expected.b]);
  const { start, played } = replay(game);
  const events: Record<string, number> = {};
  const diagnostics = [];
  for (const [ply, step] of played.entries()) {
    const state = ply === 0 ? start : played[ply - 1].state;
    // Force Castle không tăng đồng hồ cho đến khi đi Xe. Struggle tăng thêm một lượt.
    const promotion = step.events.some(e => e.type === 'crown');
    const delta = step.state.extra !== null ? 0 : promotion ? 2 : 1;
    assert.equal(step.state.weather!.ply - state.weather!.ply, delta);
    if (delta === 0) {
      assert.equal(step.state.turn, state.turn);
      assert.equal(game.moves[ply].via, 'forceCastle');
    }
    for (const e of step.events) {
      const tag = e.type === 'ability' ? 'ability.' + e.ability : e.type === 'skill' ? 'skill.' + e.skill : e.type;
      events[tag] = (events[tag] ?? 0) + 1;
    }
    if (!game.fallback.includes(ply) && !game.rejected.includes(ply)) continue;
    // Các lần thử không làm đổi chuỗi nước đã ghi.
    const retry = (maxNodes: number, maxDepth: number) => {
      const { best, depth, nodes } = analyseWeird(state, { mode: 'hint', maxDepth, maxNodes });
      const result = best && playWeird(state, best);
      const reason = !best ? 'budget' : !result ? 'invalid'
        : result === 'forbidden' ? weirdForbiddenReason(state, best) : 'ok';
      return { best, depth, nodes, reason };
    };
    const small = retry(384, 1);
    assert.equal(small.reason === 'budget', game.fallback.includes(ply));
    assert.notEqual(small.reason, 'ok');
    const target = small.best && state.board[parseSquare(small.best.to)!];
    diagnostics.push({ ply, small, medium: retry(768, 1), hint: retry(2048, 4),
      hidden: target?.abilities.filter(a => !target.shown.includes(a)) ?? [] });
  }
  return { id: game.id, events, diagnostics };
}

for (const file of process.argv.slice(2)) {
  for (const line of readFileSync(file, 'utf8').trim().split('\n')) console.log(JSON.stringify(audit(JSON.parse(line))));
}
