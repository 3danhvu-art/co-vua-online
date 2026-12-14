import assert from 'node:assert/strict';
import { parseSquare, type WeirdState } from '../../src/weird/board';
import { analyseWeird, type WeirdAnalysis } from '../../src/weird/engine';
import { positionFactors } from '../../src/weird/evaluate';
import { balance, total } from '../../src/weird/factors';
import { legalMoves, playWeird, weirdForbiddenReason, withSeen } from '../../src/weird/game';
import { stateFromHintSnapshot, weirdPublicSnapshot } from '../../src/weird/view';
import { warnings } from '../../src/weird/weather/env';
import { digest, replay, type Game } from './games';

export function compact({ best, depth, score, nodes }: WeirdAnalysis) {
  return { best: best && [best.from, best.to, best.promotion ?? '', best.via].join(''), depth, score, nodes };
}

export function measure(state: WeirdState, ply: number, q: number) {
  const snap = weirdPublicSnapshot(state);
  const visible = withSeen(stateFromHintSnapshot(snap));
  const factors = balance(positionFactors(visible), visible.turn);
  const previous = total(balance(positionFactors(visible, undefined, 0.42), visible.turn));
  const search = (maxDepth: number, maxNodes: number) => {
    const r = analyseWeird(state, { phase4Corpus: true, mode: 'public', maxDepth, maxNodes });
    assert(Number.isFinite(r.score) && r.nodes <= maxNodes && r.depth <= maxDepth);
    assert.equal(r.best === null, r.depth === 0);
    return r;
  };
  const base = search(2, 384);
  const more = base.depth === 2 ? base : search(2, 768);
  const deep = search(3, 4096);
  const wx = visible.weather!;
  return {
    ply, q, hash: digest(snap), side: visible.turn, choices: legalMoves(visible).length,
    tiles: wx.tiles.map(t => t.skill), warnings: warnings(wx).map(t => t.skill),
    extra: visible.extra !== null, factors, previous, base: compact(base), more: compact(more),
    deep: { ...compact(deep), line: deep.line },
  };
}

export function auditGame(game: Game, { start, played } = replay(game)) {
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
      const { best, depth, nodes } = analyseWeird(state, { phase4Corpus: true, mode: 'hint', maxDepth, maxNodes });
      const result = best && playWeird(state, best);
      const reason = !best ? 'budget' : !result ? 'invalid'
        : result === 'forbidden' ? weirdForbiddenReason(state, best) : 'ok';
      return { best, depth, nodes, reason };
    };
    const small = retry(384, 1);
    assert.equal(small.reason === 'budget', game.fallback.includes(ply));
    assert.notEqual(small.reason, 'ok');
    // Ăn qua đường: Tốt bị bắt nằm trên hàng xuất phát của quân ăn.
    const move = small.best;
    const target = move && state.board[parseSquare(move.via === 'enpassant' ? move.to[0] + move.from[1] : move.to)!];
    diagnostics.push({ ply, small, medium: retry(768, 1), hint: retry(2048, 4),
      hidden: target?.abilities.filter(a => !target.shown.includes(a)) ?? [] });
  }
  return { id: game.id, events, diagnostics };
}
