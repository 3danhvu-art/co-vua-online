/** Experimental four-square salvo. Resolve only signed-off mechanics.
 * Callers handle legacy shared/owner tick ownership, loss/clock, and report
 * holds as QA rule gates (not a draw, loss or successful gameplay outcome).
 */
import {live, nameOf, type Piece} from '../board';
import {pickSquares} from './rng';
import {wardOf} from '../abilities/shield';
import {blessGuard} from '../abilities/bless';
import {kill, type Tick} from './skills';

interface Hold {ok: false; reason: string}
type CastResult = {ok:true} | Hold;
export const getPillar=(p:Piece):number|null=>p.labPillarAge??null;

/** Uniform candidate sampler; a drawn king square is NOT declared hittable or silently rerolled. */
export function planFirePillar(rng:number):[number[],number] {
  return pickSquares(rng,4,new Set<number>());
}
export function applyFirePillar(tick:Tick, squares:readonly number[]):CastResult {
  if(squares.length!==4 || new Set(squares).size!==4 || squares.some(s=>!Number.isInteger(s)||s<0||s>=64))
    return {ok:false,reason:'pillar:invalid-four-distinct-squares'};
  const ice = new Set(tick.weather.tiles.filter(t=>t.skill==='wall').flatMap(t=>t.squares));
  // Validate every target before modifying the first: one unresolved priority
  // must never produce a half-applied wave, spurious burn, death, or counter.
  for(const s of squares) {
    const p=tick.board[s]; if(!p) continue;
    if(p.type==='k') return {ok:false,reason:'pillar:king-target'};
    if(getPillar(p)!==null) return {ok:false,reason:'pillar:duration-refresh'};
    // Ruleset 4: thứ tự Khiên → Ban Phước đã chốt (C7, Khiên đỡ chết cháy qua kill), chỉ còn giữ Phản Chấn và dấu Phục Sinh.
    const held=tick.ruleset===4 ? wardOf(tick,p)==='rebound' : live(p,'shield') || !!wardOf(tick,p);
    if(held || p.revive) return {ok:false,reason:'pillar:protection-priority'};
    if(ice.has(s) || p.snowFrozen) return {ok:false,reason:'pillar:frozen-overlap'};
  }
  for(const s of squares) {
    const p=tick.board[s]; if(!p) continue;
    const hit:Piece={...p,burn:p.burn+4,labPillarAge:0};
    // Ban Phước chặn cả cú +4 trừ khi cú này giết quân và Khiên còn: Khiên đỡ trước (C7), `blessed` giữ nguyên.
    const saved=blessGuard(p,hit,hit.burn>=5);
    if(saved!==hit) { tick.board[s]=saved; continue; }
    tick.board[s]=hit;
    (tick.hit??=new Set()).add(s);
    tick.events.push({type:'burn',piece:hit.id,stacks:hit.burn});
    if(hit.burn>=5) kill(tick,s,'burned');
  }
  return {ok:true};
}
/** Use once on the affected piece's owner-start sample only. A newly hit piece on
 * carpet still gets the native +1 before the death test. Aging follows the
 * owner, not the side whose move triggered the salvo; clocks 3/6/9 are tested.
 */
export function pillarBurnStep(p:Piece,{carpet,fresh}:{carpet:boolean;fresh:boolean}):{ok:true;piece:Piece}|Hold {
  const age=getPillar(p);
  if(age===null) return {ok:true,piece:{...p,burn:carpet?p.burn+1:fresh?p.burn:Math.max(0,p.burn-1)}};
  if(!Number.isInteger(age)||age<0||age>9) return {ok:false,reason:'pillar:invalid-age'};
  const count=age+1;
  // Owner turn 10 is still covered. Remove only the modifier after processing;
  // normal decay starts at owner turn 11, and existing carpet still adds burn.
  const burn=carpet?p.burn+1:fresh?p.burn:Math.max(0,p.burn-(count%3===0?1:0));
  return {ok:true,piece:{...p,burn,labPillarAge:count===10?undefined:count}};
}
