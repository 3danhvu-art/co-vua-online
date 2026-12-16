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
  depth:r.depth, nodes:r.nodes, score:r.score, played:r.playedScore,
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
    row.meter = {hash:digest(meter),before:brief(before),after:brief(after)};
  }
  if (review) {
    const {state,action} = review;
    const opts = {mode:'review',profile:'browser',now:()=>0,maxNodes:4096,maxDepth:3,played:action} as const;
    const before = baseline(state,opts), after = analyseWeird(state,opts);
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
    const deeper = after.depth < before.depth
      ? analyseWeird(state,{...opts,maxNodes:32768}) : undefined;
    if (deeper) assert.equal(deeper.depth,3);
    row.review = {hash:digest(state),action,before:brief(before),after:brief(after),deeper:deeper && brief(deeper),
      line:after.actionLine,playedLine:after.playedActionLine};
  }
  appendFileSync(file, JSON.stringify(row)+'\n');
}
