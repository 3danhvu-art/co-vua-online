'use strict';
const assert=require('node:assert/strict');
const {decideCheckoutV2}=require('./checkout-v2-contract.cjs');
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
      if(state.capability==='network')return json(resp,503,{code:'NETWORK',message:'Fixture capability unavailable'});
      if(state.capability==='missing')return json(resp,404,{code:'PGRST202',message:'Fixture has no capability'});
      if(state.capability==='old_route')return json(resp,200,{mode:'quoted_only',checkoutRpc:'checkout_shop_quote',revision:1,quotesEnabled:true,resolveEnabled:true});
      if(state.capability==='malformed')return json(resp,200,{mode:'quoted_only'});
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
     if(args.p_expected_owner!==(accountB?USER_B:USER)) return json(resp,403,{code:'42501',message:'account no longer matches quote request'});
     if(state.purchaseMode==='paused'){state.blockedQuotes++;return json(resp,200,{status:'shop_paused'});}
     assert.ok(['bundle','item','chest'].includes(args.p_kind));
     assert.ok(typeof args.p_item_id==='string');
     if(!state.active){state.reads.push({status:'unavailable'});return json(resp,200,{status:'unavailable'});}
     const quote=newQuote(args);state.reads.push({status:'quoted',quote});
     state.quotes.set(quote.quoteId,{owner:accountB?USER_B:USER,revision:state.revision,policyRevision:state.policyRevision,quote});
     return json(resp,200,{status:'quoted',quote,serverNow:new Date().toISOString()});
   }
   if(op==='checkout_shop_quote_v2'){
     const uid=accountB?USER_B:USER;
     const event={requestId:args.p_request_id,quoteId:args.p_quote_id,fixtureStatus:'pending'};
     state.writes.push(event);
     function response(payload){
       event.fixtureStatus=payload.status;
       return json(resp,200,payload);
     }
     function finish(status,receipt){return response(receipt?{status,receipt}:{status});}
     const decision=decideCheckoutV2({
       uid,expectedOwner:args.p_expected_owner,requestId:args.p_request_id,quoteId:args.p_quote_id,
       mode:state.purchaseMode,policyRevision:state.policyRevision,
       lookupReceipt:(owner,id)=>owner!==USER?null:
         (state.genericReceipts.get(id)||state.chestReceipts.get(id)||(state.canceled.has(id)?{status:'cancelled',requestId:id}:null)),
       lookupQuote:(owner,id)=>{const entry=state.quotes.get(id);return entry?.owner===owner?entry:null;},
     });
     if(decision.error){event.fixtureStatus='error:'+decision.error.code;return json(resp,decision.error.code==='42501'?403:400,decision.error);}
     if(decision.reply)return response(decision.reply);
     const active=decision.offer;
     // The current admission revision has already been checked by the shared contract helper.
     if(!state.active)return finish('unavailable');
     if(state.expiry.has(args.p_quote_id)||Date.parse(active.quote.expiresAt)<=Date.now())return finish('quote_expired');
     if(active.revision!==state.revision)return finish('quote_changed');
     const q=active.quote;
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
async function seed(p,owner=USER,locale='en-US'){
 await p.goto(SITE+'/__qa_blank');
 await p.evaluate(({id,locale})=>{
  localStorage.setItem('wc-locale',locale);localStorage.setItem('wc:tour:account:'+id,'1');
  localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:id,refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id,email:'synthetic@local.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}}}));
 },{id:owner,locale});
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
// Exact-source labels, with a separate subtest for each observation so one failure cannot hide others.
const RESULTS=[];
const PAUSED='Shop purchases are paused. You can still check receipts.';
const UPDATE='An update is required for purchases. You can still check receipts.';
const UNKNOWN='Purchase mode could not be verified. Shop is read-only for now.';
const DONE='Waiting ended. No Wpoint was charged for this request.';
const PENDING='Checking this purchase.';
const locales={
 'en-US':{mode:'Shop purchase mode',pending:'Checking this chest opening.',chest:'Chest receipt',unknown:UNKNOWN,
   check:'Check again',end:'End waiting',title:'End waiting for this purchase?',yes:'Confirm end waiting',done:DONE},
 vi:{mode:'Chế độ mua Shop',pending:'Đang đối soát lần mở này.',chest:'Biên nhận mở hòm',
   unknown:'Chưa xác minh được chế độ mua. Shop hiện chỉ dùng để tra cứu.',
   check:'Kiểm tra lại',end:'Kết thúc chờ',title:'Kết thúc chờ giao dịch?',yes:'Xác nhận kết thúc chờ',done:'Đã kết thúc chờ. Lần này không bị trừ Wpoint.'}
};
const notice=(p,s,locale='en-US')=>p.getByRole('region',{name:locales[locale].mode,exact:true}).getByText(s,{exact:true});
const quoteTerms=p=>dialog(p).getByRole('region',{name:'Quoted terms',exact:true});
const checkoutRecord=(p,s)=>codeArea(p,'bundle').getByText(s,{exact:true});
const waitWallet=(p,n)=>wait(async()=>await bal(p).textContent().catch(()=>null)===money(n),'wallet '+n);
const waitBlocked=p=>wait(async()=>await bundle(p).first().isDisabled().catch(()=>false)&&await chestCard(p).isDisabled().catch(()=>false),'both commerce controls blocked');
function assertNoCheckout(f,{quotes=0,resolveCount=0}={}){
 assert.deepEqual(f.state.writes,[]);assert.deepEqual(f.state.legacyWrites,[]);
 assert.equal(f.state.debits,0);assert.equal(f.state.reads.length,quotes);
 assert.equal(f.state.blockedQuotes,0);assert.equal(f.state.resolveCalls.length,resolveCount);
}
function assertNoNewGrants(f,existing=[]){assert.deepEqual(f.state.owned,existing);}
function reportGroup(f,measured){
 return {modeReads:f.state.modeReads.length,policyRevision:f.state.policyRevision,receiptReads:f.state.lookupCalls.length,
   resolverCalls:f.state.resolveCalls.length,postCancelCount:f.state.canceled.size,
   quoteIds:new Set(f.state.reads.filter(r=>r.quote).map(r=>r.quote.quoteId)).size,
   checkoutRequestIds:new Set(f.state.writes.map(r=>r.requestId)).size,...evidence(f),...measured};
}
function installIntent(page,id,kind,sku){
 return page.evaluate(({owner,id,kind,sku})=>localStorage.setItem(
   kind==='chest'?'weirdchess:chest-intent:v1:'+owner:'weirdchess:shop-quote-intent:v1:'+owner,
   JSON.stringify(kind==='chest'?{requestId:id,chestId:sku}:{requestId:id,kind,itemId:sku})
 ),{owner:USER,id,kind,sku});
}
async function manualEnd(p,locale,fixture){
 const copy=locales[locale];
 const panel=p.getByRole('region',{name:copy.chest,exact:true});
 const before=fixture.state.resolveCalls.length;
 await panel.getByRole('button',{name:copy.end,exact:true}).click({timeout:6000});
 const box=p.getByRole('dialog',{name:copy.title,exact:true});
 await box.waitFor({timeout:6000});assert.equal(fixture.state.resolveCalls.length,before);
 await box.getByRole('button',{name:copy.yes,exact:true}).click({timeout:6000});
 await panel.getByText(copy.done,{exact:true}).waitFor({timeout:7000});
 assert.equal(fixture.state.resolveCalls.length,before+1);
}
async function screenshot(locator,path){
 await locator.screenshot({path,timeout:7000,animations:'disabled',caret:'hide'});
}

test('DB34 frozen Web B3 browser recheck (Chromium + isolated corrected mock)',{timeout:175000},async t=>{
 const ifaces=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(x=>x.split(':')[0].trim());
 assert.deepEqual(ifaces,['lo']);assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 let fixture;
 const site=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>QA setup</title>'):serve(q,r,{public:resolve(process.env.QA_WEB_DIST),rewrites:[{source:'**',destination:'/index.html'}]}));
 const api=await listen(43962,(q,r)=>fixture.handler(q,r));
 t.after(()=>{site.close();site.closeAllConnections();api.close();api.closeAllConnections();});
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 t.after(()=>browser.close());

 async function run(id,setup,exercise,{locale='en-US',mode='normal'}={}){
  await t.test(id,{timeout:20000},async()=>{
   fixture=mock(mode);
   const context=await browser.newContext({viewport:{width:1120,height:760},serviceWorkers:'block',reducedMotion:'reduce'});
   await context.route('**/*',route=>{let o;try{o=new URL(route.request().url()).origin;}catch{}return o===SITE||o===API?route.continue():route.abort();});
   const p=await context.newPage();
   try{
    await seed(p,USER,locale);
    await setup?.(fixture,p);
    await p.goto(SITE+'/shop',{waitUntil:'domcontentloaded'});
    await wait(()=>fixture.state.modeReads.length>0,'server mode read');
    const extra=await exercise(p,fixture);
    RESULTS.push({id,status:'PASS',...reportGroup(fixture,extra)});
   }catch(e){
    RESULTS.push({id,status:'FAIL',...reportGroup(fixture,{error:String(e?.message||e).split('\n')[0]})});
    throw e;
   }finally{await context.close();}
  });
 }

 try{
  await run('paused-first-view',f=>{f.state.purchaseMode='paused';},async(p,f)=>{
   await notice(p,PAUSED).waitFor({timeout:8000});await waitBlocked(p);await waitWallet(p,60000);
   assertNoCheckout(f);assertNoNewGrants(f);return {exactNotice:PAUSED};
  });
  for(const [variant,wanted,other] of [['missing',UPDATE,UNKNOWN],['old_route',UPDATE,UNKNOWN],['malformed',UNKNOWN,UPDATE]]){
   await run('receipt-only-'+variant,f=>{f.state.capability=variant;},async(p,f)=>{
    await notice(p,wanted).waitFor({timeout:8000});assert.equal(await notice(p,other).count(),0);
    await waitBlocked(p);assertNoCheckout(f);assertNoNewGrants(f);await waitWallet(p,60000);
    return {exactNotice:wanted,oppositeNoticeNotPresent:true};
   });
  }
  await run('paused-legacy-amounts-no-prize',async(f,p)=>{
   f.state.purchaseMode='paused';f.state.reveal=true;f.state.balance=56750;
   const id=randomUUID();f.state.chestReceipts.set(id,{status:'legacy',requestId:id,debit:5000,refund:1750});
   await installIntent(p,id,'chest',CHEST);
  },async(p,f)=>{
   await notice(p,PAUSED).waitFor({timeout:8000});
   await codeArea(p,'chest').getByText('Recorded earlier: 5,000 Wpoint charged, 1,750 refunded. Prize details are unavailable.',{exact:true}).waitFor({timeout:8000});
   assert.equal(await codeArea(p,'chest').getByRole('list',{name:'Items received'}).count(),0);
   await waitBlocked(p);await waitWallet(p,56750);assertNoCheckout(f);assertNoNewGrants(f);
   return {historyVisible:true,noPrizeInvented:true};
  });
  await run('paused-owner-resolve-and-reload',async(f,p)=>{
   f.state.purchaseMode='paused';await installIntent(p,randomUUID(),'bundle',SKIN);
  },async(p,f)=>{
   await notice(p,PAUSED).waitFor({timeout:8000});
   await checkoutRecord(p,PENDING).waitFor({timeout:8000});
   await ordinaryRead(p,f,'bundle');
   await resolvePending(p,f,'bundle');
   await checkoutRecord(p,DONE).waitFor({timeout:8000});
   await p.reload();await checkoutRecord(p,DONE).waitFor({timeout:8000});
   await waitBlocked(p);await waitWallet(p,60000);
   assertNoCheckout(f,{resolveCount:1});assertNoNewGrants(f);assert.equal(f.state.canceled.size,1);
   return {oneOwnerResolution:true,reloadReadOnly:true};
  });
  await run('repeat-quote-only-one-v2-confirmation',null,async(p,f)=>{
   await begin(p,f);
   await dialog(p).getByRole('button',{name:'Not now',exact:true}).click({timeout:6000});
   await bundle(p).first().click({timeout:7000});await quoted(p,f,2);
   assertNoCheckout(f,{quotes:2});assertNoNewGrants(f);
   assert.equal(f.state.quotes.size,2);await waitWallet(p,60000);
   await confirm(p).click({timeout:5000});
   await wait(()=>f.state.writes[0]?.fixtureStatus==='committed','single v2 written');
   await waitWallet(p,28000);
   assert.equal(f.state.writes.length,1);assert.equal(f.state.legacyWrites.length,0);
   assert.equal(f.state.debits,1);assert.equal(f.state.owned.length,5);
   assert.deepEqual(f.state.ledger.map(x=>x.delta),[-32000]);
   assert.equal(f.state.writes[0].requestId,f.state.writes[0].quoteId);
   return {priorDistinctQuoteWasNotCharged:true,oneExplicitV2:true};
  });
  await run('pause-visible-discards-open-valid-quote-reopen',null,async(p,f)=>{
   await begin(p,f);await quoteTerms(p).waitFor({timeout:7000});
   const old=[...f.state.quotes.values()][0];
   assert.ok(Date.parse(old.quote.expiresAt)>Date.now()+30000);
   f.state.purchaseMode='paused';f.state.policyRevision++;
   await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await dialog(p).getByText(PAUSED,{exact:true}).waitFor({timeout:8000});
   assert.ok(await confirm(p).isDisabled());assert.equal(await quoteTerms(p).count(),0);
   assertNoCheckout(f,{quotes:1});assertNoNewGrants(f);await waitWallet(p,60000);
   await screenshot(dialog(p),'paused-open-quote.png');
   f.state.purchaseMode='quoted_only';f.state.policyRevision++;
   await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
   const requestFresh=dialog(p).getByRole('button',{name:'Get a new quote',exact:true});
   await requestFresh.waitFor({timeout:8000});assert.ok(await confirm(p).isDisabled());
   assert.ok(Date.parse(old.quote.expiresAt)>Date.now());
   await requestFresh.click({timeout:5000});await quoted(p,f,2);
   assertNoCheckout(f,{quotes:2});assertNoNewGrants(f);
   await confirm(p).click({timeout:6000});
   await wait(()=>f.state.writes[0]?.fixtureStatus==='committed','fresh revision checkout');
   await waitWallet(p,28000);
   assert.equal(f.state.writes.length,1);assert.equal(f.state.debits,1);assert.equal(f.state.legacyWrites.length,0);
   assert.notEqual(f.state.writes[0].quoteId,old.quote.quoteId);assert.deepEqual(f.state.ledger.map(x=>x.delta),[-32000]);
   return {pausedOldQuoteHidden:true,oldQuoteStillWithinTTL:true,freshExplicitRequired:true};
  });
  await run('still-valid-old-quote-server-rejects-after-cycle',null,async(p,f)=>{
   await begin(p,f);
   const old=[...f.state.quotes.values()][0];
   f.state.purchaseMode='paused';f.state.policyRevision++;
   f.state.purchaseMode='quoted_only';f.state.policyRevision++;
   assert.ok(Date.parse(old.quote.expiresAt)>Date.now());
   await confirm(p).click({timeout:6000});
   await wait(()=>f.state.writes[0]?.fixtureStatus==='quote_changed','authoritative prior epoch denial');
   await waitWallet(p,60000);assert.equal(f.state.debits,0);assertNoNewGrants(f);
   assert.equal(f.state.writes.length,1);assert.deepEqual(f.state.ledger,[]);
   assert.equal(f.state.legacyWrites.length,0);
   return {oldQuoteNotYetExpired:true,staleServerEpochDenied:true,automaticSecondTry:false};
  });
  await run('paid-before-pause-lost-response-and-newer-credit',null,async(p,f)=>{
   await begin(p,f);await confirm(p).click({timeout:6000});
   await checkoutRecord(p,PENDING).waitFor({timeout:8000});
   assert.equal(f.state.debits,1);assert.equal(f.state.writes.length,1);assert.equal(f.state.writes[0].fixtureStatus,'committed');
   assert.equal(f.state.purchaseMode,'paused');assert.equal(f.state.balance,28000);
   f.credit(25);f.state.reveal=true;
   await p.reload();await notice(p,PAUSED).waitFor({timeout:8000});
   await checkoutRecord(p,'Wpoint amount: 32,000.').waitFor({timeout:8000});
   await waitWallet(p,28025);
   // Frozen BuyButton uses shop.notEnough when 28,025 < approved 32,000.
   const insufficientBundle=p.getByRole('article',{name:/sakura|cherry blossom|anh đào/i})
     .getByRole('button',{name:'Not enough Wpoint · 32,000',exact:true});
   await insufficientBundle.waitFor({timeout:5000});
   assert.ok(await insufficientBundle.isDisabled({timeout:2000}));
   await chestCard(p).waitFor({timeout:5000});
   assert.ok(await chestCard(p).isDisabled({timeout:2000})); // 5,000 is affordable, but pause blocks it.

   assert.equal(f.state.writes.length,1);assert.equal(f.state.legacyWrites.length,0);assert.equal(f.state.debits,1);
   assert.deepEqual(f.state.ledger.map(x=>x.delta),[-32000,25]);assert.equal(f.state.owned.length,5);
   assert.ok(f.state.lookupCalls.some(r=>r.requestId===f.state.writes[0].requestId));
   await screenshot(codeArea(p,'bundle'),'paid-receipt-while-paused.png');
   return {priorPaidReceiptRestored:true,newerCurrentCreditPreserved:true,noPurchaseReplay:true};
  },{mode:'committed-hidden'});
  for(const locale of ['en-US','vi']){
   await run('unknown-mode-pending-'+locale,async(f,p)=>{
    f.state.capability='network';await installIntent(p,randomUUID(),'chest',CHEST);
   },async(p,f)=>{
    const copy=locales[locale], panel=p.getByRole('region',{name:copy.chest,exact:true});
    await notice(p,copy.unknown,locale).waitFor({timeout:8000});
    await panel.getByText(copy.pending,{exact:true}).waitFor({timeout:8000});
    await screenshot(p.getByRole('region',{name:copy.mode,exact:true}),'unknown-mode-'+locale+'.png');
    const before=f.state.lookupCalls.length;
    await panel.getByRole('button',{name:copy.check,exact:true}).click({timeout:6000});
    await wait(()=>f.state.lookupCalls.length>before,'read-only pending lookup');
    assertNoCheckout(f);assertNoNewGrants(f);assert.equal(f.state.canceled.size,0);
    await manualEnd(p,locale,f);
    assertNoCheckout(f,{resolveCount:1});assertNoNewGrants(f);assert.equal(f.state.canceled.size,1);
    assert.equal(f.state.balance,60000);
    return {locale,exactCopy:copy.unknown,receiptCheckOnlyRead:true,explicitResolveWritesMockTombstone:true,noEconomicWrites:true};
   },{locale});
  }
 }finally{
  writeFileSync('browser-results.json',JSON.stringify({chromium:browser.version(),
    fixture:'actual frozen Web and Chromium; loopback mock Auth/RPC/economy only; no PostgreSQL isolation, ACL or live drain proof',
    summary:{pass:RESULTS.filter(x=>x.status==='PASS').length,fail:RESULTS.filter(x=>x.status==='FAIL').length},observations:RESULTS},null,2)+'\n');
 }
});
