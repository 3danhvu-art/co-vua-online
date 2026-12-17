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
const focus = new Set([12263,12399,12898,12977,13223,13431,13828]);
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
    if (pair.id === 12781) {
      assert.equal(after.playedActionLine?.[1] && 'card' in after.playedActionLine[1] && after.playedActionLine[1].card,'cleanse');
      assert.deepEqual(weirdStatus(replay(state,after.playedActionLine!)),
        {over:true,winner:state.turn === 'w' ? 'b' : 'w',reason:'checkmate'});
    }
    if (pair.id === 12953) assert.equal(after.score,99997);
    // Compare only at matched depth. A larger search allowance is
    // diagnostic only, and never changes the fixed-budget result.
    let reference = before;
    if (before.depth < after.depth)
      reference = baseline(state,{...opts,maxDepth:after.depth,maxNodes:32768});
    if (before.depth > after.depth)
      reference = baseline(state,{...opts,maxDepth:after.depth});
    const scores = (r:WeirdAnalysis) => [r.depth,r.score,r.playedScore,r.keepCard?.score];
    if (focus.has(pair.id)) {
      assert.equal(after.depth,3,String(pair.id));
      assert.deepEqual(scores(after),scores(reference),String(pair.id));
    }
    if (isCardAction(action) && after.keepCard && focus.has(pair.id)) {
      const hold = baseline(state,{...opts,played:undefined,maxDepth:after.depth,maxNodes:32768});
      assert.equal(hold.score,after.keepCard.score);
      assert.equal(hold.depth,after.depth);
    }
    // Extend every reported card counter-line and the lost-depth cases.
    // Keep these diagnostics separate from the 4096-node comparison.
    if (focus.has(pair.id) || after.playedActionLine) {
      const deep = {...opts, maxDepth:4, maxNodes:120000};
      const old = baseline(state,deep);
      const current = analyseWeird(state,deep);
      for (const line of [current.actionLine ?? current.line, current.playedActionLine, current.review?.line])
        if (line) replay(state,line);
      if (current.depth === old.depth) assert.deepEqual(scores(current),scores(old),String(pair.id));
      if ([12781,12977,13457].includes(pair.id)) {
        const played = current.playedActionLine ?? current.actionLine;
        assert(played);
        assert.deepEqual(played[0],action);
        assert.equal(current.playedScore,-99996);
        assert.deepEqual(weirdStatus(replay(state,played)),
          {over:true,winner:state.turn === 'w' ? 'b' : 'w',reason:'checkmate'});
      }
      row.deeper = {before:brief(old),after:brief(current),line:current.actionLine ?? current.line,
        playedLine:current.playedActionLine};
    }
    row.review = {hash:digest(state),action,before:brief(before),after:brief(after),
      matched:scores(after).every((n,i)=>n===scores(reference)[i]),
      reference:before!==reference ? brief(reference) : undefined,
      line:after.actionLine ?? after.line,playedLine:after.playedActionLine};
  }
  appendFileSync(file, JSON.stringify(row)+'\n');
}
