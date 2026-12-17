'use strict';
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createServer}=require('node:http');
const {randomUUID}=require('node:crypto');
const {readFileSync,writeFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {chromium}=require(process.env.QA_PLAYWRIGHT);
const serve=require(process.env.QA_STATIC);
const {test}=require('node:test');
const SITE='http://127.0.0.1:43961',API='http://127.0.0.1:43962';
const USER='10201020-1234-4789-8123-111111111111', USER_B='10201020-1234-4789-8123-222222222222';
const SKIN='sakura-blossom', PARTS=['background','board','pieces','frame'];
const A='avatar:sakura-king', B='frame:sakura', CHEST='chest:common';
const money=n=>new Intl.NumberFormat('en-US').format(n);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const profile={display_name:'Synthetic QA',rating:1200,equipped_skin:'default',avatar:'auto',frame:'none',wallpaper:'none'};
async function wait(predicate,label,ms=8000){
 for(let end=Date.now()+ms;Date.now()<end;){if(await predicate())return;await delay(25);}
 throw Error('missing expected behavior '+label);
}
function mock(mode, resolverBehavior='normal') {
 const state={mode,resolverBehavior,resolveCalls:[],resolverTabs:[],lookupCalls:[],canceled:new Set(),queuedLate:new Map(),genericReceipts:new Map(),reveal:false,lateBlocked:0,revision:0,price:32000,items:PARTS.map(x=>SKIN+':'+x),extras:[A],active:true,expiry:new Set(),
  pool:[SKIN,'pet-board'],grantableParts:[SKIN+':frame','pet-board:frame'],ownedParts:[],duplicateRefundWp:1750,chestReceipts:new Map(),dropChest:false,quotes:new Map(),debits:0,credits:0,balance:60000,owned:[],ledger:[],writes:[],reads:[],legacyWrites:[]};
 const authUser={id:USER,email:'synthetic@local.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}};
 const mutate=(values)=>Object.assign(state,{revision:state.revision+1},values);
 function deliverLate(id){
   const queued=state.queuedLate.get(id);
   assert.ok(queued);
   state.queuedLate.delete(id);
   if(state.canceled.has(id)){state.lateBlocked++;return;}
   // The fixture would ordinarily settle a queued operation; do not run an original HTTP request again.
   throw Error('Fixture cannot validate a missing terminal fence');
 }
 const credit=(amount)=>{state.credits++;state.balance+=amount;state.ledger.push({id:state.ledger.length+1,delta:amount,balance_after:state.balance,reason:'game_result',ref:'qa-ranked-credit',created_at:new Date().toISOString()});};
 const json=(r,code,body)=>r.writeHead(code,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(body));
 function shelf() {
   const stamp=new Date(Date.now()+3600000).toISOString();
   const bundle={slot:0,skinId:SKIN,rarity:'rare',endsAt:stamp,fullPrice:40000,price:state.price,missing:Math.max(1,state.items.length),parts:PARTS.map((part,i)=>({id:SKIN+':'+part,part,price:[12000,10000,14000,4000][i],owned:!state.items.includes(SKIN+':'+part)})),extras:[A,B].map(id=>({id,kind:id===A?'avatar':'avatar_frame',value:id.split(':')[1],owned:!state.extras.includes(id)}))};
   return {now:new Date().toISOString(),discount:.2,bundles:state.active?[bundle]:[],bundlesEndAt:stamp,
      singles:[{slot:0,id:SKIN+':board',kind:'skin_part',skinId:SKIN,part:'board',value:'board',rarity:'rare',price:10000,placeholder:false,owned:false},{slot:1,id:CHEST,kind:'chest',skinId:null,part:null,value:'common',rarity:'common',price:5000,placeholder:false,owned:false}],singlesEndAt:stamp,chests:[]};
 }
 function newQuote(args){
   const item=args.p_kind==='item', chest=args.p_kind==='chest', price=chest?5000:item?10000:state.price;
   return {quoteId:randomUUID(),kind:args.p_kind,itemId:args.p_item_id,price,
     items:chest?[]:item?[args.p_item_id]:state.items.slice(),extras:chest||item?[]:state.extras.slice(),discountBps:chest||item?null:2000,
     expiresAt:new Date(Date.now()+90000).toISOString(),
     terms:chest?{chest:'common',odds:{frame:.69,board:.28,pieces:.021,set:.009},duplicateRefundBps:3500,duplicateRefundWp:state.duplicateRefundWp,pool:state.pool.slice(),grantableParts:state.grantableParts.slice(),ownedParts:state.ownedParts.slice()}:item?{itemKind:'skin_part',rarity:'rare'}:{rarity:'rare',fullPrice:40000}};
 }
 async function handler(req,resp){
   resp.setHeader('Access-Control-Allow-Origin',SITE);
   resp.setHeader('Access-Control-Allow-Headers','authorization,apikey,x-client-info,content-type,accept,content-profile,prefer,x-supabase-api-version,x-qa-tab');
   resp.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
   if(req.method==='OPTIONS')return resp.writeHead(204).end();
   const path=new URL(req.url,API).pathname, accountB=req.headers.authorization==='Bearer '+USER_B, authorized=req.headers.authorization==='Bearer '+USER||accountB;
   if(path.startsWith('/socket.io/'))return resp.writeHead(404).end();
   if(path==='/auth/v1/user')return json(resp,authorized?200:401,authorized?(accountB?{...authUser,id:USER_B}:authUser):{message:'Unknown synthetic session'});
   if(!authorized)return json(resp,401,{code:'fixture_only'});
   if(path==='/rest/v1/wallets')return json(resp,200,[{balance:accountB?60000:state.balance}]);
   if(path==='/rest/v1/profiles')return json(resp,200,[{...profile,id:accountB?USER_B:USER}]);
   if(path==='/rest/v1/user_items')return json(resp,200,state.owned.map(item_id=>({item_id})));
   if(path==='/rest/v1/wpoint_ledger')return json(resp,200,state.ledger.slice().reverse());
   const rpc=/^\/rest\/v1\/rpc\/([^/]+)$/.exec(path);
   if(!rpc)return json(resp,200,[]);
   const chunks=[];for await(const s of req)chunks.push(s);
   const op=rpc[1], args=JSON.parse(Buffer.concat(chunks).toString()||'{}');
   if(op==='get_shop')return json(resp,200,shelf());
   if(op==='inbox_summary')return json(resp,200,[{friend_requests:0,match_invites:0,unread_messages:0}]);
   if(op==='get_shop_checkout_receipt'||op==='get_chest_receipt'){
      state.lookupCalls.push({op,requestId:args.p_request_id,accountB});
      if(accountB)return json(resp,200,{status:'unknown'});
      if(state.canceled.has(args.p_request_id))return json(resp,200,{status:'cancelled',requestId:args.p_request_id});
      const observed=state.chestReceipts.get(args.p_request_id)||state.genericReceipts.get(args.p_request_id);
      return json(resp,200,(state.reveal&&observed)||{status:'unknown'});
   }
   if(op==='resolve_shop_pending'){
      assert.equal(args.p_expected_owner,USER);
      state.resolveCalls.push(args.p_request_id);
      state.resolverTabs.push(req.headers['x-qa-tab']==='watcher'?'watcher':'primary');
      if(state.resolverBehavior==='unsupported')return json(resp,404,{code:'PGRST202',message:'Fixture does not expose resolver'});
      if(state.resolverBehavior==='unknown')return json(resp,200,{status:'unknown'});
      if(state.resolverBehavior==='mismatched')return json(resp,200,{status:'cancelled',requestId:randomUUID()});
      const rec=state.chestReceipts.get(args.p_request_id)||state.genericReceipts.get(args.p_request_id);
      if(rec){state.reveal=true;return json(resp,200,rec);}
      state.canceled.add(args.p_request_id);
      if(state.resolverBehavior==='lost'&&state.resolveCalls.length===1){
        await delay(350);
        return json(resp,503,{code:'fixture_incomplete',message:'No usable mock resolver response'});
      }
      return json(resp,200,{status:'cancelled',requestId:args.p_request_id});
   }
   if(op==='get_shop_quote'){
     assert.equal(args.p_expected_owner,USER);
     assert.ok(['bundle','item','chest'].includes(args.p_kind));
     assert.ok(typeof args.p_item_id==='string');
     if(!state.active){state.reads.push({status:'unavailable'});return json(resp,200,{status:'unavailable'});}
     const quote=newQuote(args);state.reads.push({status:'quoted',quote});
     state.quotes.set(quote.quoteId,{revision:state.revision,quote});
     return json(resp,200,{status:'quoted',quote,serverNow:new Date().toISOString()});
   }
   if(op==='checkout_shop_quote'){
     assert.equal(args.p_expected_owner,USER);
     assert.match(args.p_request_id,/^[a-f0-9-]{36}$/i); assert.equal(args.p_request_id,args.p_quote_id);
     const active=state.quotes.get(args.p_quote_id);
     const event={requestId:args.p_request_id,quoteId:args.p_quote_id,fixtureStatus:'pending'};
     state.writes.push(event);
     function finish(status,receipt){
       event.fixtureStatus=status;
       return json(resp,200,receipt?{status,receipt}:{status});
     }
     if(!active || !state.active)return finish('unavailable');
     if(state.expiry.has(args.p_quote_id))return finish('quote_expired');
     if(active.revision!==state.revision)return finish('quote_changed');
     if(state.writes.slice(0,-1).some(w=>w.fixtureStatus==='committed'&&w.requestId===event.requestId)){
       const result=state.writes.find(w=>w.requestId===event.requestId&&w.fixtureStatus==='committed');
       return finish('committed',result.receipt);
     }
     const q=active.quote;
     if(state.canceled.has(event.requestId))return finish('cancelled');
     if(state.mode==='undelivered'||state.mode==='reject-hidden'){
       event.fixtureStatus='unknown';
       if(state.mode==='undelivered')state.queuedLate.set(event.requestId,q);
       return json(resp,503,{code:'fixture_no_response',message:'No usable mock checkout response'});
     }
     state.debits++;state.balance-=q.price;state.owned.push(...q.items,...q.extras);
     state.ledger.push({id:state.ledger.length+1,delta:-q.price,balance_after:state.balance,reason:'purchase',ref:'qa-purchase',created_at:new Date().toISOString()});
     if(q.kind==='chest'){
       const winningItem=q.terms.grantableParts[0], winner=winningItem.split(':')[0], grants=[winningItem];state.owned.push(...grants);
       const result={requestId:event.requestId,chestId:q.itemId,chest:'common',skinId:winner,prize:'frame',items:grants,debit:q.price,refund:0,balanceAfter:state.balance};
       event.receipt=result;
       state.chestReceipts.set(event.requestId,{status:'committed',receipt:result});
       if(state.mode==='committed-hidden'){event.fixtureStatus='committed';return json(resp,503,{code:'fixture_no_response',message:'synthetic outcome unavailable'});}
       return finish('committed',result);
     }
     const result={requestId:event.requestId,kind:q.kind,itemId:q.itemId,debit:q.price,items:[...q.items,...q.extras],balanceAfter:state.balance};
     event.receipt=result;
     state.genericReceipts.set(event.requestId,{status:'committed',receipt:result});
     if(state.mode==='committed-hidden'){
       event.fixtureStatus='committed';return json(resp,503,{code:'fixture_no_response',message:'No usable mock checkout response'});
     }
     mutate({active:false}); // no additional bundle found after successfully granting its items.
     await delay(180); // hold the mock response briefly through ordinary duplicate clicks.
     return finish('committed',result);
   }
   if(['buy_bundle','buy_shop_item','open_chest','open_chest_with_receipt'].includes(op)){
     state.legacyWrites.push(op); return json(resp,400,{code:'fixture_only'});
   }
   return json(resp,200,null);
 }
 return {state,handler,mutate,credit,deliverLate};
}
async function listen(port,h){
 const server=createServer((q,r)=>Promise.resolve(h(q,r)).catch(()=>{if(!r.headersSent)r.writeHead(500);r.end();}));
 server.listen(port,'127.0.0.1');await once(server,'listening');return server;
}
async function seed(p,owner=USER){
 await p.goto(SITE+'/__qa_blank');
 await p.evaluate(id=>{
  localStorage.setItem('wc-locale','en-US');localStorage.setItem('wc:tour:account:'+id,'1');
  localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:id,refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id,email:'synthetic@local.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}}}));
 },owner);
}
const bal=p=>p.locator('.wcsv-balance b').first();
const bundle=p=>p.getByRole('article',{name:/sakura|cherry blossom|anh đào/i}).getByRole('button',{name:/buy (the )?(full |whole )?(bundle|set)|mua cả bộ/i});
const dialog=p=>p.getByRole('dialog').filter({has:p.getByRole('button',{name:/^buy$|^mua$/i})});
const confirm=p=>dialog(p).getByRole('button',{name:/^buy$|^mua$/i});
const qwarn=p=>dialog(p).getByText(/terms (have )?changed|quote (has )?expired|quote unavailable|item (is )?(no longer )?available|no longer for sale|điều khoản mua|báo giá đã hết hạn|không còn/i).first();
async function shop(p){await p.goto(SITE+'/shop',{waitUntil:'domcontentloaded'});await wait(async()=>await bal(p).textContent().catch(()=>null)===money(60000),'initial wallet');}
async function quoted(p,f,atLeast=1){
 await wait(()=>f.state.reads.length>=atLeast,'quote RPC read');
 await wait(()=>confirm(p).isEnabled().catch(()=>false),'confirmation active for canonical quote');
}
async function begin(p,f){await bundle(p).first().click({timeout:10000});await quoted(p,f);}
function noDebit(f){assert.equal(f.state.debits,0);assert.equal(f.state.balance,60000);assert.equal(f.state.owned.length,0);assert.deepEqual(f.state.legacyWrites,[]);}
function evidence(f){return {quoteReads:f.state.reads.length,checkoutAttempts:f.state.writes.map(w=>w.fixtureStatus),debits:f.state.debits,
  balance:f.state.balance,grantedItems:f.state.owned.length,ledgerDeltas:f.state.ledger.map(row=>row.delta),legacyWrites:f.state.legacyWrites.length};}
const byName=(p,name)=>p.getByRole('button',{name});
const pendingButton=/^end wait(?:ing)?$|^resolve pending$|^kết thúc chờ$/i;
const donePattern=/no wpoint (was |were )?(deducted|charged)|not charged|không bị trừ wpoint/i;
const waitPattern=/checking this (chest opening|purchase)|đang đối soát/i;
const uncertainPattern=/could not confirm|not (been |yet )?confirmed|chưa xác nhận/i;
const codeArea=(p,kind)=>p.getByRole('region',{name:kind==='chest'?'Chest receipt':'Purchase receipt',exact:true});
const cancelControl=(p,kind)=>byName(codeArea(p,kind),pendingButton);
const checkControl=(p,kind)=>byName(codeArea(p,kind),/check again|kiểm tra lại/i);
const chestCard=p=>p.getByRole('article',{name:'Common chest',exact:true}).getByRole('button',{name:/^open/i});
async function attempt(p,fixture,kind){
  if(kind==='chest'){
    await chestCard(p).click({timeout:8000});
    const submit=p.getByRole('dialog',{name:/open common chest/i}).getByRole('button',{name:'Open',exact:true});
    await wait(()=>submit.isEnabled().catch(()=>false),'quoted chest');await submit.click({timeout:5000});
  }else{await begin(p,fixture);await confirm(p).click({timeout:5000});}
  await codeArea(p,kind).getByText(waitPattern).waitFor({timeout:8000});
}
async function resolvePending(p,fixture,kind){
  const before=fixture.state.resolveCalls.length;
  await cancelControl(p,kind).click({timeout:8000});
  const modal=p.getByRole('dialog').filter({hasText:/end wait|resolve|kết thúc chờ/i});
  await modal.waitFor({timeout:7000});
  assert.equal(fixture.state.resolveCalls.length,before);
  await byName(modal,/confirm end wait|end wait(?:ing)?|xác nhận kết thúc chờ/i).click({timeout:8000});
  await wait(()=>fixture.state.resolveCalls.length===before+1,'exact one explicit resolver call');
}
async function ordinaryRead(p,fixture,kind){
  const before=[fixture.state.resolveCalls.length,fixture.state.writes.length,fixture.state.lookupCalls.length];
  await checkControl(p,kind).click({timeout:8000});
  await wait(()=>fixture.state.lookupCalls.length>before[2],'receipt look-up');
  assert.deepEqual([fixture.state.resolveCalls.length,fixture.state.writes.length],before.slice(0,2));
}
const rows=[];
test('H04 resolution on patched Shop, actual Chromium and loopback mock',{timeout:120000},async t=>{
 const ifaces=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(x=>x.split(':')[0].trim());
 assert.deepEqual(ifaces,['lo']);assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 let fixture;
 const site=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>QA setup</title>'):serve(q,r,{public:resolve(process.env.QA_WEB_DIST),rewrites:[{source:'**',destination:'/index.html'}]}));
 const api=await listen(43962,(q,r)=>fixture.handler(q,r));
 t.after(()=>{site.close();site.closeAllConnections();api.close();api.closeAllConnections();});
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 t.after(()=>browser.close());
 let c,p;
 async function session(){
   c=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
   await c.route('**/*',route=>{let o;try{o=new URL(route.request().url()).origin;}catch{}return o===SITE||o===API?route.continue():route.abort();});
   p=await c.newPage();await seed(p);await shop(p);
 }
 try{
  for(const [kind,mode,resolver] of [['bundle','undelivered','normal'],['chest','undelivered','lost'],['chest','committed-hidden','normal'],['bundle','committed-hidden','normal'],['bundle','reject-hidden','unsupported'],['bundle','reject-hidden','unknown'],['chest','reject-hidden','mismatched']]){
   fixture=mock(mode,resolver);await session();await attempt(p,fixture,kind);
   assert.equal(fixture.state.writes.length,1);assert.equal(fixture.state.resolveCalls.length,0);
   const id=fixture.state.writes[0].requestId;
   assert.ok(await bundle(p).first().isDisabled());
   assert.ok(await chestCard(p).isDisabled());
   await ordinaryRead(p,fixture,kind);
   let watch;
   if(mode==='undelivered'&&resolver==='lost'){
     watch=await c.newPage();await watch.setExtraHTTPHeaders({'x-qa-tab':'watcher'});await watch.goto(SITE+'/shop',{waitUntil:'domcontentloaded'});
     await codeArea(watch,kind).getByText(waitPattern).waitFor({timeout:8000});
     assert.equal(fixture.state.resolveCalls.length,0);assert.equal(fixture.state.writes.length,1);
   }
   if(watch){
     await Promise.all([cancelControl(p,kind).click({timeout:7000}),cancelControl(watch,kind).click({timeout:7000})]);
     const conf=z=>z.getByRole('dialog',{name:'End waiting for this purchase?',exact:true}).getByRole('button',{name:'Confirm end waiting',exact:true});
     await Promise.all([conf(p).waitFor({timeout:7000}),conf(watch).waitFor({timeout:7000})]);
     assert.equal(fixture.state.resolveCalls.length,0);
     await Promise.allSettled([conf(p).click({timeout:1500}),conf(watch).click({timeout:1500})]);
     await wait(()=>fixture.state.resolveCalls.length===1,'one admitted resolver in two tabs');
   }else await resolvePending(p,fixture,kind);
   assert.equal(fixture.state.resolveCalls[0],id);
   assert.equal(fixture.state.writes.length,1);
   if(resolver==='normal'&&mode==='undelivered'){
     await p.getByText(donePattern).first().waitFor({timeout:8000});
     fixture.deliverLate(id);noDebit(fixture);
     assert.equal(fixture.state.lateBlocked,1);
     fixture.state.mode='normal';
     await begin(p,fixture);await confirm(p).click({timeout:6000});
     await wait(()=>fixture.state.debits===1&&fixture.state.writes[1]?.fixtureStatus==='committed','manual new valid purchase');
     assert.notEqual(fixture.state.writes[1].requestId,id);
     rows.push({id:'H04-terminal-before-late-bundle',newExplicitIntentDistinct:true,lateFixtureWriteBlocked:true,...evidence(fixture)});
   }else if(resolver==='lost'){
     const losingResponsePage=fixture.state.resolverTabs[0]==='watcher'?watch:p;
     await codeArea(losingResponsePage,kind).getByText(uncertainPattern).first().waitFor({timeout:8000});
     assert.equal(await losingResponsePage.getByText(donePattern).count(),0);
     assert.equal(fixture.state.resolveCalls.length,1);
     noDebit(fixture);
     await losingResponsePage.reload();
     await losingResponsePage.getByText(donePattern).first().waitFor({timeout:10000});
     fixture.deliverLate(id);noDebit(fixture);
     assert.equal(fixture.state.resolveCalls.length,1);assert.equal(fixture.state.writes.length,1);
     await watch.reload();await watch.getByText(donePattern).first().waitFor({timeout:8000});
     assert.equal(fixture.state.resolveCalls.length,1);assert.equal(fixture.state.writes.length,1);
     rows.push({id:'H04-chest-terminal-response-unusable-reload',oneExplicitResolver:true,readRecoversTerminal:true,twoConfirmViewsOneResolver:true,secondTabReloadReadOnly:true,lateFixtureWriteBlocked:true,...evidence(fixture)});
   }else if(mode==='committed-hidden'){
     const needle=kind==='chest'?/you got|received/i:/wpoint amount|charged|bought|purchase/i;
     await codeArea(p,kind).getByText(needle).first().waitFor({timeout:8000});
     assert.equal(await p.getByText(donePattern).count(),0);
     assert.equal(fixture.state.debits,1);assert.equal(fixture.state.canceled.size,0);
     assert.equal(fixture.state.legacyWrites.length,0);
     rows.push({id:'H04-existing-committed-'+kind,paidPreserved:true,resolverDidNotCancel:true,...evidence(fixture)});
   }else{
     await codeArea(p,kind).getByText(waitPattern).waitFor({timeout:8000});noDebit(fixture);
     await p.reload();await codeArea(p,kind).getByText(waitPattern).waitFor({timeout:8000});
     assert.equal(fixture.state.resolveCalls.length,1);assert.equal(fixture.state.writes.length,1);
     assert.equal(await p.getByText(donePattern).count(),0);
     assert.ok(await bundle(p).first().isDisabled());
     assert.ok(await chestCard(p).isDisabled());
     rows.push({id:'H04-stays-pending-'+resolver,readDidNotUnlock:true,oneExplicitResolver:true,...evidence(fixture)});
     if(resolver==='unsupported'){
       await seed(p,USER_B);await shop(p);
       assert.equal(await codeArea(p,kind).getByText(waitPattern).count(),0);
       assert.equal(fixture.state.lookupCalls.filter(r=>r.accountB).length,0);
       assert.equal(fixture.state.resolveCalls.length,1);assert.equal(fixture.state.writes.length,1);
       rows.push({id:'H04-browser-account-isolation',noOldPendingOrLookupAfterSwitch:true,...evidence(fixture)});
     }
   }
   await c.close();
  }
 }finally{
   if(c)await c.close().catch(()=>{});
   writeFileSync('browser-results.json',JSON.stringify({chromium:browser.version(),fixture:'ordinary UI calls against isolated REST mock; no Postgres/locks/actual terminal proof',observations:rows},null,2)+'\n');
 }
});
