import assert from 'node:assert/strict';
import { appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { start, digest } from '../phase51/games';
import { load, replay } from '../phase56/common';
import { analyseWeird, WEIRD_ANALYSIS_LIMITS, type WeirdAnalysis } from '../../../src/weird/engine';
import { canShowWeirdPublicScore } from '../../../src/weird/view';
import { isCardAction, isMoveAction, weirdStatus, type WeirdAction } from '../../../src/weird/game';
import type { WeirdState } from '../../../src/weird/board';

const { analyseWeird: baseline } = require('./baseline.cjs') as typeof import('../../../src/weird/engine');
const [source, folder, first, stride] = process.argv.slice(2);
const file = join(folder,first+'.jsonl');
writeFileSync(file,'');
const pairs = load(source);
assert.equal(pairs.length,400);

const brief = (r: WeirdAnalysis) => ({
  depth:r.depth, nodes:r.nodes, hits:r.reusedLeaves ?? 0, score:r.score, played:r.playedScore, hold:r.keepCard?.score,
  best:r.best, proof:r.turnProof?.kind, grade:r.review?.kind,
});
for (let i = Number(first); i < pairs.length; i += Number(stride)) {
  const pair = pairs[i];
  const root = replay(start(pair.id,3).state,pair.prefix);
  assert.equal(digest(root), pair.rootHash);
  let meter: WeirdState | undefined;
  let review: {state:WeirdState; action:WeirdAction} | undefined;
  const outcomes: string[] = [];
  for (const game of pair.games) {
    let s = root;
    for (const action of game.actions) {
      assert(!weirdStatus(s).over);
      if (!meter && canShowWeirdPublicScore(s) && !s.cards?.turnCard && s.extra === null) meter = s;
      if ((!review || !isCardAction(review.action)) && (isMoveAction(action) || isCardAction(action))
        && canShowWeirdPublicScore(s) && s.extra === null && !s.cards?.turnCard) {
        if (!review || isCardAction(action)) review = {state:s,action};
      }
      s = replay(s,[action]);
    }
    const end = weirdStatus(s);
    assert(end.over && end.reason === game.reason && digest(s) === game.hash);
    assert.equal(game.outcome, !end.winner ? 'draw' : end.winner === game.current ? 'win' : 'loss');
    outcomes.push(end.reason);
  }
  const row: Record<string,unknown> = {id:pair.id,group:pair.group,outcomes};
  if (meter) {
    const opts = {mode:'public', ...WEIRD_ANALYSIS_LIMITS.public} as const;
    const before = baseline(meter,opts), after = analyseWeird(meter,opts);
    assert(after.nodes <= opts.maxNodes);
    assert.deepEqual(before,after);
    row.meter = {hash:digest(meter),before:brief(before),after:brief(after)};
  }
  if (review) {
    const {state,action} = review;
    const opts = {mode:'review',profile:'browser',now:()=>0,maxNodes:4096,maxDepth:3,played:action} as const;
    const before = baseline(state,opts);
    const rounds: WeirdAnalysis[] = [];
    const after = analyseWeird(state,{...opts,onIteration:r=>rounds.push(r)});
    for (const r of rounds) {
      if (r.playedScore !== undefined) assert(r.playedScore <= r.score!);
      if (r.keepCard) assert.equal(r.score,Math.max(r.keepCard.score,r.playedScore!));
      if (r.playedActionLine) assert.deepEqual(r.playedActionLine[0],action);
    }
    assert(after.nodes <= opts.maxNodes);
    if (after.playedScore !== undefined) assert(after.playedScore <= after.score!);
    for (const line of [after.actionLine ?? after.line, after.playedActionLine, after.review?.line]) {
      if (line) replay(state,line);
    }
    assert((after.reusedLeaves ?? 0) <= 4096);
    const scores = (r: WeirdAnalysis) => [r.depth,r.score,r.playedScore,r.keepCard?.score];
    const short = before.depth < 3;
    const reason = !short ? undefined : before.turnProof?.kind === 'forcedLoss' ? 'loss'
      : before.score === 99999 ? 'win' : 'budget';
    if (reason === 'win' || reason === 'loss') {
      assert.deepEqual(scores(after),scores(before));
      assert.deepEqual(after.turnProof,before.turnProof);
    }
    const ref = after.depth === before.depth ? before :
      baseline(state,{...opts,maxDepth:after.depth,maxNodes:after.depth > before.depth ? 32768 : 4096});
    const matched = scores(ref).every((n,i)=>n===scores(after)[i]);
    const mate = [12781,12977,13457,13815].includes(pair.id);
    if (mate || !matched) {
      const line = after.playedActionLine ?? after.review?.line ?? after.actionLine ?? after.line;
      const result = weirdStatus(replay(state,line));
      const deeper = baseline(state,{...opts,maxDepth:4,maxNodes:120000});
      if (mate) {
        assert.deepEqual(line[0],action);
        assert.equal(after.playedScore,-99996);
        assert.deepEqual(result,{over:true,winner:state.turn === 'w' ? 'b' : 'w',reason:'checkmate'});
        assert.equal(deeper.playedScore,after.playedScore);
      }
      row.check = {result,deeper:brief(deeper),line};
    }
    if (reason === 'budget' && after.depth < 3) {
      const larger = analyseWeird(state,{...opts,maxNodes:32768});
      const old = baseline(state,{...opts,maxNodes:32768});
      assert.deepEqual(scores(larger),scores(old));
      assert.equal(larger.depth,3);
      row.diagnostic = {before:brief(old),after:brief(larger)};
    }
    row.review = {hash:digest(state),action,reason,before:brief(before),after:brief(after),matched,
      reference:ref!==before ? brief(ref) : undefined,
      line:after.actionLine ?? after.line,playedLine:after.playedActionLine};
  }
  appendFileSync(file, JSON.stringify(row)+'\n');
}
