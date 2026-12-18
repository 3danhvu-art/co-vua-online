'use strict';
// Pinned DB34 local harness, disposable PG only.
const assert=require('node:assert/strict'),{randomUUID,createHash}=require('node:crypto');
const {readFileSync}=require('node:fs'),{join,isAbsolute}=require('node:path');
const dir=process.env.DB34_QA_DIR??join(__dirname,'db34');
assert.ok(isAbsolute(dir));
const {freshDatabase,migrations}=require(join(dir,'supabase/tests/gate01.cjs'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const manifest=readFileSync(join(__dirname,'db34.sha256'));
assert.equal(sha(manifest),'d7f54317558033444de48ab5159c1b6139c0bf1b8b80c7766bea69935fd6ea76');
const pins=manifest.toString().trim().split('\n');assert.equal(pins.length,34);assert.equal(migrations.length,34);
for(const [i,pin] of pins.entries()){
 const [hash,rel]=pin.split(/\s+/);
 assert.equal(rel,'supabase/migrations/'+migrations[i]);
 assert.equal(sha(readFileSync(join(dir,rel))),hash);
}
assert.equal(readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(s=>s.includes(':')).map(s=>s.split(':')[0].trim()).join(','),'lo');
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
const id=()=>randomUUID();
const rows=async(c,s,p=[]) => (await c.query(s,p)).rows;
const val=async(c,s,p=[]) => (await rows(c,s,p))[0]?.v;
async function actor(f,uid,role='authenticated'){
 assert.ok(['anon','authenticated'].includes(role));
 const c=await f.connect();
 await c.query('set role '+role);
 if(uid)await c.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:uid,role})]);
 return c;
}
const moves='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
const storeGame=async(c,g,a,b,time)=>(await rows(c,
 "select game_id from public.record_game_durable($1,$2,$3,$4,null,'agreement',true,null,'not_configured',0,0,-1,false,$5)",[g,a,b,moves,time]))[0];
const fund=(c,u,d)=>val(c,"select public.wp_apply($1,$2,'admin','d2-fixture') v",[u,d]);
const diag=(t,x)=>t.diagnostic('D2_EVIDENCE '+JSON.stringify(x));
async function assertRuntime(c){
 assert.equal(await val(c,"select current_setting('server_version_num') v"),'170012');
 for(const k of ['fsync','synchronous_commit','full_page_writes'])assert.equal(await val(c,'select current_setting($1) v',[k]),'on');
}
module.exports={assert,freshDatabase,id,rows,val,actor,storeGame,fund,assertRuntime,diag};
