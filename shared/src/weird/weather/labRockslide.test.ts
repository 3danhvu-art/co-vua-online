import { describe, it, expect } from 'vitest';
import { nameOf, parseSquare, type Piece, type WeirdState } from '../board';
import { playAction } from '../game';
import { at, setup, withWeather } from '../test-utils';
import { applyRockslide, planRockslide, rockGrowth, rockLaneSquares, type RockLane } from './labRockslide';
const rank=(index:number):RockLane=>({axis:'rank',index}), file=(index:number):RockLane=>({axis:'file',index});
const setupR=(black=false,patch:Record<string,Partial<Piece>>={})=>withWeather(setup(
  black?'k7/1p6/8/3r4/8/8/P7/7K b - - 18 15':'7k/p7/8/8/3R4/8/1P6/K7 w - - 18 15',{},patch),
  {kind:'disaster',rng:7,ply:28,next:99,fallen:0});
function accepted(s:WeirdState,from:string,to:string){
  const r=playAction(s,{from,to}); if(!r||r==='forbidden')throw Error('native action rejected '+from+to);
  return r.state;
}
describe('Đá Lở approved core — warning fixtures only; no invented procedural cap',()=>{
  for(const black of [false,true]){
    const sq=black?'d5':'d4', lane=rank(black?4:3), pass=black?['b7','b6']:['b2','b3'];
    it('initial hit locks real native moves for 3 owner turns '+sq,()=>{
      const s=setupR(black);
      const r=applyRockslide(s,[lane]);if(!r.ok)throw Error(r.reason);
      expect(at(r.state,sq)?.stun).toBe(3); expect(r.events.map(e=>e.type)).toEqual(['stun']);
      expect(r.state.turn).toBe(s.turn);expect(r.state.halfmove).toBe(18);
      expect(r.state.weather?.ply).toBe(28);expect(r.state.seen.length).toBe(s.seen.length);
      expect(playAction(r.state,{from:sq,to:black?'d6':'d3'})).toBeNull();
      let state=r.state;
      for(const [index,[ours,theirs]] of (black?[
        [['b7','b6'],['a2','a3']], [['b6','b5'],['a3','a4']], [['b5','b4'],['h1','h2']],
      ]:[
        [['b2','b3'],['a7','a6']], [['b3','b4'],['a6','a5']], [['b4','b5'],['h8','h7']],
      ]).entries()){
        state=accepted(state,ours[0],ours[1]);expect(at(state,sq)?.stun).toBe(2-index);
        const next=accepted(state,theirs[0],theirs[1]);expect(at(next,sq)?.stun).toBe(2-index);state=next;
      }
      expect(accepted(state,sq,black?'d6':'d3').turn).not.toBe(s.turn);
    });
    it('crossing: separate hits, one death '+sq,()=>{
      const s=setupR(black);const r=applyRockslide(s,[lane,file(3)]);
      if(!r.ok)throw Error(r.reason);
      expect(r.events).toEqual([{type:'stun',lane:0,square:sq,id:sq},{type:'crush',lane:1,square:sq,id:sq}]);
      expect(at(r.state,sq)).toBeNull();expect(r.crushed).toBe(1);expect(r.state.halfmove).toBe(0);
      expect(r.state.weather?.fallen).toBe(0);expect(r.state.weather?.ply).toBe(s.weather?.ply);
      expect(at(s,sq)?.stun).toBe(0);expect(at(accepted(r.state,pass[0],pass[1]),sq)).toBeNull();
    });
    it('already stunned + crossed → no duplicate death or later ghost events '+sq,()=>{
      const s=setupR(black,{[sq]:{stun:1}});const r=applyRockslide(s,[lane,file(3)],1);
      if(!r.ok)throw Error(r.reason);
      expect(r.events.map(e=>e.type)).toEqual(['crush']);expect(r.crushed).toBe(2);
      expect(r.qualifyingDeaths).toBe(2);expect(rockGrowth(r.qualifyingDeaths)).toBe(1);
      expect(r.state.weather?.fallen).toBe(0);
    });
    it('unresolved king is never killed; rejection across all lanes atomic '+sq,()=>{
      const s=setupR(black);const r=applyRockslide(s,[lane,file(0)]);
      if(r.ok)throw Error('unexpected success');expect(r.reason).toBe('king-stun-unset');
      expect(r.state).toBe(s);expect(at(s,sq)?.stun).toBe(0);expect(s.halfmove).toBe(18);
    });
    it('unresolved protection is not treated as an actual death '+sq,()=>{
      for(const patch of [{abilities:['shield']},{labWard:'shield'},{labWard:'rebound'},{revive:1}] as Partial<Piece>[]){
        const s=setupR(black,{[sq]:{stun:1,...patch}});const r=applyRockslide(s,[lane]);
        if(r.ok)throw Error('unexpected success');expect(r.reason).toBe('protection-order-unset');expect(r.state).toBe(s);
      }
      const s=setupR(black);const r=applyRockslide(s,[lane],0,true,new Set([parseSquare(sq)!]));
      expect(r.ok).toBe(false);expect(r.state).toBe(s);
    });
  }
  it('16 oriented lanes; replay stable with axis/carriage independent of piece color',()=>{
    const ids=new Set<string>();
    for(let seed=0;seed<512;seed++){
      const s=withWeather(setupR(),{kind:'disaster',rng:seed,next:99});
      const a=planRockslide(s), b=planRockslide(s);expect(a).toEqual(b);if(!a.ok)throw Error(a.reason);
      const [l]=a.lanes;ids.add(l.axis+l.index);
      const squares=rockLaneSquares(l);expect(new Set(squares).size).toBe(8);
      expect(squares.every(n=>n>=0&&n<64)).toBe(true);expect(s.weather?.rng).toBe(seed);
    }
    expect(ids.size).toBe(16);
    expect(rockLaneSquares(file(3)).map(nameOf)).toEqual('d1 d2 d3 d4 d5 d6 d7 d8'.split(' '));
  });
  it('actual hole deaths plus slide deaths only; no lane cap or snapshot preset',()=>{
    const s=withWeather(setupR(),{kind:'disaster',rng:7,fallen:1,next:99});
    expect(planRockslide(s,0).ok).toBe(true);expect(planRockslide(s,1)).toEqual({ok:false,reason:'growth-snapshot/cap-unset'});
    const z=applyRockslide(s,[rank(3),file(3)]);if(!z.ok)throw Error(z.reason);
    expect(z.qualifyingDeaths).toBe(2);expect(z.state.weather?.fallen).toBe(1);
    expect([0,1,2,3,4,7,8].map(rockGrowth)).toEqual([0,0,1,1,2,3,4]);
  });
});
