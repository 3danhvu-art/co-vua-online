import assert from 'node:assert/strict';
import {setup,withWeather} from '../../weirdchess-minimalist/shared/src/weird/test-utils';
import {playAction} from '../../weirdchess-minimalist/shared/src/weird/game';
import {nameOf} from '../../weirdchess-minimalist/shared/src/weird/board';
import {planSkill} from '../../weirdchess-minimalist/shared/src/weird/weather/skills';
import {warningsOf} from '../../weirdchess-minimalist/web/src/weird/vfxPlan';
import type {SkillCode,WeatherKind} from '../../weirdchess-minimalist/shared/src/weird/weather/types';
const fen='6k1/7p/8/3n4/2B5/8/P7/1K6 b - - 0 4';
const moves=['g8h8','b1a1','h7h6','a2a3','h6h5','a3a4','h5h4','a4a5','h4h3'];
const kindOf:Record<string,WeatherKind>={wall:'ice',chill:'ice',carpet:'lava',rock:'lava',quake:'disaster',collapse:'disaster'};
const names=(p:number[])=>p.map(nameOf);
function snap(s:ReturnType<typeof setup>){
 return {ply:s.weather!.ply,warnings:warningsOf(s),
   board:Object.fromEntries(s.board.flatMap((p,i)=>p?[[nameOf(i),p.color+p.type]]:[])),
   status:Object.fromEntries(s.board.flatMap((p,i)=>p&&(p.stun||p.burn||p.weak)?[[nameOf(i),{stun:p.stun,burn:p.burn,weak:p.weak}]]:[])),
   tiles:s.weather!.tiles.map(t=>({...t,squares:names(t.squares)}))};
}
let late:any=null;
function run(skill:SkillCode,kind:WeatherKind,seed:number,desired?:string){
 let s=withWeather(setup(fen),{kind,rng:seed,ply:7,next:16,warn:8});
 let phase=[];
 for(const m of moves){
  const r=playAction(s,{from:m.slice(0,2),to:m.slice(2,4)});
  assert(r&&r!=='forbidden');
  s=r.state;
  if(s.weather!.ply===8&&skill!=='wall'){
   // Preview-specific, explicit choice of first skill; coordinates chosen by the stock seeded planner.
   const w={board:[...s.board],weather:{...s.weather!,rng:seed},events:[],died:false};
   const plan=planSkill(w,16,skill);
   s=withWeather(s,{...w.weather,kind,plan});
  }
  if([8,12,15,16].includes(s.weather!.ply))phase.push(snap(s));
  if(s.weather!.ply===16){
   const e=r.events.find(x=>x.type==='skill');
   assert(e&&e.type==='skill');
   assert.equal(e.skill,skill);
   if(JSON.stringify(e.squares)!==JSON.stringify(phase[0].warnings[0].squares))return null;
   assert.deepEqual(phase.slice(0,3).map(x=>x.warnings[0].movesLeft),[8,4,1]);
   const scheduled=phase[0].warnings[0].squares;
   if(desired&&!scheduled.includes(desired))return null;
   if(skill==='rock'){
    const w=warningsOf(s)[0];
    assert.equal(w.movesLeft,1);
    const nxt=playAction(s,{from:'a5',to:'a6'});
    assert(nxt&&nxt!=='forbidden');
    const ev=nxt.events.find(x=>x.type==='skill');
    assert(ev&&ev.type==='skill');
    assert.equal(ev.skill,w.skill);assert.deepEqual(ev.squares,w.squares);
    late={skill:w.skill,kind,seed,fen,moves:[...moves,'a5a6'],targets:w.squares,phase:[snap(s),snap(s),snap(s),snap(nxt.state)],events:nxt.events,
      late:true,lastMove:['a5','a6'],firstSkillForcedForArtFixture:false};
   }
   return {skill,kind,seed,fen,moves,targets:scheduled,phase,events:r.events,firstSkillForcedForArtFixture:skill!=='wall'};
  }
 }
 throw Error(skill);
}
const out=[];
for(const skill of Object.keys(kindOf) as SkillCode[]){
 const at=skill==='rock'||skill==='collapse'?'d5':skill==='carpet'?'c4':skill==='chill'?'d5':skill==='quake'?'c4':undefined;
 if(skill==='wall'){out.push(run(skill,kindOf[skill],16129));continue}
 for(let x=8;x<200;x++){
  const f=run(skill,kindOf[skill],x*211,at);if(f){out.push(f);break}
 }
}
assert.equal(out.length,6);
assert(late);console.log(JSON.stringify([...out,late],null,2));
