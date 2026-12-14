import assert from 'node:assert/strict';
import { analyseWeird, WEIRD_ANALYSIS_LIMITS, type WeirdAnalysis } from '../../../src/weird/engine';
import { type WeirdState, type AbilityCode } from '../../../src/weird/board';
import { legalMoves, weirdHintPosition, withSeen } from '../../../src/weird/game';
import { weirdPublicSnapshot, stateFromHintSnapshot } from '../../../src/weird/view';
import { positionFactors } from '../../../src/weird/evaluate';
import { balance, difference, total } from '../../../src/weird/factors';
import { nextInt } from '../../../src/weird/weather/rng';
import { digest } from '../games';
import { read, replay, type Game42 } from './games';

// Chỉ đo ngoại tuyến từ góc nhìn bên đi. Không đưa chênh lệch này vào thanh công khai.
function skills(state: WeirdState) {
  const view = weirdHintPosition(state);
  const score = (s: WeirdState) => balance(positionFactors(s), s.turn);
  const baseline = score(view), choices = legalMoves(view).length;
  const rows = [];
  for (const [sq, p] of view.board.entries()) {
    if (!p || p.color !== view.turn) continue;
    const available = p.abilities.filter(a => !p.spent.includes(a));
    function remove(codes: AbilityCode[]) {
      const board = [...view.board];
      board[sq] = { ...p!, abilities: p!.abilities.filter(c => !codes.includes(c)) };
      const altered = withSeen({ ...view, board });
      const delta = difference(baseline, score(altered));
      return { cp: total(delta), moves: choices - legalMoves(altered).length,
        factors: Object.fromEntries(Object.entries(delta).filter(([, v]) => v !== 0)) };
    }
    const single = available.map(code => ({ code, ...remove([code]) }));
    rows.push(...single);
    if (available.length === 2) {
      const both = remove(available);
      rows.push({ code: [...available].sort().join('+'), ...both, interaction: single[0].cp + single[1].cp - both.cp });
    }
  }
  return rows;
}

function probe(game: Game42) {
  const { states, events } = replay(game);
  const last = states.at(-1)!;
  const blocked = game.reason === 'blocked' ? { real: legalMoves(last).length,
    view: legalMoves(weirdHintPosition(last)).length, ghost: !!last.cards?.ghost, fog: !!last.cards?.fog } : null;
  // Loại những lúc thanh bị ẩn. Chọn mẫu độc lập với điểm và kết quả ván.
  const pool = states.flatMap((s, i) => i >= 8 && !s.cards?.fog && !s.cards?.ghost ? [i] : []);
  if (!pool.length) return { id: game.id, events, blocked, point: null };
  const [index] = nextInt(game.seed ^ 0x36ab425, 0, pool.length - 1);
  const ply = pool[index], state = states[ply];
  const snapshot = weirdPublicSnapshot(state);
  assert(!snapshot.cards && !snapshot.weather?.hasOwnProperty('rng'));
  const view = withSeen(stateFromHintSnapshot(snapshot));
  const factors = balance(positionFactors(view), view.turn);
  const compact = (r: WeirdAnalysis) => {
    assert(Number.isFinite(r.score));
    const m = r.best;
    return { score: r.score, depth: r.depth, nodes: r.nodes, best: m && [m.from,m.to,m.promotion ?? '',m.via].join('') };
  };
  const search = (maxNodes: number, maxDepth: number) => {
    const r = analyseWeird(view, { mode: 'public', maxNodes, maxDepth });
    assert(r.nodes <= maxNodes);
    return compact(r);
  };
  let preview: ReturnType<typeof compact> | undefined;
  const adaptive = compact(analyseWeird(view, {
    mode: 'public', ...WEIRD_ANALYSIS_LIMITS.public, onPublicPreview: r => { preview = compact(r); },
  }));
  assert(adaptive.nodes <= WEIRD_ANALYSIS_LIMITS.public.maxNodes);
  assert.equal(!!preview, adaptive.nodes > 768);
  const base = search(768, 2);
  // Điểm tạm ở nút 768 có thể đã dùng một phần ngân sách để thử vòng thứ ba.
  if (preview) assert.deepEqual(preview, { ...base, nodes: 768 });
  const batch = Math.floor(game.id / 10);
  const panel = batch % 50 === 17;
  const deep = panel ? { n2048:search(2048, 3), n4096:search(4096, 3), n16384:search(16384, 3),
    n65536: batch === 467 ? search(65536, 4) : null } : null;
  const pieces = view.board.filter(Boolean).length;
  const stage = pieces <= 12 ? 'ending' : pieces <= 24 || ply >= 22 ? 'middle' : 'opening';
  const spent = state.board.flatMap(p => p?.color === state.turn ? p.spent : []);
  const weather = !!(view.weather?.tiles.length || view.weather?.pending || view.weather?.plan);
  const point = { hash: digest(snapshot), ply, stage, side: view.turn, factors, weather,
    base, adaptive, deep, skills: skills(state), spent };
  return { id: game.id, events, blocked, point };
}

const [file, start, count] = process.argv.slice(2);
for (const game of read(file)) {
  if (game.id % Number(count) === Number(start)) console.log(JSON.stringify(probe(game)));
}
