import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { digest, start } from '../phase51/games';
import { load, plan, replay, winningBoardReplies } from '../phase56/common';
import { planBotTurn } from '../../../src/weird/bot/levels';
import { analyseWeird } from '../../../src/weird/engine';
import { weirdStatus, type WeirdAction } from '../../../src/weird/game';
import { checkTurnLoss } from '../../../src/weird/turnTactics';

type Record56 = {id:number; regular:WeirdAction[]; screen:WeirdAction[]; proof:{kind:string}};
const base = resolve(process.argv[2] ?? 'shared/training/selfplay/phase56');
const pressure: Record56[] = readFileSync(resolve(base,'pressure.jsonl'),'utf8').trim().split('\n').map(line => JSON.parse(line));
const pairs = load(resolve(base,'games.jsonl.gz')).filter(p => !['opening','fog','reinforce'].includes(p.group));
assert.equal(pairs.length,304);
assert.equal(pressure.length,42);
const missed: number[] = [], forced: number[] = [], escapes: number[] = [];
const newThreats: number[] = [], avoided: number[] = [];
const missedDraw: number[] = [];
const visits: Record<number,number> = {};
let changed = 0, before = 0, after = 0;
for (const pair of pairs) {
  const root = replay(start(pair.id,3).state,pair.prefix);
  assert.equal(digest(root),pair.rootHash);
  const game = pair.games.find(g => g.current === root.turn)!;
  const old = game.actions.slice(0,game.lengths[0]);
  const previous = replay(root,old);
  const decision = plan(root,planBotTurn,pair.seed,0,pair.nodes);
  assert.equal(digest(replay(root,decision.actions)),digest(decision.state));
  assert(weirdStatus(decision.state).over || decision.state.weather!.ply > root.weather!.ply);
  if (JSON.stringify(old) !== JSON.stringify(decision.actions)) changed++;
  const exposed = (s: typeof root) => {
    const status = weirdStatus(s);
    return status.over ? !!status.winner && status.winner !== root.turn : winningBoardReplies(root,s).length > 0;
  };
  const was = exposed(previous), now = exposed(decision.state);
  if (was) before++;
  if (now) after++;
  if (was && !now) avoided.push(pair.id);
  if (!was && now) newThreats.push(pair.id);

  const reference = pressure.find(r => r.id === pair.id);
  if (!reference) continue;
  assert.deepEqual(reference.regular,old);
  let count = 0;
  let proofRoot = root;
  let proof = checkTurnLoss(root,old[0],() => ++count <= 4096);
  if ([12709,12730,13872].includes(pair.id)) visits[pair.id] = count;
  if (pair.id === 13872) {
    const safe = {from:'b1',to:'a1',via:'normal'} as const;
    assert.equal(proof?.kind,'continuation');
    assert.deepEqual(proof?.defense,[old[0],safe]);
    assert.equal(weirdStatus(replay(root,proof!.defense)).over,false);
    proofRoot = replay(root,old.slice(0,-1));
    count = 0;
    proof = checkTurnLoss(proofRoot,old.at(-1)!,() => ++count <= 4096);
    assert.equal(proof?.kind,'escape');
    assert.deepEqual(proof?.alternative,[safe]);
    assert.deepEqual(proof?.reply,reference.screen);
  }
  if (pair.id === 12709) {
    assert.equal(proof?.kind,'escape');
    assert.deepEqual(proof?.alternative,[{from:'g7',to:'g8',via:'normal'}]);
    assert.deepEqual(proof?.reply,reference.screen);
  }
  if (!proof) missed.push(pair.id);
  else {
    const loss = replay(proofRoot,[...proof.defense,...proof.reply]);
    const end = weirdStatus(loss);
    assert(end.over && end.winner && end.winner !== root.turn);
    assert.equal(proof.kind === 'forcedLoss', reference.proof.kind === 'forced', String(pair.id));
    if (proof.kind === 'forcedLoss') forced.push(pair.id);
    else if (proof.kind === 'missedDraw') missedDraw.push(pair.id);
    else {
      assert.equal(proof.kind, 'escape');
      const safe = replay(proofRoot,proof.alternative!);
      assert.equal(weirdStatus(safe).over,false);
      assert.deepEqual(winningBoardReplies(proofRoot,safe),[]);
      escapes.push(pair.id);
    }
  }
  if (pair.id === 12946 || pair.id === 13176) {
    const review = analyseWeird(root,{mode:'review',played:old[0],profile:'browser',now:() => 0});
    assert.deepEqual(review.turnProof,proof);
    assert(review.specialActions && !review.review);
    if (pair.id === 12946) {
      assert.deepEqual(decision.actions,[{swap:4}]);
      assert.deepEqual(weirdStatus(decision.state),{over:true,reason:'stalemate',winner:null});
      assert.equal(review.turnProof?.kind,'missedDraw');
      assert.equal(review.score,0);
      assert.deepEqual(review.actionLine,decision.actions);
    } else {
      const counter = plan(previous,planBotTurn,pair.seed,1,pair.nodes);
      assert.deepEqual(counter.actions,reference.screen);
      assert.deepEqual(review.turnProof?.reply,reference.screen);
      assert.deepEqual(weirdStatus(counter.state),{over:true,reason:'checkmate',winner:previous.turn});
    }
  }
}
assert.deepEqual(newThreats,[]);
assert.deepEqual(avoided,[12946]);
assert.equal(forced.length,38);
assert.deepEqual(escapes,[12709,12905,13872]);
assert.deepEqual(missedDraw,[12946]);
assert.deepEqual(missed,[]);
console.log(JSON.stringify({positions:pairs.length,changed,before,after,newThreats,avoided,forced,escapes,missedDraw,missed,visits},null,2));
