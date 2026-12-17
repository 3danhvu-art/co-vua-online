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
const USER='10201020-1234-4789-8123-111111111111';
const SKIN='sakura-blossom', PARTS=['background','board','pieces','frame'];
const A='avatar:sakura-king', B='frame:sakura', CHEST='chest:common';
const money=n=>new Intl.NumberFormat('en-US').format(n);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const profile={display_name:'Synthetic QA',rating:1200,equipped_skin:'default',avatar:'auto',frame:'none',wallpaper:'none'};
async function wait(predicate,label,ms=8000){
 for(let end=Date.now()+ms;Date.now()<end;){if(await predicate())return;await delay(25);}
 throw Error('missing expected behavior '+label);
}
function mock() {
 const state={revision:0,price:32000,items:PARTS.map(x=>SKIN+':'+x),extras:[A],active:true,expiry:new Set(),
  pool:[SKIN,'pet-board'],grantableParts:[SKIN+':frame','pet-board:frame'],ownedParts:[],duplicateRefundWp:1750,chestReceipts:new Map(),dropChest:false,quotes:new Map(),debits:0,credits:0,balance:60000,owned:[],ledger:[],writes:[],reads:[],legacyWrites:[]};
 const authUser={id:USER,email:'synthetic@local.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}};
 const mutate=(values)=>Object.assign(state,{revision:state.revision+1},values);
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
   resp.setHeader('Access-Control-Allow-Headers','authorization,apikey,x-client-info,content-type,accept,content-profile,prefer,x-supabase-api-version');
   resp.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
   if(req.method==='OPTIONS')return resp.writeHead(204).end();
   const path=new URL(req.url,API).pathname, authorized=req.headers.authorization==='Bearer '+USER;
   if(path.startsWith('/socket.io/'))return resp.writeHead(404).end();
   if(path==='/auth/v1/user')return json(resp,authorized?200:401,authorized?authUser:{message:'Unknown synthetic session'});
   if(!authorized)return json(resp,401,{code:'fixture_only'});
   if(path==='/rest/v1/wallets')return json(resp,200,[{balance:state.balance}]);
   if(path==='/rest/v1/profiles')return json(resp,200,[{...profile,id:USER}]);
   if(path==='/rest/v1/user_items')return json(resp,200,state.owned.map(item_id=>({item_id})));
   if(path==='/rest/v1/wpoint_ledger')return json(resp,200,state.ledger.slice().reverse());
   const rpc=/^\/rest\/v1\/rpc\/([^/]+)$/.exec(path);
   if(!rpc)return json(resp,200,[]);
   const chunks=[];for await(const s of req)chunks.push(s);
   const op=rpc[1], args=JSON.parse(Buffer.concat(chunks).toString()||'{}');
   if(op==='get_shop')return json(resp,200,shelf());
   if(op==='inbox_summary')return json(resp,200,[{friend_requests:0,match_invites:0,unread_messages:0}]);
   if(op==='get_shop_checkout_receipt'||op==='get_chest_receipt')return json(resp,200,state.chestReceipts.get(args.p_request_id)||{status:'unknown'});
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
     state.debits++;state.balance-=q.price;state.owned.push(...q.items,...q.extras);
     state.ledger.push({id:state.ledger.length+1,delta:-q.price,balance_after:state.balance,reason:'purchase',ref:'qa-purchase',created_at:new Date().toISOString()});
     if(q.kind==='chest'){
       const winningItem=q.terms.grantableParts[0], winner=winningItem.split(':')[0], grants=[winningItem];state.owned.push(...grants);
       const result={requestId:event.requestId,chestId:q.itemId,chest:'common',skinId:winner,prize:'frame',items:grants,debit:q.price,refund:0,balanceAfter:state.balance};
       event.receipt=result;
       state.chestReceipts.set(event.requestId,{status:'committed',receipt:result});
       if(state.dropChest){event.fixtureStatus='committed';return json(resp,503,{code:'fixture_no_response',message:'synthetic outcome unavailable'});}
       return finish('committed',result);
     }
     const result={requestId:event.requestId,kind:q.kind,itemId:q.itemId,debit:q.price,items:[...q.items,...q.extras],balanceAfter:state.balance};
     event.receipt=result;
     mutate({active:false}); // no additional bundle found after successfully granting its items.
     await delay(180); // hold the mock response briefly through ordinary duplicate clicks.
     return finish('committed',result);
   }
   if(['buy_bundle','buy_shop_item','open_chest','open_chest_with_receipt'].includes(op)){
     state.legacyWrites.push(op); return json(resp,400,{code:'fixture_only'});
   }
   return json(resp,200,null);
 }
 return {state,handler,mutate,credit};
}
async function listen(port,h){
 const server=createServer((q,r)=>Promise.resolve(h(q,r)).catch(()=>{if(!r.headersSent)r.writeHead(500);r.end();}));
 server.listen(port,'127.0.0.1');await once(server,'listening');return server;
}
async function seed(p){
 await p.goto(SITE+'/__qa_blank');
 await p.evaluate(id=>{
  localStorage.setItem('wc-locale','en-US');localStorage.setItem('wc:tour:account:'+id,'1');
  localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:id,refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id,email:'synthetic@local.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}}}));
 },USER);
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
const rows=[];
test('Q01–Q04 on patched Shop, Chromium and loopback quote fixture',{timeout:120000},async t=>{
 const ifaces=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(x=>x.split(':')[0].trim());
 assert.deepEqual(ifaces,['lo']);assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 let fixture;
 const site=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>QA setup</title>'):serve(q,r,{public:resolve(process.env.QA_WEB_DIST),rewrites:[{source:'**',destination:'/index.html'}]}));
 const api=await listen(43962,(q,r)=>fixture.handler(q,r));
 t.after(()=>{site.close();site.closeAllConnections();api.close();api.closeAllConnections();});
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 t.after(()=>browser.close());
 let c,p;
 const session=async()=>{
   c=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
   await c.route('**/*',route=>{let o;try{o=new URL(route.request().url()).origin;}catch{}return o===SITE||o===API?route.continue():route.abort();});
   p=await c.newPage();await seed(p);await shop(p);
 };
 try {
   for(const [id,price,needed,extra] of [['Q01-drop',28800,PARTS.map(x=>SKIN+':'+x).slice(1),A],['Q01-rise',35200,PARTS.map(x=>SKIN+':'+x),A],['Q02-equal-price-different-grant',32000,PARTS.map(x=>SKIN+':'+x),B]]){
     fixture=mock();await session();await begin(p,fixture);
     assert.match(await dialog(p).innerText(),/32,000/);
     const exactFirst=await dialog(p).innerText();
     const firstTerms=await dialog(p).getByRole('list',{name:'Free with the full set'}).getByRole('listitem').allTextContents();
     assert.equal(firstTerms.length,1);noDebit(fixture);
     fixture.mutate({price,items:needed,extras:[extra]});
     await confirm(p).click({timeout:5000});
     await wait(()=>fixture.state.writes.length===1&&fixture.state.writes[0].fixtureStatus==='quote_changed','stale terms rejected by fixture');
     await quoted(p,fixture,2);
     assert.ok(await qwarn(p).isVisible().catch(()=>false));
     const exactSecond=await dialog(p).innerText();
     assert.ok(exactSecond.includes(money(price)));
     if(id.startsWith('Q02')){
       const nextTerms=await dialog(p).getByRole('list',{name:'Free with the full set'}).getByRole('listitem').allTextContents();
       assert.equal(nextTerms.length,1);assert.notDeepEqual(firstTerms,nextTerms);
     }
     noDebit(fixture);assert.equal(fixture.state.writes.length,1);
     await confirm(p).click({timeout:5000});
     await wait(()=>fixture.state.debits===1 && fixture.state.writes.at(-1).fixtureStatus==='committed','fresh explicit checkout');
     assert.equal(fixture.state.balance,60000-price);
     assert.deepEqual(fixture.state.owned,[...needed,extra]);
     assert.notEqual(fixture.state.writes[0].quoteId,fixture.state.writes[1].quoteId);
     assert.notEqual(fixture.state.writes[0].requestId,fixture.state.writes[1].requestId);
     assert.deepEqual(fixture.state.legacyWrites,[]);
     rows.push({id,initialQuote:32000,reconfirmedQuote:price,displayChanged:exactFirst!==exactSecond,zeroBeforeSecondConfirmation:true,...evidence(fixture)});
     await c.close();
   }
   for(const kind of ['expired','rotated']){
     fixture=mock();await session();await begin(p,fixture);
     if(kind==='expired')fixture.state.expiry.add(fixture.state.reads[0].quote.quoteId);
     else fixture.mutate({active:false});
     await confirm(p).click({timeout:5000});
     const expected=kind==='expired'?'quote_expired':'unavailable';
     await wait(()=>fixture.state.writes[0]?.fixtureStatus===expected,'canonical rejected '+kind);
     await wait(()=>qwarn(p).isVisible().catch(()=>false),'visible quote warning '+kind);
     await delay(150);noDebit(fixture);assert.equal(fixture.state.writes.length,1);
     rows.push({id:'Q03-'+kind,visibleRejectedState:true,...evidence(fixture)});
     await c.close();
   }
   fixture=mock();await session();await begin(p,fixture);
   const q=p;
   const second=await c.newPage();await shop(second);await bundle(second).first().click({timeout:10000});await quoted(second,fixture,2);
   fixture.credit(25);
   await Promise.allSettled([confirm(q).click({timeout:1100}),confirm(q).click({timeout:1100}),confirm(second).click({timeout:1100})]);
   await wait(()=>fixture.state.writes.some(w=>w.fixtureStatus==='committed'),'one valid accepted quote committed');
   await delay(200);
   assert.equal(fixture.state.debits,1);assert.equal(fixture.state.balance,28025);assert.equal(fixture.state.owned.length,5);
   assert.deepEqual(fixture.state.legacyWrites,[]);
   rows.push({id:'Q04-two-tabs/duplicate-click',oneFixtureCommit:true,oneLaterCredit:25,independentQuotesRead:true,...evidence(fixture)});
   await c.close();
   fixture=mock();await session();
   const chest=p.getByRole('article',{name:'Common chest',exact:true}).getByRole('button',{name:/^open/i});
   await chest.click({timeout:8000});
   const chestDialog=p.getByRole('dialog',{name:/open common chest/i});
   const confirmChest=chestDialog.getByRole('button',{name:'Open',exact:true});
   await wait(()=>fixture.state.reads.length>=1&&confirmChest.isEnabled().catch(()=>false),'exact chest quote');
   assert.match(await chestDialog.innerText(),/35%/);
   assert.match(await chestDialog.innerText(),/1,750 Wpoint/);
   const firstPool=await chestDialog.getByText(/^Possible skins:/i).textContent();
   const details=chestDialog.locator('summary').filter({hasText:'Possible items'});
   const disclose=async()=>{if(!await details.evaluate(e=>e.parentElement.open)) await details.click({timeout:5000});};
   await disclose();
   const firstGrantList=await chestDialog.getByRole('list',{name:/possible .*items|possible .*parts|items from this chest|vật phẩm có thể nhận/i}).getByRole('listitem').allTextContents();
   assert.equal(firstGrantList.length,2);
   fixture.mutate({grantableParts:['pet-board:frame'],duplicateRefundWp:1749});
   await confirmChest.click({timeout:5000});
   await wait(()=>fixture.state.writes[0]?.fixtureStatus==='quote_changed','same price chest pool change');
   await wait(async()=>fixture.state.reads.length>=2&&await confirmChest.isEnabled().catch(()=>false),'replacement chest quote');
   noDebit(fixture);
   assert.equal(await chestDialog.getByText(/^Possible skins:/i).textContent(),firstPool);
   assert.match(await chestDialog.innerText(),/1,749 Wpoint/);
   assert.doesNotMatch(await chestDialog.innerText(),/1,750 Wpoint/);
   await disclose();
   const nextGrantList=await chestDialog.getByRole('list',{name:/possible .*items|possible .*parts|items from this chest|vật phẩm có thể nhận/i}).getByRole('listitem').allTextContents();
   assert.equal(nextGrantList.length,1);assert.notDeepEqual(nextGrantList,firstGrantList);
   fixture.state.dropChest=true;
   await confirmChest.click({timeout:5000});
   await wait(()=>fixture.state.writes[1]?.fixtureStatus==='committed','mock chest fixture commits one after fresh confirmation');
   await p.getByRole('region',{name:'Chest receipt',exact:true}).getByRole('status').filter({hasText:/checking this chest/i}).waitFor({timeout:8000});
   await p.reload();
   await p.getByRole('region',{name:'Chest receipt',exact:true}).getByRole('status').filter({hasText:/you got/i}).waitFor({timeout:8000});
   assert.equal(fixture.state.writes.length,2);
   assert.equal(fixture.state.balance,55000);
   assert.deepEqual(fixture.state.owned,['pet-board:frame']);
   rows.push({id:'Q02-chest-terms/H03-browser-regression',unchangedPrice:5000,unchangedPool:true,visibleGrantablePartsChanged:true,exactDuplicateRefundBefore:1750,exactDuplicateRefundAfter:1749,staleQuoteNoDebit:true,explicitReplacementReceiptAfterReload:true,...evidence(fixture)});
 }finally{
   if(c)await c.close().catch(()=>{});
   writeFileSync('browser-results.json',JSON.stringify({chromium:browser.version(),fixture:'loopback mock quote responses only; no database/auth proof',observations:rows},null,2)+'\n');
 }
});
