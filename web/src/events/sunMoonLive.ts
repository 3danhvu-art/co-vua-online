import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Banner } from './sunMoonPreview';
import { sunMoonAccountEventConfigured } from './sunMoonBuild';
type Phase = 'preview' | 'upcoming' | 'earning' | 'spend' | 'closed';
type Odds = { item: string; label: string; weight_bp: number; duplicate_marks:number };
export type Wallet = { marks:number; stars:number; misses:number; pulls:number; odds:Odds[] };
export type LiveState = {
  id:string; version:string; phase:Phase; signedIn:boolean; today:string;
  start:string|null; earnEnds:string|null; spendEnds:string|null;
  cost:number; solveMarks:number; solvePoints:number; onlinePoints:number; onlineMarks:number; onlineCap:number; onlineMinPlies:number;
  softStart:number; hardPull:number; pityStepBp:number;
  activity:number; goal:number; mainPrize:boolean; freeAvailable:boolean; wallet:Record<Banner,Wallet>; solved:string[];
  checkins:string[]; calendar:{step:number; sun_marks:number; moon_marks:number; sun_stars:number; moon_stars:number}[];
  onlineUsed:number; online:{id:string;finished_at:string}[];
  inventory:{item:string;label:string;banner:Banner;count:number;kind:'chest'|'keepsake'}[];
  shop:{item:string;label:string;cost:number;banner:Banner}[];
  frames:string[];
  chestOdds:{chest:string;title:string;label:string;bp:number}[];
};
export type LiveAction =
  | { kind:'checkin' }
  | { kind:'solve'; id:string; moves:string[] }
  | { kind:'free'|'exchange'|'draw'; banner:Banner }
  | { kind:'buy'|'open'|'online'; banner:Banner; id:string };
type Result = { item?:string; label?:string; kind?:string; banner?:Banner; duplicate?:boolean; amount?:number; mainPrize?:boolean };
export type Outcome = {ok:boolean;code:string;result?:Result;state?:LiveState;replayed?:boolean};
type Intent = {action:LiveAction; request:string};

export const livePuzzleId = (version:string,side:Banner,number:number) => version+'-'+side+'-'+String(number).padStart(2,'0');
export const playerPlies = (actions:readonly string[]) => actions.filter((_x,i)=>i%2===0).map(x=>x.replace(/^move:([a-h][1-8]):([a-h][1-8])$/,'$1$2'));
export function liveParams(season:string, intent:Intent) {
  return {
    p_season:season,p_request:intent.request,p_action:intent.action.kind,
    p_banner:'banner' in intent.action ? intent.action.banner : null,
    p_target:'id' in intent.action ? intent.action.id : null,
    p_moves:intent.action.kind==='solve' ? intent.action.moves : null,
  };
}
function asState(value:unknown): LiveState|null {
  if (!value || typeof value!=='object') return null;
  const v=value as Partial<LiveState>;
  if(typeof v.id!=='string'||v.version!=='sm-v1'||!v.phase||!['preview','upcoming','earning','spend','closed'].includes(v.phase)
    || typeof v.signedIn!=='boolean'||typeof v.today!=='string'||typeof v.goal!=='number'||typeof v.hardPull!=='number'||typeof v.softStart!=='number'
    ||!Array.isArray(v.solved)||!Array.isArray(v.checkins)||!Array.isArray(v.calendar)
    ||!Array.isArray(v.online)||!Array.isArray(v.inventory)||!Array.isArray(v.shop)||!Array.isArray(v.frames)||!Array.isArray(v.chestOdds)
    ||!v.wallet||(['sun','moon'] as const).some(k=>!v.wallet?.[k]||!Array.isArray(v.wallet[k].odds))) return null;
  return v as LiveState;
}
function pendingKey(id:string,season:string) { return 'wc-sm-v1:pending:'+id+':'+season; }
function readIntent(key:string):Intent|null {
  try {
    const x=JSON.parse(sessionStorage.getItem(key)??'null');
    return x && typeof x.request==='string' && x.action?x:null;
  } catch { return null; }
}
function saveIntent(key:string,x:Intent|null) {
  try { if(x) sessionStorage.setItem(key,JSON.stringify(x)); else sessionStorage.removeItem(key); } catch { /* in-memory retry remains available */ }
}

export function useSunMoonLive(client:SupabaseClient|null|undefined,user:string|null|undefined,show:boolean) {
  const enabled = show && sunMoonAccountEventConfigured;
  const [current,setCurrent]=useState<{owner:typeof user;data:LiveState}|null>(null);
  const [intent,setIntent]=useState<Intent|null>(null);
  const [pending,setPending]=useState(false);
  const [outcome,setOutcome]=useState<Outcome|null>(null);
  const context=useRef({client,user,enabled});
  context.current={client,user,enabled};
  const sequence=useRef(0);
  const busy=useRef(false);
  const live=current?.owner===user ? current?.data??null : null;
  const reload=useCallback(async() => {
    if (!client||!enabled||user===undefined||busy.current) return;
    const nonce=++sequence.current;
    try {
      const {data,error}=await client.rpc('sun_moon_progress', undefined, {get:true});
      if(nonce!==sequence.current||context.current.client!==client||context.current.user!==user||!context.current.enabled) return;
      const result=!error ? asState(data) : null;
      if(result && result.signedIn===(user!==null)) setCurrent({owner:user,data:result});
    } catch { /* old deployments/temporary failures remain unavailable or keep the last confirmed snapshot */ }
  },[client,user,enabled]);
  useEffect(()=>{
    sequence.current++;
    busy.current=false;
    setCurrent(null);setPending(false);setIntent(null);setOutcome(null);
    void reload();
    if(!enabled||!client) return;
    const poll=window.setInterval(()=>void reload(),30_000);
    const focus=()=>void reload();
    window.addEventListener('focus',focus);
    return ()=>{ clearInterval(poll);window.removeEventListener('focus',focus);sequence.current++; };
  },[reload,enabled,client]);
  useEffect(()=>{
    if(user&&live?.id) {
      const restored=readIntent(pendingKey(user,live.id));
      setIntent(restored);
      if (restored) setOutcome({ok:false,code:'retry'});
    }
  },[user,live?.id]);

  async function send(action?:LiveAction):Promise<Outcome|null> {
    if(!enabled||!live||!client||!user||busy.current||!live.signedIn) return null;
    const key=pendingKey(user,live.id);
    const old=intent??readIntent(key);
    if(old&&action) return null; // uncertain receipt: reconcile the same request before another debit
    const next=old??(action ? {request:crypto.randomUUID(),action} : null);
    if(!next) return null;
    saveIntent(key,next);setIntent(next);
    busy.current=true;setPending(true);sequence.current++;
    const stillMine=()=>context.current.user===user&&context.current.client===client&&context.current.enabled;
    try {
      const {data,error}=await client.rpc('sun_moon_action',liveParams(live.id,next));
      if(error||!data||typeof data.ok!=='boolean'||typeof data.code!=='string') throw Error('unconfirmed action');
      saveIntent(key,null);
      if(!stillMine()) return null;
      const result=data as Outcome;
      const nextState=asState(result.state);
      if(nextState&&nextState.signedIn&&nextState.id===live.id) setCurrent({owner:user,data:nextState});
      setIntent(null);setOutcome(result);
      return result;
    } catch {
      if(stillMine()) setOutcome({ok:false,code:'retry'});
      return null;
    } finally {
      if(stillMine()) { busy.current=false;setPending(false); }
    }
  }
  return {live,intent,pending,outcome,send,reload};
}
export type LiveController=ReturnType<typeof useSunMoonLive>;
