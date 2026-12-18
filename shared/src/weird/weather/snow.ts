import { nameOf, type Piece } from '../board';
import { blessGuard, blessOnDeath } from '../abilities/bless';
import type { WeirdEvent } from '../moves';
import type { Tick } from './skills';

type Source = 'snow'|'wall'|'chill'|'card';
// Share the threshold transition: a converted stack is never counted as a second exposure.
function withDeficit(piece: Piece, next: number, ply: number): Piece {
  if (next < 5) return {...piece, snowDeficit: next || undefined};
  return {...piece, snowDeficit: undefined, snowRapid: 1, snowRapidAt: ply,
    ...(piece.type !== 'k' ? {snowFrozen: true as const} : {})};
}
export function appliedCold(piece:Piece, source:Source, ply:number):Piece {
  const n=piece.snowRapid??0;
  if(n===0) {
    // Credit an externally applied chill OR freeze, never the freeze produced by
    // withDeficit itself. Snow sampling has its own per-owner pulse.
    const deficit=piece.snowDeficit??0;
    return deficit>0 && (source==='card' || source==='chill' || source==='wall')
      ? withDeficit(piece,deficit+1,ply) : piece;
  }
  if(n>=3 || piece.snowRapidAt===ply || (source==='card' && n!==1)) return piece;
  return {...piece,snowRapid:n+1,snowRapidAt:ply};
}
export function coldEvent(p:Piece, sq:number, source:Source): WeirdEvent {
  return {type:'snowCold',piece:p.id,square:nameOf(sq),source,deficit:p.snowDeficit??0,rapid:p.snowRapid??0,frozen:!!p.snowFrozen};
}
export function naturalCold(tick:Tick, sq:number, source:Exclude<Source,'card'>, creditPly=tick.weather.ply) {
  const p=tick.board[sq]; if(!p) return;
  const after=appliedCold(p,source,creditPly);
  if(after===p) return;
  // Ban Phước (ruleset 4) chặn lần nhiễm lạnh mới.
  const saved=blessGuard(p,after);
  if(saved!==after) { tick.board[sq]=saved; return; }
  tick.events.push(coldEvent(after,sq,source));
  if(after.snowRapid===3 && after.type!=='k') {
    tick.board[sq]=null; tick.died=true;
    tick.events.push({type:'coldDeath',piece:p.id,square:nameOf(sq)});
    if(tick.ruleset===4) blessOnDeath(tick.board,sq,p,tick.events);
  } else tick.board[sq]=after;
}
export function snowOwner(tick:Tick, sq:number, inSnow:boolean) {
  const p=tick.board[sq]; if(!p) return;
  if(p.snowRapid) { if(inSnow) naturalCold(tick,sq,'snow'); return; }
  const old=p.snowDeficit??0, next=inSnow?old+1:Math.max(0,old-1);
  if(next===old) return;
  const after=withDeficit(p,next,tick.weather.ply);
  const saved=blessGuard(p,after);
  if(saved!==after) { tick.board[sq]=saved; return; }
  tick.board[sq]=after;
  tick.events.push(coldEvent(after,sq,'snow'));
}
