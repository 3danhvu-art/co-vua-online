import {describe,it,expect} from 'vitest';
import {setup, withWeather, at} from '../test-utils';
import {withHand} from '../cards/test-utils';
import {legalMoves,playAction, type Played,type WeirdAction} from '../game';
import {parseSquare, type Piece,type WeirdState} from '../board';

const q=(s:string)=>parseSquare(s)!;
for(const flip of [false,true]) describe('Hạ Nhiệt stack correction '+(flip?'black target':'white target'),()=>{
 const m=(s:string)=>flip?s[0]+(9-Number(s[1])):s;
 const target=flip?'b':'w';
 const world=(p:Partial<Piece>={}, own=true, location='d4', chillTile?:string, wave?:'chill'|'snow'|'wall')=>{
   const side=own?target:(flip?'w':'b');
   const placement=flip?'k7/p7/8/3r4/8/8/P7/7K':'7k/p7/8/8/3R4/8/P7/K7';
   return withHand(withWeather(setup(placement+' '+side+' - - 0 1',{},{[m(location)]:p}),{kind:'ice',ply:10,next:99,rng:7,
       tiles:chillTile?[{skill:'chill',squares:[q(m(chillTile))],left:10}]:[],
       pending:wave?{skill:wave,at:11,squares:[q(m(location))]}:null,
   }),side,['cool','cool']);
 };
 const ok=(s:WeirdState,a:WeirdAction):Played=>{const v=playAction(s,a);if(!v||v==='forbidden')throw Error('unexpected reject: '+JSON.stringify(a));return v};
 const card=(s:WeirdState,t='d4')=>ok(s,{card:'cool',hand:0,targets:[m(t)]});
 const go=(s:WeirdState,f:string,t:string)=>ok(s,{from:m(f),to:m(t)});
 const piece=(s:WeirdState,t='d4')=>at(s,m(t))!;
 const stamps=(r:Played)=>r.events.filter(x=>x.type==='snowCold');
 it.each([0,1,2,3])('regular free card on deficit %i applies chill and advances only an existing track',d=>{
   const s=world({snowDeficit:d});const r=card(s), p=piece(r.state);
   expect([p.chill,p.snowDeficit||0,p.snowRapid||0]).toEqual([3,d?d+1:0,0]);expect(stamps(r)).toHaveLength(d?1:0);
   expect(r.state.turn).toBe(s.turn);expect(r.state.weather!.ply).toBe(10);
 });
 it('refresh from 1 to 3 counts; refreshing a full 3 or extinguishing does not',()=>{
   for(const [patch,chill,d] of [[{chill:1},3,3],[{chill:3},3,2],[{burn:1},0,2]] as const){
     const s=world({snowDeficit:2,...patch});const p=piece(card(s).state);expect([p.chill,p.burn,p.snowDeficit]).toEqual([chill,0,d]);
   }
 });
 it('conversion during own turn immediately freezes only that owner turn',()=>{
   const r=card(world({snowDeficit:4}));const p=piece(r.state);
   expect([p.chill,p.snowDeficit||0,p.snowRapid,p.snowFrozen,p.snowRapidAt]).toEqual([3,0,1,true,10]);expect(stamps(r)).toHaveLength(1);
   expect(legalMoves(r.state).some(x=>x.from===q(m('d4')))).toBe(false);
   expect(piece(go(r.state,'a2','a3').state).snowFrozen).toBeUndefined();
 });
 it('conversion on opponent card does not thaw until target has had one frozen turn',()=>{
   const r=card(world({snowDeficit:4},false));
   const s=go(r.state,'a7','a6').state;
   expect(piece(s).snowFrozen).toBe(true);expect(legalMoves(s).some(x=>x.from===q(m('d4')))).toBe(false);
   expect(piece(go(s,'a2','a3').state).snowFrozen).toBeUndefined();
 });
 it('conversion of a king applies ordinary card chill, not freeze or death',()=>{
   const r=card(world({snowDeficit:4},true,'a1'),'a1');const p=piece(r.state,'a1');
   expect([p.chill,p.snowRapid,p.snowFrozen||false]).toEqual([3,1,false]);expect(legalMoves(r.state).some(x=>x.from===q(m('a1')))).toBe(true);
 });
 it('real card cannot kill rapid-2, no meter opens on a clean target',()=>{
   for(const [input,want] of [[0,0],[1,2],[2,2]]){const r=card(world({snowRapid:input}));const p=piece(r.state);
   expect([p.chill,p.snowRapid||0,p.snowDeficit||0]).toEqual([3,want,0]);expect(r.events.some(e=>e.type==='coldDeath')).toBe(false);}
 });
 it('fresh noncard chill on entry increments deficit but does not start a fresh track',()=>{
   for(const [d,want] of [[0,0],[1,2],[3,4],[4,0]]){const s=world({snowDeficit:d},true,'d4','e4');const p=piece(go(s,'d4','e4').state,'e4');
   expect([p.snowDeficit||0,p.snowRapid||0]).toEqual([want,d===4?1:0]);}
 });
 it('real noncard chill can deliver the natural third rapid point',()=>{
   const s=world({snowRapid:2},true,'d4','e4');const r=go(s,'d4','e4');expect(piece(r.state,'e4')).toBeNull();
   expect(r.events.filter(e=>e.type==='coldDeath')).toHaveLength(1);
 });
 it('new external chill/freeze wave differs from a lingering tile or snow cast',()=>{
   for(const [wave,tile,expected] of [['chill',undefined,3],[undefined,'d4',2],['wall',undefined,3],['snow',undefined,2]] as const){
     const s=world({snowDeficit:2},true,'d4',tile,wave);const p=piece(go(s,'a2','a3').state);
     expect(p.snowDeficit).toBe(expected);
   }
 });
 it('does not double-credit rapid when paid by card then entering a cold square within the same common turn',()=>{
   const s=world({snowRapid:1},true,'d4','e4');const after=go(card(s).state,'d4','e4');expect(piece(after.state,'e4').snowRapid).toBe(2);
 });
});
