/** Đá Lở V2 — isolated rules fixture. No production scheduler or unresolved tie-breaks. */
import { enPassantVictim, live, nameOf, type WeirdState } from '../board';
import { withSeen } from '../game';
import { wardOf } from '../abilities/shield';
import { blessGuard } from '../abilities/bless';
import { nextInt } from './rng';

export type RockLane = { axis: 'rank' | 'file'; index: number }; // 0=a/1
export type RockHold = 'not-disaster' | 'growth-snapshot/cap-unset' | 'king-stun-unset' | 'protection-order-unset' | 'unsupported-phase' | 'repeat-lane-unset' | 'invalid-input';
export type RockEvent = { type: 'stun' | 'crush'; lane: number; square: string; id: string };
type RockPlan = {ok:true; lanes: RockLane[]; rng:number} | {ok:false; reason:RockHold};
type RockResult = {ok:true; state: WeirdState; crushed:number; qualifyingDeaths:number; events: RockEvent[]}
  | {ok:false; state:WeirdState; reason:RockHold; square?: string};

/** Earned lane(s) only; this does NOT decide the count snapshot time or maximum. */
export function rockGrowth(qualifyingDeaths: number) {
  if (!Number.isSafeInteger(qualifyingDeaths) || qualifyingDeaths < 0) throw Error('invalid death ledger');
  return Math.floor(qualifyingDeaths / 2);
}
export function rockLaneSquares(lane: RockLane): number[] {
  if (!lane || (lane.axis !== 'rank' && lane.axis !== 'file') || !Number.isInteger(lane.index) || lane.index < 0 || lane.index > 7) throw Error('invalid rock lane');
  return Array.from({length:8}, (_,i)=>lane.axis==='rank' ? 8*lane.index+i : 8*i+lane.index);
}
/** Safe random first lane. Further procedural planning waits for growth rulings.
 * RNG is returned for the caller to persist; no RNG is consumed during resolution. */
export function planRockslide(state: WeirdState, crushed = 0): RockPlan {
  if (state.weather?.kind !== 'disaster') return {ok:false, reason:'not-disaster'};
  if (!Number.isSafeInteger(crushed) || crushed < 0) return {ok:false, reason:'invalid-input'};
  if (rockGrowth(crushed+state.weather.fallen)>0) return {ok:false,reason:'growth-snapshot/cap-unset'};
  const [v,rng]=nextInt(state.weather.rng,0,15);
  return {ok:true,lanes:[{axis:v<8?'rank':'file',index:v%8}],rng};
}
/** Resolve exactly the given cast lanes. Multiple lanes are manually specified test
 * fixtures, not an implicit growth convention. No action, shared tick or owner tick
 * is fabricated. Call at the cast boundary; protectedSquares denotes lab protection
 * not represented in native Piece. Rejection is atomic, including the death ledger. */
export function applyRockslide(state:WeirdState, lanes:readonly RockLane[], crushed=0, recordSeen=true,
  protectedSquares:ReadonlySet<number>=new Set()):RockResult {
  const hold=(reason:RockHold,s?:number): RockResult=>({ok:false,state,reason,...(s!==undefined?{square:nameOf(s)}:{})});
  const w=state.weather;
  if (w?.kind!=='disaster') return hold('not-disaster');
  if (!Number.isSafeInteger(crushed)||crushed<0||!lanes.length) return hold('invalid-input');
  if (w.lost || state.extra!==null || state.labPortal || state.labDisease) return hold('unsupported-phase');
  let grid:number[][];
  try { grid=lanes.map(rockLaneSquares); } catch { return hold('invalid-input'); }
  // Reusing an identical lane has no approved random-generation rule. A crossing
  // between a file and a rank is different and must retain both hits.
  if(new Set(lanes.map(l=>l.axis+':'+l.index)).size!==lanes.length)return hold('repeat-lane-unset');
  const board=[...state.board], castling={...state.castling}, events:RockEvent[]=[];
  const corner = {a1:'wq',h1:'wk',a8:'bq',h8:'bk'} as const;
  let killed=0;
  for(let lane=0;lane<grid.length;lane++){
    for(const square of grid[lane]){
      const p=board[square];
      if(!p)continue;
      if(p.type==='k')return hold('king-stun-unset',square); // never kill the king
      if(wardOf(state,p) || live(p,'shield') || p.revive || p.snowFrozen || protectedSquares.has(square)
           || w.tiles.some(t=>t.skill==='wall'&&t.squares.includes(square)))return hold('protection-order-unset',square);
      if(p.stun>0||p.labStun){
        board[square]=null; killed++;
        const right=corner[nameOf(square) as keyof typeof corner];
        if(right && p.type==='r')castling[right]=false;
        events.push({type:'crush',lane,square:nameOf(square),id:p.id});
      }else{
        // Ban Phước (ruleset 4) chặn cú Choáng: không có sự kiện stun.
        const hit={...p,stun:3}, after=blessGuard(p,hit);
        board[square]=after;
        if(after===hit) events.push({type:'stun',lane,square:nameOf(square),id:p.id});
      }
    }
  }
  const next={...state,board,castling,halfmove:killed?0:state.halfmove};
  if(next.ep!==null && !enPassantVictim(next))next.ep=null;
  const final=recordSeen ? withSeen(next,state.seen.slice(0,-1)) : next; // this cast is not a separate ply
  return {ok:true,state:final,crushed:crushed+killed,qualifyingDeaths:w.fallen+crushed+killed,events};
}
