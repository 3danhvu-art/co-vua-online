import assert from 'node:assert/strict';
import {setup,withWeather,at} from '../../weirdchess-minimalist/shared/src/weird/test-utils';
import {advanceWeather} from '../../weirdchess-minimalist/shared/src/weird/weather/advance';
import {playAction} from '../../weirdchess-minimalist/shared/src/weird/game';
import {parseSquare,nameOf} from '../../weirdchess-minimalist/shared/src/weird/board';
const init='7k/7p/8/8/2B2R2/8/P7/K7 b - - 0 1';
const survivors='7k/8/7p/8/2B5/8/P7/K7 w - - 0 2';
const handoff='7k/8/7p/8/2B2R2/8/P7/K7 w - - 0 2';
const plan=['c4','f4','d6','g6'];
const play=(s:ReturnType<typeof setup>,move:string)=>{
 const r=playAction(s,{from:move.slice(0,2),to:move.slice(2,4)});
 assert(r&&r!=='forbidden',move);return r.state;
};
const board=(s:ReturnType<typeof setup>)=>Object.fromEntries(s.board.flatMap((p,i)=>p?[[nameOf(i),p.color+p.type]]:[]));
const pre=setup(init);const actualMove=play(pre,'h7h6');
assert.deepEqual(board(actualMove),board(setup(handoff)));
const clean=setup(handoff,{}, {c4:{burn:4},f4:{burn:4}});
const seeded=withWeather(clean,{kind:'lava',ply:34,next:200,tiles:[{skill:'carpet',squares:[parseSquare('f4')!],left:6}]});
const {seen:_s,...rr}=seeded;
const r=advanceWeather(rr);
assert.equal(r.state.board[parseSquare('f4')!],null);
assert(r.events.some(e=>e.type==='burned'&&e.square==='f4'));
assert.equal(r.state.weather!.tiles[0].left,5);
assert.equal(r.state.board[parseSquare('c4')!]!.burn,3);
// This -1 is the legacy result without a new instant-hit guard; the draft Cột Lửa effect
// explicitly defers the new impact's cooling, so its first observed value is 4, not 3.
const own=['a2a3','a3a4','a4a5','a5a6','a6a7','a1b1','b1c1','c1c2','c2b2','b2b1','b1a1'];
const enemy=['h6h5','h5h4','h4h3','h3h2','h8h7','h7h6','h6g6','g6g5','g5g4','g4g3','g3f3'];
let ss=setup(survivors);const seq=[board(ss)];
for(let i=0;i<11;i++){ss=play(play(ss,own[i]),enemy[i]);seq.push(board(ss));}
console.log(JSON.stringify({init,assumedNewImpact:'draft only',plan,handoff,pre:board(pre),committed:board(actualMove),legacyCarpetCheck:{seedBurn:4,event:r.events[0],resultCarpet:r.state.weather!.tiles[0].left,checked:true},
 survivorPlies:seq,own,enemy},null,2));
