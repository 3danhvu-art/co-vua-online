import {describe,it,expect} from 'vitest';
import {parseSquare, type Piece} from '../board';
import {withHand} from '../cards/test-utils';
import {playAction} from '../game';
import {setup,withWeather} from '../test-utils';
import type {Tick} from './skills';
import {applyFirePillar,getPillar,pillarBurnStep,planFirePillar} from './labFirePillar';

const sq=(s:string)=>parseSquare(s)!;
const targets=['d4','c4','e4','f4'].map(sq);
function fixture(color:string,patch:Partial<Piece>={},carpet=false) {
  const base=setup((color==='w'?'7k/p7/8/8/3R4/8/P7/K7':'7k/p7/8/8/3r4/8/P7/K7')+' '+color+' - - 12 4',{}, {d4:patch});
  const s=withWeather(base,{kind:'lava',next:99,ply:10,rng:7,tiles:carpet?[{skill:'carpet',left:7,squares:[sq('d4')]}]:[]});
  const t:Tick={board:[...s.board],weather:s.weather!,died:false,events:[]};
  return {s,t};
}
const step=(p:Piece,carpet=false,fresh=false)=>{
  const r=pillarBurnStep(p,{carpet,fresh}); if(!r.ok) throw Error(r.reason); return r.piece;
};
describe('Cột Lửa — scoped pilot / no automatic weather schedule',()=>{
  it('draws four distinct on-board raw candidates per seed, reaches every square, replays exactly',()=>{
    const seen=new Set<number>();for(let seed=0;seed<1024;seed++){
      const one=planFirePillar(seed);expect(one).toEqual(planFirePillar(seed));expect(one[0]).toHaveLength(4);
      expect(new Set(one[0]).size).toBe(4);expect(one[0].every(s=>s>=0&&s<64)).toBe(true);one[0].forEach(x=>seen.add(x));
    }expect(seen.size).toBe(64);
  });
  for(const color of ['w','b']) {
    it(color+': +4 instant, no stun/weak/chill/artificial terrain, slow decay at owner 3/6/9',()=>{
      const {t}=fixture(color);const old=t.weather.tiles;
      expect(applyFirePillar(t,targets)).toEqual({ok:true}); let p=t.board[sq('d4')]!;
      expect([p.burn,p.stun,p.weak,p.chill,getPillar(p)]).toEqual([4,0,0,0,0]);
      expect(t.weather.tiles).toBe(old); expect(t.hit?.has(sq('d4'))).toBe(true);
      expect(t.events).toEqual([{type:'burn',piece:'d4',stacks:4}]);expect(t.died).toBe(false);
      const burns=[];for(let n=1;n<=9;n++){p=step(p,false,n===1);burns.push(p.burn);expect(getPillar(p)).toBe(n);}
      expect(burns).toEqual([4,4,3,3,3,2,2,2,1]);
      p=step(p);expect([p.burn,getPillar(p)]).toEqual([1,null]); // owner 10
      p=step(p);expect([p.burn,getPillar(p)]).toEqual([0,null]); // owner 11

    });
    it(color+': burn 1+4 kills once, no stun, no persistent tile',()=>{
      const {t}=fixture(color,{burn:1});expect(applyFirePillar(t,targets)).toEqual({ok:true});
      expect(t.board[sq('d4')]).toBeNull();expect(t.weather.burned).toBe(1);expect(t.died).toBe(true);
      expect(t.events.map(e=>e.type)).toEqual(['burn','burned']);expect(t.weather.tiles).toEqual([]);
    });
    it(color+': existing carpet not destroyed, fire 4 then entering owner pulse takes it to 5',()=>{
      const {t}=fixture(color,{},true);const old=t.weather.tiles;
      expect(applyFirePillar(t,targets)).toEqual({ok:true});const p=t.board[sq('d4')]!;
      expect(t.weather.tiles).toBe(old);expect(old[0].left).toBe(7);
      expect(step(p,true,true).burn).toBe(5);expect(step(p,false,true).burn).toBe(4);
    });
    it(color+': real free cool action reduces burn directly, does not advance pillar time',()=>{
      const {t,s}=fixture(color);expect(applyFirePillar(t,targets)).toEqual({ok:true});
      const out=playAction(withHand({...s,board:t.board,weather:t.weather},s.turn,['cool']),{card:'cool',hand:0,targets:['d4']});
      if(!out||out==='forbidden')throw Error('rejected cool');
      const p=out.state.board[sq('d4')]!;expect([p.burn,getPillar(p),p.chill]).toEqual([2,0,0]);
      expect(out.state.turn).toBe(s.turn);expect(out.state.weather!.ply).toBe(10);
    });
    it(color+': expiry with no residual cannot create burn or ghost timer',()=>{
      const {t}=fixture(color,{burn:0,labPillarAge:9});const p=step(t.board[sq('d4')]!);
      expect(p.burn).toBe(0);expect(getPillar(p)).toBeNull();
    });
  }
  it('legacy burn unaffected for non-marked pieces',()=>{
    const p=fixture('w',{burn:3}).t.board[sq('d4')]!;
    expect([step(p).burn,step(p,true).burn,step(p,false,true).burn]).toEqual([2,4,3]);
  });
  it.each([
    ['king-target',{},[...targets.slice(0,3),sq('h8')]],
    ['duration-refresh',{labPillarAge:0},targets],
    ['protection-priority',{abilities:['shield']},targets],
    ['protection-priority',{labWard:'shield'},targets],
    ['invalid-four-distinct-squares',{},[...targets.slice(0,3),targets[2]]]
  ] as const)('guards %s without changing any board, event, or counter',(why,p,x)=>{
    const {t}=fixture('w',p as Partial<Piece>);const original=JSON.stringify(t);
    expect(applyFirePillar(t,x)).toEqual({ok:false,reason:'pillar:'+why});
    expect(JSON.stringify(t)).toBe(original);
  });
});
