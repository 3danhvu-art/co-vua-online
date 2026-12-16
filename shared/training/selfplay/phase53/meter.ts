import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { type WeirdState } from '../../../src/weird/board';
import { analyseWeird, MATE, WEIRD_ANALYSIS_LIMITS, type WeirdAnalysis } from '../../../src/weird/engine';
import { playAction } from '../../../src/weird/game';
import { canShowWeirdPublicScore, weirdPublicSnapshot, stateFromHintSnapshot } from '../../../src/weird/view';
import { digest, read, start, type Game51 } from '../phase51/games';

// One public position per game. The selector cannot see the score or winner.
function sample(game: Game51) {
  let state = start(game.id).state;
  const candidates: { state: WeirdState; i: number }[] = [];
  for (const [i, action] of game.actions.entries()) {
    if (i && canShowWeirdPublicScore(state)) {
      candidates.push({ state, i });
    }
    const next = playAction(state, action);
    assert(next && next !== 'forbidden');
    state = next.state;
  }
  assert.equal(digest(state), game.hash);
  const hash = createHash('sha256').update('meter53/' + game.id).digest().readUInt32LE();
  return candidates[hash % candidates.length];
}

function measure(game: Game51) {
  const { id, climate, reason, winner } = game;
  const selected = sample(game);
  if (!selected) return { id, climate, reason, winner };
  const { state, i } = selected;
  const previews: WeirdAnalysis[] = [];
  const config = WEIRD_ANALYSIS_LIMITS.public;
  const view = stateFromHintSnapshot(weirdPublicSnapshot(state));
  const final = analyseWeird(view, { mode: 'public', explain: true, ...config,
    onPublicPreview: p => previews.push(p) });
  assert(previews.length <= 1 && final.nodes <= config.maxNodes && final.depth <= config.maxDepth);
  function white(r: WeirdAnalysis) {
    if (!r.depth || r.score === null) return null;
    const cp = state.turn === 'w' ? r.score : -r.score;
    assert(r.breakdown && r.depth <= final.depth);
    const { current, forecast } = r.breakdown;
    if (Math.abs(cp) >= MATE / 2) assert.equal(forecast, null);
    else assert(forecast !== null && current + forecast === cp);
    return cp;
  }
  return { id, climate, reason, winner, i, side: state.turn, ply: state.weather!.ply,
    current: final.breakdown?.current, score: white(final), nodes: final.nodes, depth: final.depth,
    preview: previews.length ? white(previews[0]) : undefined, previewDepth: previews[0]?.depth };
}

const [source, first, stride] = process.argv.slice(2);
for (const game of read(source)) {
  if (game.id % Number(stride) === Number(first)) console.log(JSON.stringify(measure(game)));
}
