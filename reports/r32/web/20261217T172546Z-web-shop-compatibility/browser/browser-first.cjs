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
 const state={mode,resolverBehavior,purchaseMode:'quoted_only',policyRevision:1,capability:'valid',modeReads:[],blockedQuotes:0,resolveCalls:[],resolverTabs:[],lookupCalls:[],canceled:new Set(),queuedLate:new Map(),genericReceipts:new Map(),reveal:false,lateBlocked:0,revision:0,price:32000,items:PARTS.map(x=>SKIN+':'+x),extras:[A],active:true,expiry:new Set(),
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
   if(op==='get_shop_purchase_mode'){
      state.modeReads.push(state.purchaseMode);
      if(state.capability==='missing')return json(resp,404,{code:'PGRST202',message:'Fixture has no capability'});
      if(state.capability==='malformed')return json(resp,200,{mode:'quoted_only',checkoutRpc:'checkout_shop_quote',quotesEnabled:true,resolveEnabled:true});
      return json(resp,200,{mode:state.purchaseMode,revision:state.policyRevision,checkoutRpc:'checkout_shop_quote_v2',quotesEnabled:state.purchaseMode==='quoted_only',resolveEnabled:true});
   }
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
     if(state.purchaseMode==='paused'){state.blockedQuotes++;return json(resp,200,{status:'shop_paused'});}
     assert.equal(args.p_expected_owner,USER);
     assert.ok(['bundle','item','chest'].includes(args.p_kind));
     assert.ok(typeof args.p_item_id==='string');
     if(!state.active){state.reads.push({status:'unavailable'});return json(resp,200,{status:'unavailable'});}
     const quote=newQuote(args);state.reads.push({status:'quoted',quote});
     state.quotes.set(quote.quoteId,{revision:state.revision,policyRevision:state.policyRevision,quote});
     return json(resp,200,{status:'quoted',quote,serverNow:new Date().toISOString()});
   }
   if(op==='checkout_shop_quote_v2'){
     assert.equal(args.p_expected_owner,USER);
     assert.match(args.p_request_id,/^[a-f0-9-]{36}$/i); assert.equal(args.p_request_id,args.p_quote_id);
     const active=state.quotes.get(args.p_quote_id);
     const event={requestId:args.p_request_id,quoteId:args.p_quote_id,fixtureStatus:'pending'};
     state.writes.push(event);
     function finish(status,receipt){
       event.fixtureStatus=status;
       return json(resp,200,receipt?{status,receipt}:{status});
     }
     if(state.purchaseMode==='paused')return finish('shop_paused');
     if(!active || !state.active)return finish('unavailable');
     if(active.policyRevision!==state.policyRevision){event.fixtureStatus='quote_changed_revision';return json(resp,200,{status:'quote_changed',reason:'purchase_mode_changed'});}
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
       event.fixtureStatus='committed';state.purchaseMode='paused';state.policyRevision++;return json(resp,503,{code:'fixture_no_response',message:'No usable mock checkout response'});
     }
     mutate({active:false}); // no additional bundle found after successfully granting its items.
     await delay(180); // hold the mock response briefly through ordinary duplicate clicks.
     return finish('committed',result);
   }
   if(['buy_skin','buy_bundle','buy_shop_item','open_chest','open_chest_with_receipt','checkout_shop_quote'].includes(op)){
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
const pauseNotice=/shop purchases (are )?paused|purchases are paused|buying is paused|shop đang tạm dừng/i;
const modeUnknown=/could not verify.*purchase|purchase mode could not|read-only|receipt-only|chưa xác minh được/i;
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
test('B3 purchase pause and quote-only mode on patched Shop, actual Chromium and loopback mock',{timeout:120000},async t=>{
 const ifaces=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(x=>x.split(':')[0].trim());
 assert.deepEqual(ifaces,['lo']);assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 let fixture;
 const site=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>QA setup</title>'):serve(q,r,{public:resolve(process.env.QA_WEB_DIST),rewrites:[{source:'**',destination:'/index.html'}]}));
 const api=await listen(43962,(q,r)=>fixture.handler(q,r));
 t.after(()=>{site.close();site.closeAllConnections();api.close();api.closeAllConnections();});
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 t.after(()=>browser.close());
 let c,p;
 async function session(preset){
   c=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
   await c.route('**/*',route=>{let o;try{o=new URL(route.request().url()).origin;}catch{}return o===SITE||o===API?route.continue():route.abort();});
   p=await c.newPage();await seed(p);
   if(preset)await p.evaluate(({owner,id,kind,sku})=>localStorage.setItem(
     kind==='chest'?'weirdchess:chest-intent:v1:'+owner:'weirdchess:shop-quote-intent:v1:'+owner,
     JSON.stringify(kind==='chest'?{requestId:id,chestId:sku}:{requestId:id,kind,itemId:sku})
   ),{...preset,owner:USER});
   await p.goto(SITE+'/shop',{waitUntil:'domcontentloaded'});
   await wait(()=>fixture.state.modeReads.length>0,'server mode obtained');
 }
 const moneyShown=async(n)=>wait(async()=>await bal(p).textContent().catch(()=>null)===money(n),'displayed wallet '+n);
 const blocked=async()=>{await wait(async()=>await bundle(p).first().isDisabled().catch(()=>false)&&await chestCard(p).isDisabled().catch(()=>false),'both commerce controls blocked');};
 const noWrites=()=>{assert.equal(fixture.state.writes.length,0);assert.equal(fixture.state.legacyWrites.length,0);};
 const caseSummary=()=>({modeReads:fixture.state.modeReads.slice(),blockedQuoteAttempts:fixture.state.blockedQuotes,
  receiptReads:fixture.state.lookupCalls.length,resolverRequests:fixture.state.resolveCalls.length,...evidence(fixture)});
 try{
   fixture=mock('normal');fixture.state.purchaseMode='paused';await session();
   await p.getByText(pauseNotice).first().waitFor({timeout:9000});await blocked();
   noWrites();assert.equal(fixture.state.reads.length,0);assert.equal(fixture.state.blockedQuotes,0);await moneyShown(60000);
   rows.push({id:'B3-paused-first-view',disabledBoth:true,...caseSummary()});await c.close();
   for(const cap of ['missing','malformed']){
     fixture=mock('normal');fixture.state.capability=cap;await session();
     await p.getByText(modeUnknown).first().waitFor({timeout:9000});await blocked();
     noWrites();assert.equal(fixture.state.reads.length,0);
     rows.push({id:'B3-bad-capability-'+cap,disabledBoth:true,...caseSummary()});await c.close();
   }
   fixture=mock('normal');fixture.state.purchaseMode='paused';fixture.state.reveal=true;
   const id=randomUUID();fixture.state.balance=55000;fixture.state.owned=['pet-board:frame'];
   fixture.state.chestReceipts.set(id,{status:'committed',receipt:{requestId:id,chestId:CHEST,chest:'common',skinId:'pet-board',prize:'frame',items:['pet-board:frame'],debit:5000,refund:0,balanceAfter:55000}});
   await session({id,kind:'chest',sku:CHEST});
   await codeArea(p,'chest').getByRole('status').filter({hasText:/you got/i}).waitFor({timeout:8000});
   await blocked();noWrites();await moneyShown(55000);
   assert.ok(fixture.state.lookupCalls.some(r=>r.requestId===id));
   rows.push({id:'B3-paused-old-chest-receipt',previousReceiptVisible:true,...caseSummary()});await c.close();
   fixture=mock('normal');fixture.state.purchaseMode='paused';fixture.state.reveal=true;
   const legacyId=randomUUID();fixture.state.balance=56750;
   fixture.state.chestReceipts.set(legacyId,{status:'legacy',requestId:legacyId,debit:5000,refund:1750});
   await session({id:legacyId,kind:'chest',sku:CHEST});
   await codeArea(p,'chest').getByRole('status').filter({hasText:/prize details are unavailable/i}).waitFor({timeout:8000});
   assert.equal(await codeArea(p,'chest').getByRole('status').filter({hasText:/you got/i}).count(),0);
   await blocked();noWrites();await moneyShown(56750);
   rows.push({id:'B3-paused-legacy-ledger-receipt',onlyLegacyAmountsNoPrize:true,...caseSummary()});await c.close();
   fixture=mock('normal');fixture.state.purchaseMode='paused';const waiting=randomUUID();
   await session({id:waiting,kind:'bundle',sku:SKIN});
   await codeArea(p,'bundle').getByText(waitPattern).waitFor({timeout:8000});
   await ordinaryRead(p,fixture,'bundle');await resolvePending(p,fixture,'bundle');
   await p.getByText(donePattern).first().waitFor({timeout:8000});await blocked();noWrites();
   assert.equal(fixture.state.resolveCalls[0],waiting);
   await p.reload();await p.getByText(donePattern).first().waitFor({timeout:8000});
   assert.equal(fixture.state.resolveCalls.length,1);noWrites();
   rows.push({id:'B3-paused-pending-resolver',terminalRetainedButPauseStillBlocks:true,...caseSummary()});await c.close();
   fixture=mock('normal');await session();await begin(p,fixture);
   const close=p.getByRole('dialog').getByRole('button',{name:/not now|later|để sau/i});
   await close.click({timeout:7000});await bundle(p).first().click({timeout:8000});await quoted(p,fixture,2);
   assert.equal(fixture.state.quotes.size,2);noWrites();
   await confirm(p).click({timeout:5000});
   await wait(()=>fixture.state.writes.length===1&&fixture.state.writes[0].fixtureStatus==='committed','single actual v2 writer');
   assert.equal(fixture.state.debits,1);assert.equal(fixture.state.legacyWrites.length,0);await moneyShown(28000);
   rows.push({id:'B3-quoted-only-repeat-quotes',twoQuotesOneV2Confirmation:true,...caseSummary()});await c.close();
   fixture=mock('normal');await session();await begin(p,fixture);
   fixture.state.purchaseMode='paused';fixture.state.policyRevision++;
   await confirm(p).click({timeout:5000});
   await p.getByText(pauseNotice).first().waitFor({timeout:9000});
   assert.equal(fixture.state.debits,0);assert.equal(fixture.state.owned.length,0);assert.equal(fixture.state.legacyWrites.length,0);await moneyShown(60000);
   rows.push({id:'B3-open-quote-then-pause',noChargeOnOldQuote:true,...caseSummary()});await c.close();
   fixture=mock('normal');await session();await begin(p,fixture);
   // The mock crosses paused->reopen without ever sending a second request automatically.
   fixture.state.purchaseMode='paused';fixture.state.policyRevision++;
   fixture.state.purchaseMode='quoted_only';fixture.state.policyRevision++;
   await confirm(p).click({timeout:5000});
   await wait(()=>fixture.state.writes[0]?.fixtureStatus==='quote_changed_revision','old epoch quote rejected');
   assert.equal(fixture.state.debits,0);assert.equal(fixture.state.owned.length,0);
   if(await p.getByRole('dialog').isVisible().catch(()=>false)){
     await p.getByRole('dialog').getByRole('button',{name:/not now|later|close|để sau/i}).click({timeout:5000});
   }
   await resolvePending(p,fixture,'bundle');
   await p.getByText(donePattern).first().waitFor({timeout:8000});
   await begin(p,fixture);await confirm(p).click({timeout:5000});
   await wait(()=>fixture.state.writes.filter(w=>w.fixtureStatus==='committed').length===1,'only a separately confirmed current-epoch write');
   assert.equal(fixture.state.debits,1);assert.equal(fixture.state.legacyWrites.length,0);
   assert.notEqual(fixture.state.writes[0].quoteId,fixture.state.writes[1].quoteId);
   rows.push({id:'B3-pre-pause-quote-after-reopen',oldRevisionRejectedNoCharge:true,oldIntentResolvedAndFreshQuoteConfirmed:true,...caseSummary()});await c.close();
   fixture=mock('committed-hidden');await session();await begin(p,fixture);
   await confirm(p).click({timeout:5000});
   await codeArea(p,'bundle').getByText(waitPattern).waitFor({timeout:8000});
   assert.equal(fixture.state.writes.length,1);assert.equal(fixture.state.writes[0].fixtureStatus,'committed');
   assert.equal(fixture.state.purchaseMode,'paused');assert.equal(fixture.state.debits,1);
   fixture.state.reveal=true;await p.reload();
   await p.getByText(pauseNotice).first().waitFor({timeout:10000});
   await codeArea(p,'bundle').getByText(/wpoint amount|charged/i).first().waitFor({timeout:8000});
   await moneyShown(28000);await blocked();
   assert.equal(fixture.state.writes.length,1);assert.equal(fixture.state.legacyWrites.length,0);
   assert.ok(fixture.state.lookupCalls.some(r=>r.requestId===fixture.state.writes[0].requestId));
   rows.push({id:'B3-pre-pause-sent-outcome-preserved',noNewWriteFromReload:true,priorPaidReceiptReturned:true,...caseSummary()});
 }finally{
   if(c)await c.close().catch(()=>{});
   writeFileSync('browser-results.json',JSON.stringify({chromium:browser.version(),fixture:'isolated loopback mocks; no actual purchase drain, DB/ACL or hosted impact',observations:rows},null,2)+'\n');
 }
});
