import {describe,it,expect} from 'vitest';
import {parseSquare,type Piece,type WeirdState} from '../board';
import {setup,withWeather,at} from '../test-utils';
import {withHand} from '../cards/test-utils';
import {playAction,type WeirdAction} from '../game';
import {playWeatherTrial,type ThirdPlan} from './thirdTrial';
const sq=(n:string)=>parseSquare(n)!;
const lane=(axis:'rank'|'file',index:number)=>({axis,index});
const f=(black:boolean,kind:'lava'|'disaster',patch:Partial<Piece>={})=>{
  const pos=black?'7k/p7/8/3r4/8/8/P7/K7':'7k/p7/8/8/3R4/8/P7/K7',spot=black?'d5':'d4';
  return {s:withWeather(setup(pos+' '+(black?'w':'b')+' - - 15 7',{}, {[spot]:patch}),{kind,ply:12,next:999,rng:17}),
    spot,mv:black?{from:'a2',to:'a3'}:{from:'a7',to:'a6'}};
};
const pillar=(spot:string):ThirdPlan=>({kind:'pillar',squares:[spot,'c4','e4','f4'].map(sq)});
const act=(s:WeirdState,m:WeirdAction,p?:ThirdPlan)=>{const r=playWeatherTrial(s,m,p);if(!r.ok)throw Error(r.reason);return r.played;};
describe('Pilot scheduled at an actual shared ply; automatic weather pool unchanged',()=>{
  for(const black of [false,true]) {
    it('floor -> 4; no tile, retain cadence and replay via public action '+black,()=>{
      const {s,spot,mv}=f(black,'lava');const p=pillar(spot),a=act(s,mv,p),b=act(s,mv,p);
      expect(a).toEqual(b);expect(at(a.state,spot)).toMatchObject({burn:4,labPillarAge:1});
      expect(a.events.filter(e=>e.type==='labThirdCast')).toHaveLength(1);
      expect(a.state.weather).toMatchObject({tiles:[],ply:13,next:999,burned:0});
      expect(s.weather!.ply).toBe(12);expect(at(s,spot)?.burn).toBe(0);
    });
    it('owner 10 preserves residual burn, 11 resumes normal decay through native moves '+black,()=>{
      const {s,spot,mv}=f(black,'lava');
      const p=pillar(spot);
      let a=act(s,mv,p).state;
      const home=black?'h8':'a1',away=black?'g8':'b1';
      const otherHome=black?'a1':'h8',otherAway=black?'b1':'g8';
      const seq=[4,4,3,3,3,2,2,2,1,1,0];
      for(let turn=1;turn<=11;turn++){
        expect(at(a,spot)).toMatchObject({burn:seq[turn-1]});
        expect(at(a,spot)?.labPillarAge).toBe(turn<10?turn:undefined);
        expect(a.weather!.ply).toBe(13+2*(turn-1));
        if(turn===11)break;
        const own=turn%2?{from:home,to:away}:{from:away,to:home};
        const foe=turn%2?{from:otherHome,to:otherAway}:{from:otherAway,to:otherHome};
        a=act(a,own).state;expect(at(a,spot)?.burn).toBe(seq[turn-1]); // not owner's next turn yet
        a=act(a,foe).state;
      }
      expect(a.weather?.burned).toBe(0);
      expect(a.board[sq(spot)]).not.toBeNull();
    });
    it('owner 10 keeps sum from active carpet, and normal decay starts once off it '+black,()=>{
      let {s,spot,mv}=f(black,'lava',{burn:2,labPillarAge:9});
      s=withWeather(s,{...s.weather!,tiles:[{skill:'carpet',squares:[sq(spot)],left:2}]});
      let a=act(s,mv).state;expect(at(a,spot)?.burn).toBe(3);expect(at(a,spot)?.labPillarAge).toBeUndefined();
      a=act(a,black?{from:'h8',to:'g8'}:{from:'a1',to:'b1'}).state;
      expect(a.weather?.tiles).toEqual([]);expect(at(a,spot)?.burn).toBe(3);
      a=act(a,black?{from:'a1',to:'b1'}:{from:'h8',to:'g8'}).state;
      expect(at(a,spot)?.burn).toBe(2);expect(a.weather?.burned).toBe(0);
    });
    it('old carpet +4 then +1 -> exactly one weather death '+black,()=>{
      let {s,spot,mv}=f(black,'lava');s=withWeather(s,{...s.weather!,tiles:[{skill:'carpet',squares:[sq(spot)],left:6}]});
      const r=act(s,mv,pillar(spot));
      expect(at(r.state,spot)).toBeNull();expect(r.state.weather?.burned).toBe(1);
      expect(r.state.weather?.tiles[0]).toMatchObject({left:5,squares:[sq(spot)]});
      expect(r.events.filter(e=>e.type==='burned')).toHaveLength(1);
    });
    it('single then crossed lanes: two ordered hits / only one death '+black,()=>{
      let {s,spot,mv}=f(black,'disaster');s=withWeather(s,{...s.weather!,fallen:1});
      const plan:ThirdPlan={kind:'slide',lanes:[lane('rank',black?4:3),lane('file',3)]};
      const r=act(s,mv,plan);expect(at(r.state,spot)).toBeNull();
      expect(r.state.weather).toMatchObject({thirdCrushed:1,fallen:1,ply:13});expect(r.state.halfmove).toBe(0);
      expect(r.events.flatMap(e=>e.type==='labSlideHit'?[[e.lane,e.effect,e.square]]:[])).toEqual([[0,'stun',spot],[1,'crush',spot]]);
      const single=act(s,mv,{kind:'slide',lanes:plan.lanes.slice(0,1)});expect(at(single.state,spot)?.stun).toBe(3);
    });
    it('king target rolls back accepted move and weather atomically '+black,()=>{
      for(const kind of ['lava','disaster'] as const){
        const {s,mv}=f(black,kind);
        const p:ThirdPlan=kind==='lava'?pillar('a1'):{kind:'slide',lanes:[lane('file',0)]};
        const r=playWeatherTrial(s,mv,p);expect(r.ok).toBe(false);
        if(!r.ok){expect(r.state).toBe(s);expect(r.reason).toMatch(/king/);}
      }
    });
  }
  for(const kind of ['lava','disaster'] as const)it(kind+' window removes castling rights for an actual corner rook victim only',()=>{
    const s=withWeather(setup('4k3/p7/8/8/8/8/P7/R3K2R b KQ - 0 1',{},{h1:kind==='lava'?{burn:1}:{stun:2}}),{kind,next:99});
    const plan:ThirdPlan=kind==='lava'?{kind:'pillar',squares:['h1','b4','b5','c3'].map(sq)}:{kind:'slide',lanes:[lane('file',7)]};
    const r=act(s,{from:'a7',to:'a6'},plan).state;expect(at(r,'h1')).toBeNull();expect(r.castling).toMatchObject({wk:false,wq:true});
  });
  for(const kind of ['lava','disaster'] as const)it(kind+' window erases en-passant after a double-step victim dies',()=>{
    const s=withWeather(setup('7k/8/8/8/3p4/8/4P3/K7 w - - 0 1',{},kind==='lava'?{e2:{burn:1}}:{}),{kind,next:99});
    const plan:ThirdPlan=kind==='lava'?{kind:'pillar',squares:['e4','b4','b5','c3'].map(sq)}:{kind:'slide',lanes:[lane('file',4),lane('rank',3)]};
    const r=act(s,{from:'e2',to:'e4'},plan).state;expect(at(r,'e4')).toBeNull();expect(r.ep).toBeNull();
    expect(playAction(r,{from:'d4',to:'e3'})).toBeNull();
  });
  it('cleanse priority on marked piece holds; actual cooling free action does not tick owner',()=>{
    const {s,spot,mv}=f(false,'lava');
    let a=act(s,mv,pillar(spot)).state;a=withHand(a,a.turn,['cleanse','cool']);
    const c=playWeatherTrial(a,{card:'cleanse',hand:0,targets:[spot]});
    expect(c).toMatchObject({ok:false,reason:'pillar:cleanse-priority'});if(!c.ok)expect(c.state).toBe(a);
    const cold=act(a,{card:'cool',hand:1,targets:[spot]});
    expect(at(cold.state,spot)).toMatchObject({burn:2,labPillarAge:1});expect(cold.state.turn).toBe(a.turn);
  });
  it('simultaneous scheduled wave and illegal action consume nothing',()=>{
    const {s,spot,mv}=f(false,'lava'),w=withWeather(s,{...s.weather!,next:13});
    const r=playWeatherTrial(w,mv,pillar(spot));expect(r).toMatchObject({ok:false,reason:'lab:simultaneous-scheduled-wave'});
    const z=playWeatherTrial(s,{from:'h1',to:'a4'},pillar(spot));expect(z).toMatchObject({ok:false,reason:'lab:illegal-action'});if(!z.ok)expect(z.state).toBe(s);
  });
  it('unmarked action wrapper is identical to the unwrapped engine',()=>{
    for(const kind of ['lava','disaster','ice'] as const){
      const {s,mv}=f(false,'lava'),w=withWeather(s,{...s.weather!,kind,next:13});
      expect(act(w,mv)).toEqual(playAction(w,mv));
    }
  });
});
