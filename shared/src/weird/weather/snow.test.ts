import {describe,it,expect} from 'vitest';
import {at,setup,withWeather} from '../test-utils';
import {withHand} from '../cards/test-utils';
import {playAction,legalMoves,withSeen, type WeirdAction,type Played} from '../game';
import {parseSquare,type WeirdState,type Piece} from '../board';
import {envOf} from './env';
import {fireSkill, type Tick} from './skills';
import {SKILL_INFO} from './skills';
const sq=(n:string)=>parseSquare(n)!;
const tile=(s:string,left=9,skill:'snow'|'wall'|'chill'='snow')=>({skill,squares:[sq(s)],left});
const fen='7k/p7/8/8/3R4/8/P7/K7';
const world=(turn='b',p:Partial<Piece>={},tiles=[tile('d4')])=>withWeather(setup(fen+' '+turn+' - - 12 4',{}, {d4:p}),{kind:'ice',ply:10,rng:7,next:99,tiles});
const ok=(s:WeirdState, action:WeirdAction):Played=>{const x=playAction(s,action);if(!x||x==='forbidden')throw new Error('rejected '+JSON.stringify(action));return x;};
describe('snow cold sequence',()=>{
 it('owner start crosses 5, freezes exactly one owner turn, then two later exposures kill',()=>{
  let s=ok(world('b',{snowDeficit:4}),{from:'a7',to:'a6'}).state;
  expect(at(s,'d4')).toMatchObject({snowRapid:1,snowFrozen:true});expect(at(s,'d4')?.snowDeficit??0).toBe(0);
  expect(legalMoves(s).some(m=>m.from===sq('d4'))).toBe(false);
  s=ok(s,{from:'a2',to:'a3'}).state;expect(at(s,'d4')?.snowFrozen).toBeUndefined();
  s=ok(s,{from:'a6',to:'a5'}).state;expect(at(s,'d4')?.snowRapid).toBe(2);
  s=ok(s,{from:'a3',to:'a4'}).state;
  const out=ok(s,{from:'h8',to:'g8'});expect(at(out.state,'d4')).toBeNull();expect(out.events.filter(e=>e.type==='coldDeath')).toHaveLength(1);expect(out.state.halfmove).toBe(0);
 });
 it('only the side starting can gain/lose deficit, persists outside with decay per owner',()=>{
  let s=ok(world('b',{snowDeficit:2},[]),{from:'a7',to:'a6'}).state;
  expect(at(s,'d4')?.snowDeficit).toBe(1);s=ok(s,{from:'a2',to:'a3'}).state;expect(at(s,'d4')?.snowDeficit).toBe(1);
  s=ok(s,{from:'a6',to:'a5'}).state;expect(at(s,'d4')?.snowDeficit??0).toBe(0);
 });
 it('rapid does not decay outside, snow restricts both movement and capture range',()=>{
  let s=world('w',{snowRapid:2},[]);s=ok(s,{from:'a2',to:'a3'}).state;s=ok(s,{from:'a7',to:'a6'}).state;
  expect(at(s,'d4')?.snowRapid).toBe(2);
  const y=world('w');expect(legalMoves(y).some(m=>m.from===sq('d4')&&m.to===sq('d7'))).toBe(false);
  expect(legalMoves(y).some(m=>m.from===sq('d4')&&m.to===sq('d6'))).toBe(true);
 });
 it.each([0,1,2])('Hạ Nhiệt at %i: free, only 1 -> 2; no charge for extinguishing burn or unchanged chill',r=>{
  for(const [patch,grants] of [[{},true],[{burn:2},false],[{chill:3},false]] as const){
   const s=withHand(world('w',{snowRapid:r,...patch},[]),'w',['cool']);
   const o=ok(s,{card:'cool',hand:0,targets:['d4']});
   expect(o.state.turn).toBe('w');expect(o.state.weather?.ply).toBe(10);
   expect(at(o.state,'d4')?.snowRapid??0).toBe(r===1&&grants?2:r);
   expect(at(o.state,'d4')?.chill).toBe('burn' in patch?0:3);
  }
 });
 it('card followed by real movement onto cold cannot add twice in the same common turn',()=>{
  const s=withHand(world('w',{snowRapid:1},[tile('e4',9,'chill')]),'w',['cool']);
  const c=ok(s,{card:'cool',hand:0,targets:['d4']}).state;
  const after=ok(c,{from:'d4',to:'e4'});expect(at(after.state,'e4')?.snowRapid).toBe(2);expect(after.events.some(e=>e.type==='coldDeath')).toBe(false);
 });
 it('natural wave + snow pulse in same shared ply cap at one; persistent wall alone is not a new charge',()=>{
  let s=world('b',{snowRapid:1},[tile('d4')]);s={...s,weather:{...s.weather!,pending:{at:11,skill:'chill',squares:[sq('d4')]}}};
  const res=ok(s,{from:'a7',to:'a6'});expect(at(res.state,'d4')?.snowRapid).toBe(2);expect(res.events.filter(e=>e.type==='snowCold')).toHaveLength(1);
  const w=world('b',{snowRapid:1},[tile('d4',9,'wall')]);expect(at(ok(w,{from:'a7',to:'a6'}).state,'d4')?.snowRapid).toBe(1);
 });
 it('King never frozen or killed by this chain; unrelated king moves stay legal',()=>{
  for(const pre of [{snowDeficit:4},{snowRapid:2}]){
   const s=withWeather(setup(fen+' b - - 0 1',{}, {a1:pre}),{kind:'ice',ply:10,next:99,tiles:[tile('a1')]});
   const z=ok(s,{from:'a7',to:'a6'}).state;
   expect(at(z,'a1')?.type).toBe('k');expect(at(z,'a1')?.snowFrozen).toBeFalsy();expect(legalMoves(z).some(m=>m.from===sq('a1'))).toBe(true);
  }
 });
 it('board cold states and per-ply allowance survive JSON save; seen key distinguishes legal future',()=>{
  const k=(p:Partial<Piece>)=>{const s=world('w',p);return withSeen(s).seen.at(-1)};
  expect(k({snowRapid:2,snowRapidAt:10})).not.toBe(k({snowRapid:2,snowRapidAt:9}));
  const s=world('b',{snowDeficit:4});expect(ok(s,{from:'a7',to:'a6'})).toEqual(ok(JSON.parse(JSON.stringify(s)),{from:'a7',to:'a6'}));
 });
 it('one independent tile per square, shorten one only, e.g. a4 not b4/c4',()=>{
  const s=world('w',{},[]), t:Tick={board:[...s.board],weather:s.weather!,died:false,events:[]};
  fireSkill(t,'snow',['a4','b4','c4'].map(sq));expect(SKILL_INFO.snow.duration).toBe(10);expect(t.weather.tiles.map(x=>x.squares.length)).toEqual([1,1,1]);
  const a=ok(withHand({...s,board:t.board,weather:t.weather},'w',['shorten']),{card:'shorten',hand:0,targets:['a4']});
  expect(a.state.weather?.tiles.map(x=>x.left)).toEqual([6,10,10]);
 });
});
