import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { analyseWeird } from '../../../src/weird/engine';
import { playWeird } from '../../../src/weird/game';
import { weirdPublicSnapshot } from '../../../src/weird/view';
import { warnings } from '../../../src/weird/weather/env';
import { digest, replay, type Game } from '../games';
import { compact, type auditGame, type measure } from '../metrics';

// Cố định ngân sách của đợt 4.1 kể cả khi worker thay cấu hình.
const WEIRD_ANALYSIS_LIMITS = {
  public: { maxDepth: 2, maxNodes: 768 }, hint: { maxDepth: 4, maxNodes: 2048 },
};
type Stored = Game & {
  attempts: ReturnType<typeof auditGame>['diagnostics'];
  probe: ReturnType<typeof measure> | null;
};
const [path, offset, count] = process.argv.slice(2);
const raw = gunzipSync(readFileSync(path)).toString().trim().split('\n');
for (const line of raw) {
  const game: Stored = JSON.parse(line);
  if (game.id % Number(count) !== Number(offset)) continue;
  const { played } = replay(game);
  const at = (ply: number) => played[ply - 1].state;
  const point = game.probe;
  function runHint(ply: number, limits: { maxDepth: number; maxNodes: number }) {
    const state = at(ply);
    const result = analyseWeird(state, { mode: 'hint', ...limits });
    assert(result.nodes <= limits.maxNodes && Number.isFinite(result.score));
    assert.equal(!!result.fallback, result.depth === 0 && !!result.best);
    // Chỉ đối chiếu với bàn thật sau khi đã chốt nước từ góc nhìn người chơi.
    const step = result.best && playWeird(state, result.best);
    assert(!result.best || step);
    return { ...compact(result), reason: !step ? 'empty' : step === 'forbidden' ? 'forbidden'
      : result.fallback ? 'fallback' : 'ok' };
  }
  const small = { maxDepth: 1, maxNodes: 384 };
  const attempts = game.attempts.map(({ ply }) => {
    const state = at(ply), wx = state.weather!;
    const upcoming = warnings(wx).some(p => p.at === wx.ply + 2 && (p.skill === 'rock' || p.skill === 'collapse')
      && p.squares.some(i => state.board[i] && state.board[i]!.color !== state.turn && state.board[i]!.type !== 'k'));
    return { ply, upcoming, small: runHint(ply, small), hint: runHint(ply, WEIRD_ANALYSIS_LIMITS.hint) };
  });
  let bar = null, sample = null;
  if (point) {
    const state = at(point.ply);
    assert.equal(digest(weirdPublicSnapshot(state)), point.hash);
    bar = compact(analyseWeird(state, { mode: 'public', ...WEIRD_ANALYSIS_LIMITS.public }));
    assert(bar.nodes <= WEIRD_ANALYSIS_LIMITS.public.maxNodes && Number.isFinite(bar.score));
    if (!attempts.some(a => a.ply === point.ply)) sample = runHint(point.ply, small);
  }
  console.log(JSON.stringify({ id: game.id, attempts, bar, sample }));
}
