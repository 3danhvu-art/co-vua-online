import {describe,it,expect} from 'vitest';
import {mirrorFen} from './lab';
import {legalMoves, playAction, weirdStatus, withSeen, weirdFromFen, weirdCanPass} from '../../shared/src/weird/game';
import {inCheck} from '../../shared/src/weird/moves';
import {nameOf,other,parseSquare} from '../../shared/src/weird/board';
import {withHand} from '../../shared/src/weird/cards/test-utils';
import {envOf} from '../../shared/src/weird/weather/env';
describe.each([false,true])('castle ward interactions flip=%s', flip=>{
 const sq=(x:string)=>flip?x[0]+(9-Number(x[1])):x;
 const setup=(fen:string,origin:string,ward:boolean,forced=false)=>{
  const base=weirdFromFen(flip?mirrorFen(fen):fen),p=base.board[parseSquare(sq(origin))!]!;
  const s={...base,board:base.board.map(pc=>pc?.id===p.id?{...pc,
    ...(ward&&{labWard:'shield' as const}),...(forced&&{abilities:['castle'] as const})}:pc)};
  return withSeen(s);
 };
 for(const [side,fen,rook,rt,kt] of [
  ['short','4rkr1/4p1p1/8/8/8/8/8/4K2R w K - 0 1','h1','f1','g1'],
  ['long','2rkr3/2p1p3/8/8/8/8/8/R3K3 w Q - 0 1','a1','d1','c1'],
 ] as const){
  const move=(via:'castle'|'forceCastle')=>({from:sq('e1'),to:sq(kt),via});
  it(side+': prohibits direct and castle mate by identical warded rook; unwarded mates',()=>{
   const s=setup(fen,rook,true), before=JSON.stringify(s);
   expect(playAction(s,move('castle'))).toBeNull();
   expect(playAction(s,{from:sq(rook),to:sq(rt)})).toBeNull();
   expect(legalMoves(s).some(m=>m.kind==='castle')).toBe(false);
   expect(JSON.stringify(s)).toBe(before);
   const yes=playAction(setup(fen,rook,false),move('castle'));
   expect(yes&&yes!=='forbidden'&&weirdStatus(yes.state)).toMatchObject({over:true,reason:'checkmate'});
  });
  it(side+': forced continuation cannot pass to mate, may make a non-checking rook move',()=>{
   const res=playAction(setup(fen,rook,true,true),move('forceCastle'));
   if(!res||res==='forbidden')throw Error('safe second action exists');
   const s=res.state;expect(weirdCanPass(s)).toBe(false);
   const before=JSON.stringify(s);
   expect(playAction(s,{from:sq(rt),to:sq(rt),via:'pass'})).toBeNull();
   expect(JSON.stringify(s)).toBe(before);
   const m=legalMoves(s)[0];expect(m).toBeTruthy();expect(m.kind).toBe('normal');
   const done=playAction(s,{from:nameOf(m.from),to:nameOf(m.to),via:m.kind});
   if(!done||done==='forbidden')throw Error('safe extra rejected');
   expect(done.state.turn).not.toBe(s.turn);expect(done.state.extra).toBeNull();
   expect(inCheck(done.state.board,done.state.turn,envOf(done.state))).toBe(false);
  });
 }
 it('keeps a warded ordinary castle check if king can actually escape',()=>{
   const s=setup('4rk2/4p1p1/8/8/8/8/8/4K2R w K - 0 1','h1',true);
   const res=playAction(s,{from:sq('e1'),to:sq('g1'),via:'castle'});
   if(!res||res==='forbidden')throw Error('normal check rejected');
   expect(weirdStatus(res.state)).toMatchObject({over:false,check:true});
   expect(playAction(res.state,{from:sq('f8'),to:sq('g8')})).toBeTruthy();
 });
 it('keeps check through castle with only a real reinforcement-card defense',()=>{
   const base=setup('4rkr1/4p1p1/8/8/8/8/8/4K2R w K - 0 1','h1',true);
   const s=withHand(base,other(base.turn),['reinforce']);
   const res=playAction(s,{from:sq('e1'),to:sq('g1'),via:'castle'});
   if(!res||res==='forbidden')throw Error('card escape not counted');
   expect(legalMoves(res.state)).toHaveLength(0);
   expect(weirdStatus(res.state)).toMatchObject({over:false,check:true});
   expect(playAction(res.state,{card:'reinforce',hand:0,targets:[sq('f7')],piece:'n'})).toBeTruthy();
 });
});
