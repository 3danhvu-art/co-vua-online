import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { type WeirdState } from '../../../src/weird/board';
import { analyseWeird, MATE, WEIRD_ANALYSIS_LIMITS, type WeirdAnalysis } from '../../../src/weird/engine';
import { playAction, type WeirdAction } from '../../../src/weird/game';
import { weirdPublicSnapshot, stateFromHintSnapshot } from '../../../src/weird/view';
import { read, start, type Game51 } from './games';

type Probe = { id: number; i: number; kind: string };
function apply(s: WeirdState, a: WeirdAction) {
  const next = playAction(s, a);
  assert(next && next !== 'forbidden', 'Illegal action ' + JSON.stringify(a));
  return next.state;
}

function bar(s: WeirdState) {
  const snapshot = weirdPublicSnapshot(s);
  // The worker receives neither the actual deck nor the order of the hands.
  const stripped = { ...s, seen: [], cards: s.cards && { ...s.cards, rng: 0,
    w: { ...s.cards.w, hand: [], queue: [], deck: [] }, b: { ...s.cards.b, hand: [], queue: [], deck: [] },
    lists: { w: [], b: [] } } };
  assert.deepEqual(snapshot, weirdPublicSnapshot(stripped));
  const config = { mode: 'public', explain: true, ...WEIRD_ANALYSIS_LIMITS.public } as const;
  const previews: WeirdAnalysis[] = [];
  const result = analyseWeird(stateFromHintSnapshot(snapshot), { ...config, onPublicPreview: r => previews.push(r) });
  assert(result.nodes <= config.maxNodes && previews.length <= 1);
  for (const r of [...previews, result]) {
    assert(r.depth <= result.depth && r.score !== null);
    if (r.breakdown && Math.abs(r.score) < MATE / 2) {
      assert(r.breakdown.forecast !== null);
      assert.equal(r.breakdown.current + r.breakdown.forecast, s.turn === 'w' ? r.score : -r.score);
    }
  }
  return { score: result.depth ? result.score : null, depth: result.depth, preview: previews.length };
}

function check(game: Game51, { i, kind }: Probe) {
  const state = game.actions.slice(0, i).reduce(apply, start(game.id).state);
  const played = game.actions[i];
  const data = { id: game.id, i, kind, climate: game.climate, side: state.turn };
  const config = { mode: 'review', profile: 'browser', now: () => 0,
    maxNodes: 4096, maxDepth: kind === 'horizon' ? 1 : kind === 'board' ? 3 : 2 } as const;
  const rounds: WeirdAnalysis[] = [];
  const result = analyseWeird(state, { ...config, played, onIteration: r => rounds.push(r) });
  const { depth, nodes, score, playedScore, review, keepCard } = result;
  const live = ['board', 'recapture', 'skip', 'castle'].includes(kind) ? bar(state) : undefined;
  const basic = { ...data, depth, nodes, score, playedScore, live };
  assert(nodes <= config.maxNodes);
  assert.equal(rounds.length, depth);
  if (!depth) {
    assert(!review && !keepCard && playedScore === undefined);
    return basic;
  }
  assert.deepEqual(result, { ...rounds.at(-1), nodes });
  for (const round of rounds) {
    const end = (round.actionLine ?? round.line).reduce(apply, state);
    assert(!end.cards?.pendingRevive && end.extra === null, 'unfinished turn');
    if (round.review) {
      assert(!round.specialActions);
      round.review.line.reduce(apply, state);
      assert.equal(round.playedScore, round.review.score);
    }
    assert(round.score !== null && round.playedScore !== undefined && round.playedScore <= round.score);
  }
  if (kind === 'horizon') return basic;
  const sameDepth = { ...config, maxDepth: depth, maxNodes: 32768 };
  if ('card' in played) {
    assert(keepCard && result.specialActions && !review && playedScore !== undefined);
    const hold = analyseWeird(state, sameDepth);
    assert.equal(hold.depth, depth);
    assert.equal(keepCard.score, hold.score);
    assert.deepEqual(keepCard.move, hold.actionLine?.[0] ?? hold.best);
    assert.equal(score, Math.max(playedScore, keepCard.score));
    return { ...basic, hold: keepCard.score };
  }
  if (review) {
    assert(result.best);
    const top = analyseWeird(state, { ...sameDepth, played: result.best });
    assert.equal(top.depth, depth);
    assert.equal(top.score, score);
    assert.equal(top.playedScore, score);
    if (top.review) assert(['best', 'brilliant'].includes(top.review.kind));
    return { ...basic, grade: review.kind, top: top.review?.kind ?? 'special' };
  }
  assert(result.specialActions);
  return basic;
}

const [file, plan, first, stride] = process.argv.slice(2);
const games = read(file);
const probes: Probe[] = JSON.parse(readFileSync(plan, 'utf8'));
for (let j = Number(first); j < probes.length; j += Number(stride)) {
  const probe = probes[j];
  try {
    console.log(JSON.stringify(check(games[probe.id], probe)));
  } catch (error) {
    console.error(probe, error);
    process.exitCode = 1;
  }
}
