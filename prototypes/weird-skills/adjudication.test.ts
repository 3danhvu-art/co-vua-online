import { describe, it, expect } from 'vitest';
import { initialLab, mirrorFen } from './lab';
import { nameOf, other } from '../../shared/src/weird/board';
import { inCheck, shieldForecast } from '../../shared/src/weird/moves';
import { envOf } from '../../shared/src/weird/weather/env';
import { initWeather } from '../../shared/src/weird/weather';
import { initCards } from '../../shared/src/weird/cards/state';
import { DECK_PRESETS } from '../../shared/src/weird/cards/catalog';
import { cardTargets } from '../../shared/src/weird/cards/play';
import { withHand } from '../../shared/src/weird/cards/test-utils';
import { playAction, legalMoves, weirdTargets, weirdOptions, weirdStatus, withSeen, weirdFromFen } from '../../shared/src/weird/game';
import type { WeirdAction } from '../../shared/src/weird/game';
import type { WeirdState } from '../../shared/src/weird/board';
const run=(s:WeirdState,a:WeirdAction)=>{const r=playAction(s,a);if(!r||r==='forbidden')throw Error(JSON.stringify(a));return r.state;};
describe.each([false,true])('adjudication and card reply flip=%s',flip=>{
 const sq=(s:string)=>flip?s[0]+(9-Number(s[1])):s;
 const go=(s:WeirdState,a:string,b:string)=>run(s,{from:sq(a),to:sq(b)});
 it.each([true,false])('paid Fog/Stun cannot leave restored rook checking, weather=%s',weatherOn=>{
  for(const [card,seed] of [['fog',100007],['stun',100001]] as const){
   const base=initialLab('S07',flip);
   const dealt=initCards({w:DECK_PRESETS[0].deck,b:DECK_PRESETS[0].deck},seed,3);
   const cards=flip?{...dealt,w:dealt.b,b:dealt.w,lists:{w:dealt.lists.b,b:dealt.lists.w}}:dealt;
   let s=withSeen({...base,cards,weather:weatherOn?initWeather(Math.imul(seed,2654435761)>>>0):null});
   s=go(go(s,'c3','d5'),'d5','d4');
   expect(shieldForecast(s)).toBeTruthy();
   const targets=card==='fog'?[]:[sq('d4')], hand=s.cards![s.turn].hand.indexOf(card);
   expect(hand).toBeGreaterThanOrEqual(0);const before=JSON.stringify(s);
   expect(cardTargets(s,card)).not.toContainEqual(targets);
   expect(playAction(s,{card,hand,targets})).toBeNull();expect(JSON.stringify(s)).toEqual(before);
   for(const [from,to] of [['a4','a5'],['b3','b4']]){
    const settled=go(s,from,to); expect(inCheck(settled.board,s.turn,envOf(settled))).toBe(false);
   }
  }
 });
 it('shielded check with only a genuine card interposition; fake/back-rank pawn rejected',()=>{
  const fen='k7/pp6/8/8/8/8/8/K6R w - - 0 1';
  const base=weirdFromFen(flip?mirrorFen(fen):fen), defender=other(base.turn);
  const warded=withSeen({...base,board:base.board.map((p,i)=>p&&nameOf(i)===sq('h1')?{...p,labWard:'shield' as const}:p)});
  const s=withHand(warded,defender,['reinforce']);
  expect(playAction(withHand(warded,defender,['fog']),{from:sq('h1'),to:sq('h8')})).toBeNull();
  const noDefense=withHand(warded,defender,['fog']);
  for(const candidate of [s,noDefense]) {
    expect(weirdTargets(candidate,sq('h1')).some(t=>t.to===sq('h8'))).toBe(true);
    expect(weirdOptions(candidate,sq('h1'),sq('h8'))).toContain('normal');
  }
  const next=go(s,'h1','h8');expect(legalMoves(next)).toHaveLength(0);
  expect(weirdStatus(next)).toEqual({over:false,turn:defender,check:true});
  const action={card:'reinforce' as const,hand:0,targets:[sq('f8')]};
  expect(playAction(next,{...action,piece:'p'})).toBeNull();
  const blocked=run(next,{...action,piece:'n'});expect(inCheck(blocked.board,defender,envOf(blocked))).toBe(false);
 });
});
