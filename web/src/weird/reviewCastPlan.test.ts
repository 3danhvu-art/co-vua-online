import { describe, expect, it } from 'vitest';
import type { CardCode } from 'shared';
import { reviewCastPlacement } from './reviewCastPlan';
const p=(...shots:[string,...string[]][])=>({fogCast:false,shots:shots.map(([name,...squares])=>({name,squares}))});
describe('confirmed launch uses projected outcomes',()=>{
  for(const card of ['stun','cool','revive','cleanse','shiftTile','breakTile','shorten','expose','weaken','fog','reinforce'] as CardCode[]){
    it(card+' retires quietly on an accepted no-op or decoy-only hit',()=>{
      expect(reviewCastPlacement(card,p(['card.ghostHit','f5']))).toEqual({targetSquares:null});
    });
  }
  it('keeps only the exposed locations in a mixed or two-unit outcome',()=>{
    expect(reviewCastPlacement('expose',p(['card.ghostHit','f5'],['card.expose','c5']))).toEqual({targetSquares:['c5']});
    expect(reviewCastPlacement('expose',p(['card.expose','c5'],['card.expose','f5']))).toEqual({targetSquares:['c5','f5']});
  });
  it('orders both shift locations and allows all affected public linked cells for shorten',()=>{
    expect(reviewCastPlacement('shiftTile',p(['card.shiftTile.target.wall','e5'],['card.shiftTile.source.wall','c5']))).toEqual({targetSquares:['c5','e5']});
    expect(reviewCastPlacement('shorten',p(['card.shorten.expire.wall','c5'],['card.shorten.expire.wall','d5'],['card.shorten.expire.wall','c5']))).toEqual({targetSquares:['c5','d5']});
  });
  it('uses a dedicated neutral region for legitimate area casts',()=>{
    expect(reviewCastPlacement('fog',{...p(),fogCast:true})).toEqual({targetSquares:[]});
    expect(reviewCastPlacement('weaken',p(['card.weaken','d4'],['card.weaken.pin','c5']))).toEqual({targetSquares:[]});
  });
  it('uses separate revealed quench and frost branches; never treats hidden both ways',()=>{
    expect(reviewCastPlacement('cool',p(['card.cool.quench','e7']))).toEqual({targetSquares:['e7'],cooling:'steam'});
    expect(reviewCastPlacement('cool',p(['card.cool.chill','e7']))).toEqual({targetSquares:['e7'],cooling:'frost'});
  });
  it('does not invent placement when the visible event has another meaning',()=>{
    expect(reviewCastPlacement('reinforce',p(['card.reinforceLost','e7']))).toEqual({targetSquares:null});
    expect(reviewCastPlacement('revive',p(['card.revived','e7']))).toEqual({targetSquares:null});
  });
});
