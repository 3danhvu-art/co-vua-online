import assert from 'node:assert/strict';
import {setup,withWeather,at} from '../../weirdchess-minimalist/shared/src/weird/test-utils';
import {legalMoves,playAction} from '../../weirdchess-minimalist/shared/src/weird/game';
import {nameOf,parseSquare} from '../../weirdchess-minimalist/shared/src/weird/board';
const fen='7k/8/8/8/3R4/8/1P6/K7 b - - 0 1';
const moves=['h8h7','b2b3','h7h8','d4d5'];
const source='d4';
let s=withWeather(setup(fen),{kind:'disaster',rng:1,ply:50,next:99,tiles:[{skill:'quake',left:2,squares:[parseSquare(source)!]}]});
const snap=(rook:string,event:unknown[])=>{
 const p=at(s,rook);assert(p?.type==='r');assert(p?.id==='d4');
 return {rook,ply:s.weather!.ply,side:s.turn,stun:p.stun,weak:p.weak,
   targets:legalMoves(s).filter(m=>m.from===parseSquare(rook)).map(m=>nameOf(m.to)),event,
   tile:s.weather!.tiles.find(t=>t.skill==='quake')?.left??0,board:Object.fromEntries(s.board.flatMap((p,i)=>p?[[nameOf(i),p.color+p.type]]:[]))};
};
const history=[snap('d4',[])];
for(const move of moves){
 const result=playAction(s,{from:move.slice(0,2),to:move.slice(2,4)});
 assert(result&&result!=='forbidden');s=result.state;history.push(snap(move==='d4d5'?'d5':'d4',result.events));
}
assert.deepEqual(history.map(a=>[a.tile,a.stun,a.weak]),[[2,0,0],[1,1,2],[0,0,1],[0,0,1],[0,0,0]]);
assert.deepEqual(history[1].targets,[]);
assert(history[3].targets.includes('d5'));assert(!history[3].targets.includes('d6'));
console.log(JSON.stringify({fen,moves,history},null,2));
