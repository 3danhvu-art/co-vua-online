import { nameOf, type Piece } from '../board';
import type { WeirdEvent } from '../moves';
import type { Tick } from './skills';

type Source = 'snow'|'wall'|'chill'|'card';
export function appliedCold(piece:Piece, source:Source, ply:number):Piece {
  const n=piece.snowRapid??0;
  if(n===0 || n>=3 || piece.snowRapidAt===ply || (source==='card' && n!==1)) return piece;
  return {...piece,snowRapid:n+1,snowRapidAt:ply};
}
export function coldEvent(p:Piece, sq:number, source:Source): WeirdEvent {
  return {type:'snowCold',piece:p.id,square:nameOf(sq),source,deficit:p.snowDeficit??0,rapid:p.snowRapid??0,frozen:!!p.snowFrozen};
}
export function naturalCold(tick:Tick, sq:number, source:Exclude<Source,'card'>, creditPly=tick.weather.ply) {
  const p=tick.board[sq]; if(!p) return;
  const after=appliedCold(p,source,creditPly);
  if(after===p) return;
  tick.events.push(coldEvent(after,sq,source));
  if(after.snowRapid===3 && after.type!=='k') {
    tick.board[sq]=null; tick.died=true;
    tick.events.push({type:'coldDeath',piece:p.id,square:nameOf(sq)});
  } else tick.board[sq]=after;
}
export function snowOwner(tick:Tick, sq:number, inSnow:boolean) {
  const p=tick.board[sq]; if(!p) return;
  if(p.snowRapid) { if(inSnow) naturalCold(tick,sq,'snow'); return; }
  const old=p.snowDeficit??0, next=inSnow?old+1:Math.max(0,old-1);
  if(next===old) return;
  const after:Piece=next>=5 ? {...p,snowDeficit:undefined,snowRapid:1,snowRapidAt:tick.weather.ply,
    ...(p.type!=='k'?{snowFrozen:true}:{})} : {...p,snowDeficit:next||undefined};
  tick.board[sq]=after;
  tick.events.push(coldEvent(after,sq,'snow'));
}
