'use strict';
// Sanitized native PostgreSQL fixture utilities; no external services or live state.
const assert=require('node:assert/strict'),{randomUUID,createHash}=require('node:crypto');
const {readFileSync}=require('node:fs'),{join,isAbsolute}=require('node:path');
const root=process.env.DB34_QA_DIR??join(__dirname,'db34');
assert.ok(isAbsolute(root));
const {freshDatabase,migrations}=require(join(root,'supabase/tests/gate01.cjs'));
const read=n=>readFileSync(join(root,'supabase/migrations',migrations[n-1]));
const sha=b=>createHash('sha256').update(b).digest('hex');
const manifest=readFileSync(join(__dirname,'db34.sha256'));
assert.equal(sha(manifest),'d7f54317558033444de48ab5159c1b6139c0bf1b8b80c7766bea69935fd6ea76');
const lines=manifest.toString().trim().split('\n');
assert.equal(lines.length,34);assert.equal(migrations.length,34);
for(const [i,l] of lines.entries()){
 const [digest,path]=l.split(/\s+/);assert.equal(path,'supabase/migrations/'+migrations[i]);assert.equal(sha(read(i+1)),digest);
}
assert.equal(readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(s=>s.includes(':')).map(s=>s.split(':')[0].trim()).join(','),'lo');
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
const id=()=>randomUUID();
const rows=async(c,s,p=[]) => (await c.query(s,p)).rows;
const one=async(c,s,p=[]) => (await rows(c,s,p))[0];
const val=async(c,s,p=[]) => (await one(c,s,p))?.v;
const rpc=(c,n,a=[])=>val(c,'select public.'+n+'('+a.map((_,i)=>'$'+(i+1)).join(',')+') v',a);
async function actor(f,uid,role='authenticated'){
 assert.ok(['anon','authenticated','service_role'].includes(role));
 const c=await f.connect();await c.query('set role '+role);if(uid)await setUid(c,uid,role);return c;
}
const setUid=(c,uid,role='authenticated')=>c.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:uid,role})]);
const SAN='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
const REVIEW=Object.freeze({status:'reviewed',positions:14,topMoveMatchRate:0.1,avgCpLoss:8,suspicious:false});
const storeGame=(c,g,a,b,time='5+3')=>one(c,"select * from public.record_game_durable($1,$2,$3,$4,null,'agreement',true,null,'not_configured',0,0,-1,false,$5)",[g,a,b,SAN,time]);
const claim=(c)=>one(c,'select * from public.claim_engine_review()');
const settle=(c,g,l)=>rpc(c,'complete_engine_review',[g,l,REVIEW]);
const game=(c,g)=>one(c,"select id,white_id,black_id,moves,winner,reason,rated,integrity_reason,time_control,white_before,white_after,black_before,black_after,engine_status,engine_positions,engine_review_lease_id,settlement_status,settlement_version from public.games where id=$1",[g]);
const fund=(c,uid,amount)=>rpc(c,'wp_apply',[uid,amount,'admin','overnight-synthetic-fund']);
const rating=(c,uid)=>val(c,'select rating v from public.profiles where id=$1',[uid]);
const policy=(c,mode)=>rpc(c,'set_shop_purchase_mode',[mode]);
const quote=(c,uid,k,item)=>rpc(c,'get_shop_quote',[k,item,uid]);
const buy=(c,u,q,r)=>rpc(c,'checkout_shop_quote_v2',[q,r,u]);
const resolve=(c,u,r)=>rpc(c,'resolve_shop_pending',[r,u]);
const lookup=(c,r)=>rpc(c,'get_shop_checkout_receipt',[r]);
const oldChest=(c,r)=>rpc(c,'open_chest',['chest:common',r]);
const oldBuy=(c,u,q,r)=>rpc(c,'checkout_shop_quote',[q,r,u]);
const cancelled=r=>({status:'cancelled',requestId:r});
const unknown={status:'unknown'};
const diag=(t,x)=>t.diagnostic('EVIDENCE '+JSON.stringify(x));
async function assertRuntime(c){
 assert.equal(await val(c,"select current_setting('server_version_num') v"),'170012');
 for(const k of ['fsync','synchronous_commit','full_page_writes'])assert.equal(await val(c,'select current_setting($1) v',[k]),'on');
}
async function economy(c,u,n=34){
 const e={balance:await val(c,'select balance v from public.wallets where user_id=$1',[u]),elo:await rating(c,u),
  ledger:await rows(c,'select reason,delta,balance_after,ref from public.wpoint_ledger where user_id=$1 order by id',[u]),
  skins:await rows(c,'select skin_id,source from public.user_skins where user_id=$1 order by skin_id',[u]),
  items:n>=29?await rows(c,'select item_id,source from public.user_items where user_id=$1 order by item_id',[u]):[],
  chest:n>=31?await rows(c,'select request_id,chest_id,skin_id,prize,items,debit,refund,balance_after from shop_receipts_private.chest_receipts where owner_id=$1 order by request_id',[u]):[],
  checkout:n>=32?await rows(c,'select request_id,kind,item_id,outcome from shop_quote_private.checkouts where owner_id=$1 order by request_id',[u]):[],
  cancels:n>=33?await rows(c,'select request_id,cancelled_at from shop_pending_private.cancelled_intents where owner_id=$1 order by request_id',[u]):[],
 };
 assert.equal(e.balance,e.ledger.reduce((sum,r)=>{const x=sum+r.delta;assert.equal(x,r.balance_after);return x;},0));
 return e;
}
async function shelf(c,k){
 // Synthetic catalogue visibility, not a change to price, odds or policy.
 await c.query("update public.skins set active=true where source='shop'; update public.shop_items i set active=true from public.skins s where s.id=i.skin_id and s.source='shop' and i.kind in ('skin_part','avatar','avatar_frame')");
 if(k==='bundle')await c.query("update public.skins set active=(id='minimalist') where source='shop'");
 if(k==='chest')await c.query("update public.shop_items set in_rotation=(id='chest:common')");
 if(k==='item')await c.query("update public.shop_items set in_rotation=(id='avatar:minimal-king')");
}
async function verifyGameOwner(ctx,g,u,v,time,settled){
 const row=await game(ctx,g);
 assert.deepEqual([row.id,row.white_id,row.black_id,row.moves,row.winner,row.reason,row.time_control],
  [g,u,v,SAN,null,'agreement',time]);
 assert.equal(row.settlement_status,settled?'confirmed':'pending');
 assert.equal(row.engine_status,settled?'reviewed':'pending');assert.equal(row.rated,settled);
 return row;
}
module.exports={assert,root,migrations,read,sha,freshDatabase,id,rows,one,val,rpc,actor,setUid,SAN,REVIEW,storeGame,claim,settle,game,fund,rating,policy,quote,buy,resolve,lookup,oldChest,oldBuy,cancelled,unknown,diag,assertRuntime,economy,shelf,verifyGameOwner};
