import { fileOf, rankOf, step, nameOf, type WeirdState } from '../board';
import { nextInt, pickSquares } from './rng';

export type GatePair = readonly [number,number];
export type PortalLab = {
  seed:number; rng:number; ply:number; left:number; pairs:readonly GatePair[];
  pending?:true; mirrored?:true; hold?:string;
};
export type PortalEvent = {type:'labPortal';effect:'opened'|'expired'|'arrived'|'lost'|'hold';entry?:string;exit?:string;to?:string;piece?:string};
export const gateCount=(ply:number)=>ply>=80?6:ply>=45?4:2;
export const flipRank=(sq:number)=>(7-rankOf(sq))*8+fileOf(sq);
export function seedPairs(seed:number,ply:number):{pairs:GatePair[];rng:number}{
  const [s,rng]=pickSquares(seed,gateCount(ply),new Set());
  return {pairs:s.reduce<GatePair[]>((v,k,i)=>i%2?v:[...v,[k,s[i+1]]],[]),rng};
}
export function landingPool(board:WeirdState['board'],wx:PortalLab,exit:number):number[]{
  const reserved=new Set(wx.pairs.flatMap(p=>[...p]));
  const pool:number[]=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(!dx&&!dy)continue;
    const s=step(exit,dx,wx.mirrored?-dy:dy);
    if(s>=0&&!board[s]&&!reserved.has(s))pool.push(s);
  }
  return pool;
}
// Pure projection: legal-move enumeration and replay do not consume RNG on the live state.
// Lab fixtures have neither cards nor other weather enabled; their ordering is not specified.
export function resolvePortal(before:WeirdState, after:Omit<WeirdState,'seen'>,
  wx:PortalLab):{state:Omit<WeirdState,'seen'>; events:PortalEvent[]} {
  const events:PortalEvent[]=[], ply=wx.ply+1;
  if(wx.hold || (!wx.pending&&wx.left===0))return {state:{...after,labPortal:{...wx,ply}},events};
  const pairs=wx.pairs;
  const touched=pairs.flatMap(([a,b])=>[[a,b],[b,a]]).filter(([sq])=>{
    const p=after.board[sq];
    return p && p.type!=='k' && (wx.pending || before.board[sq]?.id!==p.id);
  });
  let board=[...after.board],castling={...after.castling},rng=wx.rng,ep=after.ep,halfmove=after.halfmove;
  // Không tự chọn ưu tiên của hai quân cùng bị kéo ngay khi mở cổng.
  if(touched.length>1)return {state:{...after,labPortal:{...wx,ply,hold:'Nhiều quân kích hoạt cùng lúc: chờ chốt thứ tự.'}},events:[{type:'labPortal',effect:'hold'}]};
  if(wx.pending)events.push({type:'labPortal',effect:'opened'});
  for(const [entry,exit] of touched){
    const p=board[entry]!,pool=landingPool(board,wx,exit);let to:number|undefined;
    if(pool.length){const [i,next]=nextInt(rng,0,pool.length-1);rng=next;to=pool[i];}
    board[entry]=null;
    if(to!==undefined)board[to]={...p,moved:true};else halfmove=0;
    const home={a1:'wq',h1:'wk',a8:'bq',h8:'bk'} as const;
    const right=home[nameOf(entry) as keyof typeof home];if(right&&p.type==='r')castling[right]=false;
    if(ep!==null && p.type==='p' && Math.abs(entry-ep)===8)ep=null;
    events.push({type:'labPortal',effect:to===undefined?'lost':'arrived',entry:nameOf(entry),exit:nameOf(exit),to:to===undefined?undefined:nameOf(to),piece:p.id});
  }
  const left=wx.pending?10:wx.left-1;
  if(left===0)events.push({type:'labPortal',effect:'expired'});
  return {state:{...after,board,castling,ep,halfmove,labPortal:{...wx,rng,ply,left,pending:undefined,pairs:left?pairs:[]}},events};
}
