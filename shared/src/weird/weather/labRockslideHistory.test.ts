import { expect,it } from 'vitest';
import { setup,withWeather } from '../test-utils';
import { parseSquare } from '../board';
import { applyRockslide } from './labRockslide';
for(const black of [false,true]) {
 it('corner rook crushed clears only its own rights, stun alone preserves rights '+black,()=>{
  const sq=black?'h8':'a1';
  for(const debt of [0,1]) {
   const s=withWeather(setup('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 2 1',{}, {[sq]:{stun:debt}}),{kind:'disaster'});
   const r=applyRockslide(s,[{axis:'file',index:black?7:0}]);if(!r.ok)throw Error(r.reason);
   expect(r.state.castling).toEqual({...s.castling,[black?'bk':'wq']:!debt});
  }
 });
 it('en passant target is cleared when vulnerable pawn crushed, preserved when only hit '+black,()=>{
  const sq=black?'e4':'e5', ep=black?'e3':'e6';
  for(const debt of [0,1]){
   const fen=black?'k7/8/8/8/3pP3/8/8/7K b - e3 0 4':'7k/8/8/3Pp3/8/8/8/K7 w - e6 0 4';
   const s=withWeather(setup(fen,{}, {[sq]:{stun:debt}}),{kind:'disaster'});
   const r=applyRockslide(s,[{axis:'file',index:4}]);if(!r.ok)throw Error(r.reason);
   expect(r.state.ep).toBe(debt?null:parseSquare(ep));
  }
 });
}
