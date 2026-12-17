// Independent seeded positions, not additional complete self-play games.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { start, digest } from '../phase51/games.ts';
import { analyseWeird } from '../../../src/weird/engine.ts';
import { cardTargets } from '../../../src/weird/cards/play.ts';
import { legalMoves, playAction, weirdStatus, toMoveInput } from '../../../src/weird/game.ts';
import { replay } from '../phase56/common.ts';

const baseline = createRequire(import.meta.url)(resolve(process.argv[2],'baseline.cjs')).analyseWeird;
const results=[];
let seed=5912026;
const pick = a => a[(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%a.length];
const scores = r => [r.score,r.playedScore,r.keepCard?.score];
for(let id=50000;id<50100 && results.length<16;id++) {
  let {state,info}=start(id,3);
  for(let ply=0;ply<18 && !weirdStatus(state).over;ply++){
    const moves=legalMoves(state);
    if (!moves.length) break;
    if (moves.length>=24 && ply>=4 && state.extra===null) {
      const hand=state.cards[state.turn].hand;
      const card=pick(hand.filter(c=>['cleanse','cool','revive','reinforce'].includes(c)));
      const targets=card && pick(cardTargets(state,card));
      if(targets) {
        const played={card,targets,hand:hand.indexOf(card),...(card==='reinforce' && {piece:pick(['n','q','r'])})};
        const cast=playAction(state,played);
        if(cast && cast!=='forbidden'){
          const opts={mode:'review',profile:'browser',played,maxDepth:3,maxNodes:4096,now:()=>0};
          const before=baseline(state,opts),after=analyseWeird(state,opts);
          const d=Math.min(before.depth,after.depth);
          const control={...opts,maxDepth:d};
          assert(d>0);
          assert.deepEqual(scores(baseline(state,control)),scores(analyseWeird(state,control)));
          replay(state,after.actionLine??after.line);
          if(after.playedActionLine)replay(state,after.playedActionLine);
          results.push({id,seed:info.seed,hash:digest(state),ply,played,before:before.depth,after:after.depth,matchedDepth:d});
          break;
        }
      }
    }
    state=replay(state,[toMoveInput(pick(moves))]);
  }
}
assert.equal(results.length,16);
console.log(JSON.stringify(results,null,2));
