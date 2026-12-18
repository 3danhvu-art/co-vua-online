import assert from 'node:assert/strict';
import {setup,withWeather,at} from '../../weirdchess-minimalist/shared/src/weird/test-utils';
import {legalMoves,playAction} from '../../weirdchess-minimalist/shared/src/weird/game';
import {inCheck} from '../../weirdchess-minimalist/shared/src/weird/moves';
import {envOf} from '../../weirdchess-minimalist/shared/src/weird/weather/env';
import {nameOf,parseSquare} from '../../weirdchess-minimalist/shared/src/weird/board';
import {warningsOf} from '../../weirdchess-minimalist/web/src/weird/vfxPlan';
import type {Weather} from '../../weirdchess-minimalist/shared/src/weird/weather/types';
type State=ReturnType<typeof setup>;
function snap(s:State,rook:string='d4'){
  return {ply:s.weather!.ply,turn:s.turn,
    legal:legalMoves(s).filter(m=>nameOf(m.from)===rook).map(m=>nameOf(m.to)),
    board:Object.fromEntries(s.board.flatMap((p,i)=>p?[[nameOf(i),p.color+p.type]]:[])), warnings:warningsOf(s),
    tiles:s.weather!.tiles.map(t=>({...t,squares:t.squares.map(nameOf)})),
    check:inCheck(s.board,s.turn,envOf(s)),personal:at(s,rook)?.chill??0};
}
function play(s:State,m:string){
  const r=playAction(s,{from:m.slice(0,2),to:m.slice(2,4)});
  assert(r&&r!=='forbidden',m);return r;
}
const openingFen='6k1/7p/8/3n4/2B5/8/P7/1K6 b - - 0 4';
const openingMoves=['g8h8','b1a1','h7h6','a2a3','h6h5','a3a4','h5h4','a4a5','h4h3'];
let opening:any=null;
for(let seed=1;seed<1000&&!opening;seed++){
 let s=withWeather(setup(openingFen),{kind:'ice',rng:seed,ply:7,next:16,warn:8});
 let phase=[];
 for(const m of openingMoves){
  const r=play(s,m);
  s=r.state;
  if([8,12,15,16].includes(s.weather!.ply))phase.push(snap(s));
  if(s.weather!.ply===16){
   const ev=r.events.find(x=>x.type==='skill');
   if(ev?.type==='skill'&&ev.skill==='chill'&&ev.squares.some(sq=>at(s,sq))){
    assert.deepEqual(phase.slice(0,3).map(x=>x.warnings[0].movesLeft),[8,4,1]);
    assert.deepEqual(ev.squares,phase[0].warnings[0].squares);
    assert.equal(ev.squares.length,3);
    assert.equal(s.weather!.tiles[0].left,10);
    opening={seed,fen:openingFen,moves:openingMoves,phase,events:r.events};
   }
  }
 }
}
assert(opening);
const fen='7k/8/8/8/3R4/8/8/K7 w - - 0 1', squares=['d4','f6','c2'];
function training(fen:string,left:number):State {
 return withWeather(setup(fen),{kind:'ice',ply:16+(10-left),tiles:[{skill:'chill',squares:squares.map(x=>parseSquare(x)!),left}]});
}
let state=training(fen,10);
const before=snap(state);
assert(before.legal.includes('f4')&&!before.legal.includes('g4'));
const moved=play(state,'d4f4'); state=moved.state;
const leftTile=snap(state,'f4');
assert.equal(at(state,'f4')?.chill??0,0);
assert.deepEqual(leftTile.tiles[0].squares,squares);
state=play(state,'h8h7').state;
const free=snap(state,'f4');
assert(free.legal.includes('f7'));
const freed=play(state,'f4f7');
const check=snap(freed.state,'f7');
assert(check.check);
const expFen='8/5R1k/8/8/8/8/8/K7 b - - 0 1';
state=training(expFen,1);
const beforeExpiry=snap(state,'f7');
const expiry=play(state,'h7h8');
const afterExpiry=snap(expiry.state,'f7');assert.equal(afterExpiry.tiles.length,0);
console.log(JSON.stringify({opening, training:{fen,squares,before,leftTile,free,check,moves:['d4f4','h8h7','f4f7']},expiry:{fen:expFen,move:'h7h8',before:beforeExpiry,after:afterExpiry,events:expiry.events}},null,2));
