import {describe,it,expect} from 'vitest';
import {setup,withWeather,at} from '../test-utils';
import {withHand} from '../cards/test-utils';
import {playAction,legalMoves,type Played,type WeirdAction} from '../game';
import {parseSquare,type Piece,type WeirdState} from '../board';
import type {SkillCode} from './types';

const sq=(s:string)=>parseSquare(s)!;
const raw=(s:WeirdState,a:WeirdAction):Played=>{const v=playAction(s,a);if(!v||v==='forbidden')throw Error('rejected '+JSON.stringify(a));return v;};
for (const flip of [false,true]) describe('External cold and freeze: '+(flip?'black':'white'),()=>{
 const m=(s:string)=>flip?s[0]+(9-Number(s[1])):s, side=flip?'b':'w',opp=flip?'w':'b';
 const FEN=flip?'k7/p7/8/3r4/8/8/P7/7K':'7k/p7/8/8/3R4/8/P7/K7';
 const tile=(skill:SkillCode,t:string)=>({skill,squares:[sq(m(t))],left:7});
 const make=(p:Partial<Piece>, wave:SkillCode|null, old: ReturnType<typeof tile>[]=[],whose:'b'|'w'=side)=>{
    const s=setup(FEN+' '+whose+' - - 12 4',{}, {[m('d4')]:p});
    return withHand(withWeather(s,{kind:'ice',ply:10,next:99,rng:7,tiles:old,
      pending:wave?{at:11,skill:wave,squares:[sq(m('d4'))]}:null}),whose,['cool','shiftTile']);
 };
 const move=(s:WeirdState, from='a2',to='a3')=>raw(s,{from:m(from),to:m(to)});
 const shift=(s:WeirdState)=>raw(s,{card:'shiftTile',hand:1,targets:[m('f4'),m('d4')]});
 const stages=(r:Played)=>r.events.filter(e=>e.type==='snowCold');
 const deaths=(r:Played)=>r.events.filter(e=>e.type==='coldDeath');
 const what=(r:Played)=>{const p=at(r.state,m('d4'));return p?[p.snowDeficit||0,p.snowRapid||0,!!p.snowFrozen]:'dead';};
 for(const source of ['wall','chill'] as const) for(const mode of ['wave','shift'] as const){
   const next=(props:Partial<Piece>)=>mode==='wave'?move(make(props,source)):shift(make(props,null,[tile(source,'f4')]));
   it(source+' '+mode+' adds once to established tracks, never opens deficit or credits its own threshold freeze',()=>{
     for(const [start,out] of [
       [{},[0,0,false]],[{snowDeficit:1},[2,0,false]],[{snowDeficit:3},[4,0,false]],
       [{snowDeficit:4},[0,1,true]],[{snowRapid:1},[0,2,false]],[{snowRapid:2},'dead']
     ] as const){const z=next(start);expect(what(z)).toEqual(out);expect(stages(z)).toHaveLength(Object.keys(start).length?1:0);expect(deaths(z)).toHaveLength(out==='dead'?1:0);expect(z.state.weather?.ply).toBe(11);}
   });
   it(source+' '+mode+' underlying legacy terrain still applies independently',()=>{
      const p=next({});const after=move(p.state,'a7','a6').state;
      const dests=legalMoves(after).filter(x=>x.from===sq(m('d4'))).map(x=>x.to);
      expect(dests.includes(sq(m('d6')))).toBe(source==='chill');expect(dests.includes(sq(m('d7')))).toBe(false);
   });
 }
 it('no wave, wall remains without crediting the same piece each tick',()=>{
   const z=move(make({snowDeficit:2},null,[tile('wall','d4')]));expect(what(z)).toEqual([2,0,false]);expect(stages(z)).toHaveLength(0);
 });
 it('a new wall over existing wall or chill over existing wall cannot apply to an immune occupant',()=>{
   for(const w of ['wall','chill'] as const){const z=move(make({snowRapid:2},w,[tile('wall','d4')]));expect(what(z)).toEqual([0,2,false]);expect(stages(z)).toHaveLength(0);expect(deaths(z)).toHaveLength(0);}
 });
 it('snow owner threshold self freeze never emits wall credit, even alongside a fresh external wall',()=>{
   const before=make({snowDeficit:4},'wall',[tile('snow','d4')],opp);
   const r=move(before,'a7','a6');expect(what(r)).toEqual([0,1,true]);expect(stages(r)).toHaveLength(1);expect(stages(r)[0]).toMatchObject({source:'wall'});
   const s=move(make({snowDeficit:4},null,[tile('snow','d4')],opp),'a7','a6');expect(what(s)).toEqual([0,1,true]);expect(stages(s)).toHaveLength(1);expect(stages(s)[0]).toMatchObject({source:'snow'});
 });
 it('free Hạ Nhiệt then movement into external Băng Lạnh is one rapid increment in the common turn',()=>{
   let s=make({snowRapid:1},null,[tile('chill','e4')]);
   s=raw(s,{card:'cool',hand:0,targets:[m('d4')]}).state;
   const z=move(s,'d4','e4');expect(at(z.state,m('e4'))?.snowRapid).toBe(2);expect(stages(z)).toHaveLength(0);expect(deaths(z)).toHaveLength(0);
 });
 it('wall landing is not an ordinary legal move and a warning does not affect the board before it fires',()=>{
   const s=make({snowDeficit:3},null,[tile('wall','e4')]);expect(legalMoves(s).some(a=>a.from===sq(m('d4'))&&a.to===sq(m('e4')))).toBe(false);
   const timed={...s,weather:{...s.weather!,pending:{skill:'wall' as const,at:12,squares:[sq(m('d4'))]}}};
   const z=move(timed);expect(stages(z)).toHaveLength(0);expect(what(z)).toEqual([3,0,false]);
 });
});
