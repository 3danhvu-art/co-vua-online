import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyseWeird, type WeirdAnalysis } from '../../../src/weird/engine';
import { isMoveAction, playAction, type WeirdAction } from '../../../src/weird/game';
import { type WeirdState } from '../../../src/weird/board';
import { read, start } from '../phase51/games';
import { forcedSacrifice, reviewEstimate, reviewKind } from '../../../../web/src/weird/weirdJudging';

function apply(s: WeirdState, a: WeirdAction) {
  const next = playAction(s, a);
  assert(next && next !== 'forbidden');
  return next.state;
}

const [source, plan, first, stride] = process.argv.slice(2);
const games = read(source);
const probes: { id: number; i: number; kind: string }[] = JSON.parse(readFileSync(plan, 'utf8'));
for (const [j, row] of probes.entries()) {
  if (j % Number(stride) !== Number(first)) continue;
  const { id, i } = row;
  const { actions, climate } = games[id];
  const state = actions.slice(0, i).reduce(apply, start(id).state);
  const config = { mode: 'review', profile: 'browser', now: () => 0 } as const;
  function judge(played: WeirdAction, maxDepth: number, maxNodes: number) {
    const rounds: WeirdAnalysis[] = [];
    const r = analyseWeird(state, { ...config, played, maxDepth, maxNodes, onIteration: x => rounds.push(x) });
    assert.equal(rounds.length, r.depth);
    assert(r.nodes <= maxNodes);
    if (r.depth) assert.deepEqual({ ...rounds.at(-1), nodes: r.nodes }, r);
    for (const [n, x] of rounds.entries()) {
      assert.equal(x.depth, n + 1);
      assert(x.playedScore !== undefined && x.score !== null && x.playedScore <= x.score);
      (x.actionLine ?? x.line).reduce(apply, state);
      if (x.review) {
        assert(!x.specialActions && x.review.score === x.playedScore);
        x.review.line.reduce(apply, state);
      }
    }
    const proof = isMoveAction(played) && forcedSacrifice(state, played, false);
    if (r.review?.kind === 'brilliant') assert(proof);
    const label = isMoveAction(played) ? reviewKind(r, r.review?.kind === 'brilliant') ?? reviewEstimate(r, rounds.at(-2)) : undefined;
    if (label && r.playedScore === r.score) assert(label === 'best' || label === 'brilliant');
    if (label === 'brilliant') assert(proof);
    return { r, label, proof };
  }
  const { r, label, proof } = judge(actions[i], 3, 4096);
  const { depth, score, playedScore, review, keepCard, best, specialActions } = r;
  const result = { ...row, climate, side: state.turn, depth, score, playedScore, grade: review?.kind,
    motif: review?.motif, label, proof, specialActions, hold: keepCard?.score,
    escaped: review?.escapedFrom, weatherLoss: review?.weatherLoss, skipped: review?.skipped };
  if (review && row.kind === 'loss') assert(review.weatherLoss?.length);
  if (review && row.kind === 'skip') assert(review.skipped?.length);
  const same = { ...config, maxDepth: depth, maxNodes: 32768 };
  if (keepCard) {
    const held = analyseWeird(state, same);
    assert.equal(held.depth, depth);
    assert.equal(held.score, keepCard.score);
    assert.deepEqual(held.actionLine?.[0] ?? held.best, keepCard.move);
    assert.equal(score, Math.max(held.score!, playedScore!));
    assert(!label && !review);
  }
  if (review) {
    assert(best);
    const top = judge(best, depth, same.maxNodes);
    assert.equal(top.r.depth, depth);
    assert.equal(top.r.playedScore, score);
    assert.equal(top.r.score, score);
    assert(top.r.review?.kind === 'best' || top.r.review?.kind === 'brilliant' || top.r.specialActions);
    console.log(JSON.stringify({ ...result, top: top.r.review?.kind ?? 'special', topLabel: top.label, topProof: top.proof }));
  } else console.log(JSON.stringify(result));
}
