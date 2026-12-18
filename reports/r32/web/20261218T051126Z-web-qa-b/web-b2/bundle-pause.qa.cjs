'use strict';
// Independent, loopback-only business fixture. Checkout is explicitly confirmed once.
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {randomUUID}=require('node:crypto');
const {createServer}=require('node:http');
const {readFileSync,writeFileSync}=require('node:fs');
const {test}=require('node:test');
const {chromium}=require(process.env.QA_PLAYWRIGHT);
const serve=require(process.env.QA_STATIC);
const SITE='http://127.0.0.1:43961',API='http://127.0.0.1:43962';
const UID='10201020-1234-4789-8123-111111111111',SKU='sakura-blossom',GRANT=SKU+':frame',CHARGE=2400,BEFORE=60000,CREDIT=25;
const PAUSED='Shop đang tạm dừng mua. Bạn vẫn có thể kiểm tra biên nhận.';
const DIALOG='Mua Bộ Anh đào?',MODE='Chế độ mua Shop',RECEIPT='Biên nhận mua hàng',AMOUNT='Số Wpoint: 2.400.',WALLET='57.625';
const USER={id:UID,aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{},email:'synthetic@local.invalid'};
const parts=['background','board','pieces','frame'].map((part,i)=>({id:SKU+':'+part,part,price:[900,750,1050,300][i],owned:false}));
const lockedPurchases=new Set(['checkout_shop_quote','open_chest','open_chest_with_receipt','buy_skin','buy_bundle','buy_shop_item','resolve_shop_pending']);
const rows=[];
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,detail,ms=1000){
 for(const end=Date.now()+ms;Date.now()<end;){if(await fn())return;await wait(10);}
 throw Error('Missing observation: '+detail);
}
async function listen(port,h){
 const s=createServer(h);s.listen(port,'127.0.0.1');await once(s,'listening');return s;
}
const scope=(p,name)=>p.getByRole('region',{name,exact:true});
const exact=(p,txt)=>p.getByText(txt,{exact:true});
const button=(p,name)=>p.getByRole('button',{name,exact:true});
function fixture(){
 const start=performance.now();
 const s={mode:'quoted_only',quotes:0,writes:0,balance:BEFORE,ledger:[],grants:[],receipts:0,legacyOrResolver:[],
  errors:[],intent:null,reply:false,matchingOwnerQuoteRequest:false,trace:[]};
 const mark=(event)=>s.trace.push({event,ms:Math.round((performance.now()-start)*100)/100});
 const json=(res,status,body)=>res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(body));
 let released;const releasedReceipt=new Promise(r=>{released=r;});
 async function rpc(req,res){
   res.setHeader('Access-Control-Allow-Origin',SITE);
   res.setHeader('Access-Control-Allow-Headers','authorization,apikey,x-client-info,content-type,accept,content-profile,prefer,x-supabase-api-version');
   res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
   if(req.method==='OPTIONS')return res.writeHead(204).end();
   const path=new URL(req.url,API).pathname;
   if(path.startsWith('/socket.io/'))return res.writeHead(404).end();
   if(req.headers.authorization!=='Bearer '+UID)return json(res,401,{code:'fixture_only'});
   if(path==='/auth/v1/user')return json(res,200,USER);
   if(path==='/rest/v1/wallets')return json(res,200,[{balance:s.balance}]);
   if(path==='/rest/v1/profiles')return json(res,200,[{id:UID,display_name:'Synthetic QA',rating:1200,equipped_skin:'default',avatar:'auto',frame:'none',wallpaper:'none'}]);
   if(path==='/rest/v1/user_items')return json(res,200,s.grants.map(item_id=>({item_id})));
   if(path==='/rest/v1/wpoint_ledger')return json(res,200,s.ledger.map((delta,i)=>({id:i+1,delta,
      balance_after:i===0?BEFORE-CHARGE:BEFORE-CHARGE+CREDIT,reason:i===0?'purchase':'game_result',ref:'fixture',created_at:new Date().toISOString()})));
   const op=path.match(/^\/rest\/v1\/rpc\/([^/]+)$/)?.[1];
   if(!op)return json(res,200,[]);
   const chunks=[];for await(const c of req)chunks.push(c);
   const a=JSON.parse(Buffer.concat(chunks).toString()||'{}');
   if(op==='get_shop_purchase_mode'){
     if(s.mode==='paused')mark('paused_rpc_sent');
     return json(res,200,{mode:s.mode,checkoutRpc:'checkout_shop_quote_v2',quotesEnabled:s.mode==='quoted_only',resolveEnabled:true,revision:s.mode==='quoted_only'?1:2});
   }
   if(op==='get_shop'){
     const expiry=new Date(Date.now()+3600000).toISOString();
     return json(res,200,{now:new Date().toISOString(),discount:.2,bundlesEndAt:expiry,singlesEndAt:expiry,chests:[],
       bundles:[{slot:0,skinId:SKU,rarity:'rare',endsAt:expiry,fullPrice:3000,price:CHARGE,missing:4,parts,extras:[]}],
       singles:[{slot:0,id:SKU+':board',kind:'skin_part',skinId:SKU,part:'board',value:'board',rarity:'rare',price:750,placeholder:false,owned:false}]});
   }
   if(op==='inbox_summary')return json(res,200,[{friend_requests:0,match_invites:0,unread_messages:0}]);
   if(op==='get_shop_quote'){
     s.quotes++;assert.equal(s.mode,'quoted_only');assert.equal(a.p_expected_owner,UID);assert.equal(a.p_kind,'bundle');assert.equal(a.p_item_id,SKU);
     s.intent=randomUUID();
     return json(res,200,{status:'quoted',serverNow:new Date().toISOString(),quote:{quoteId:s.intent,kind:'bundle',itemId:SKU,price:CHARGE,
       items:parts.map(p=>p.id),extras:[],discountBps:2000,expiresAt:new Date(Date.now()+60000).toISOString(),terms:{rarity:'rare',fullPrice:3000}}});
   }
   if(op==='checkout_shop_quote_v2'){
     s.writes++;assert.equal(s.writes,1);assert.equal(s.mode,'quoted_only');
     s.matchingOwnerQuoteRequest=a.p_expected_owner===UID&&a.p_request_id===s.intent&&a.p_quote_id===s.intent;
     assert.ok(s.matchingOwnerQuoteRequest);
     s.balance-=CHARGE;s.ledger.push(-CHARGE);s.grants.push(GRANT);
     mark('ordinary_checkout_mock_committed_response_held');
     await releasedReceipt;
     s.reply=true;mark('checkout_response_sent');
     return json(res,200,{status:'committed',receipt:{requestId:s.intent,kind:'bundle',itemId:SKU,debit:CHARGE,items:[GRANT],balanceAfter:BEFORE-CHARGE}});
   }
   if(op==='get_shop_checkout_receipt'||op==='get_chest_receipt'){s.receipts++;return json(res,200,{status:'unknown'});}
   if(lockedPurchases.has(op)){s.legacyOrResolver.push(op);return json(res,409,{code:'fixture_only_no_fallback'});}
   return json(res,200,null);
 }
 return {s,rpc,mark,pause(){s.mode='paused';mark('pause_selected');},release(){
   if(s.reply)return;
   if(s.mode==='paused'&&s.writes===1&&s.ledger.length===1){s.balance+=CREDIT;s.ledger.push(CREDIT);mark('separate_fixture_credit');}
   released();
 }};
}
async function pageTrace(p){
 await p.evaluate(({ptext,mtitle,rtitle,quote,receipt,wallet})=>{
   const t0=performance.now(),events=[];
   let signature='';
   const mode=()=>[...document.querySelectorAll('section[aria-label]')].find(el=>el.getAttribute('aria-label')===mtitle);
   const rec=()=>[...document.querySelectorAll('section[aria-label]')].find(el=>el.getAttribute('aria-label')===rtitle);
   const confirm=()=>[...document.querySelectorAll('dialog[open]')].find(d=>d.querySelector('h2')?.textContent===quote);
   const sample=()=>{
     const dlg=confirm();
     const state={pause:mode()?.querySelector('[role=status]')?.textContent===ptext,dialogOpen:!!dlg,
       dialogBuyDisabled:dlg?dlg.querySelector('button.primary')?.disabled===true:null,
       receipt:rec()?.textContent?.includes(receipt)??false,wallet:document.querySelector('.wcsv-balance b')?.textContent===wallet};
     const next=JSON.stringify(state);
     if(next!==signature){signature=next;events.push({ms:Math.round((performance.now()-t0)*100)/100,...state});}
   };
   const observer=new MutationObserver(sample);observer.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
   window.__b2={events,sample};
   sample();
 },{ptext:PAUSED,mtitle:MODE,rtitle:RECEIPT,quote:DIALOG,receipt:AMOUNT,wallet:WALLET});
}
test('WEB-B2 paired delayed bundle response; one exact tree per process',{timeout:25000},async t=>{
 assert.deepEqual(readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(x=>x.split(':')[0].trim()),['lo']);
 assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 let f;
 const site=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>fixture</title>'):serve(q,r,{public:process.env.QA_WEB_DIST,rewrites:[{source:'**',destination:'/index.html'}]}));
 const api=await listen(43962,(q,r)=>f.rpc(q,r).catch(e=>{f.s.errors.push(e?.code??'fixture_error');if(!r.headersSent)r.writeHead(500);r.end();}));
 t.after(()=>{site.close();site.closeAllConnections();api.close();api.closeAllConnections();});
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 t.after(()=>browser.close());
 try{
 for(const attempt of [1,2,3]){
  await t.test('attempt '+attempt,{timeout:7000},async()=>{
   f=fixture();const s=f.s;
   const c=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
   let trace=[],checkpoint='NOT_OBSERVED',strictImmediate=null;
   try{
    await c.route('**/*',route=>{let origin;try{origin=new URL(route.request().url()).origin;}catch{}return origin===SITE||origin===API?route.continue():route.abort();});
    const p=await c.newPage();p.setDefaultTimeout(1000);
    await p.goto(SITE+'/__qa_blank');
    await p.evaluate(user=>{localStorage.setItem('wc-locale','vi');localStorage.setItem('wc:tour:account:'+user.id,'1');
      localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:user.id,refresh_token:'fixture-only',expires_at:Math.floor(Date.now()/1000)+3600,user}));},USER);
    await p.goto(SITE+'/shop',{waitUntil:'domcontentloaded'});
    const initialWallet=p.locator('.wcsv-balance b');
    await until(async()=>await initialWallet.textContent().catch(()=>null)==='60.000','initial wallet');
    await pageTrace(p);
    const d=p.getByRole('dialog',{name:DIALOG,exact:true}), receipt=scope(p,RECEIPT), mode=scope(p,MODE);
    await button(p,'Mua cả bộ · 2.400 Wpoint').click();
    await button(d,'Mua').click();
    await until(()=>s.writes===1,'one explicitly confirmed owner checkout held');
    assert.equal(s.reply,false);assert.equal(await d.isVisible(),true);assert.equal(await exact(receipt,AMOUNT).count(),0);
    f.pause();
    await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
    const paused=exact(mode,PAUSED);
    await paused.waitFor();
    // Preserve original two sequential checks as an explicit separate verdict.
    // Do not treat the later modal close as a pass for this immediate checkpoint.
    assert.equal(await paused.isVisible(),true);
    strictImmediate=await d.count()===0;
    checkpoint=strictImmediate?'PASS':'FAIL';
    // Independent ordering trace may observe an earlier React commit than a Playwright round trip.
    await d.waitFor({state:'hidden'});
    assert.equal(s.reply,false);assert.equal(await exact(receipt,AMOUNT).count(),0);
    f.mark('browser_verified_paused_modal_closed_reply_held');
    f.release();
    await exact(receipt,AMOUNT).waitFor();
    await until(async()=>await initialWallet.textContent().catch(()=>null)===WALLET,'current wallet after receipt');
    f.mark('browser_verified_original_receipt_and_current_wallet');
    assert.equal(await paused.isVisible(),true);
    assert.equal(await d.count(),0);
    assert.equal(s.quotes,1);assert.equal(s.writes,1);assert.equal(s.receipts,0);
    assert.deepEqual(s.legacyOrResolver,[]);assert.deepEqual(s.errors,[]);
    assert.deepEqual(s.ledger,[-CHARGE,CREDIT]);assert.deepEqual(s.grants,[GRANT]);
    assert.equal(s.balance,BEFORE-CHARGE+CREDIT);assert.ok(s.matchingOwnerQuoteRequest);
    trace=await p.evaluate(()=>{window.__b2.sample();return window.__b2.events;});
    const firstPause=trace.findIndex(x=>x.pause), closed=trace.findIndex((x,i)=>i>=firstPause&&!x.dialogOpen), shown=trace.findIndex(x=>x.receipt);
    assert.ok(firstPause!==-1&&closed>=firstPause&&shown>closed);
    if(trace[firstPause].dialogOpen)assert.equal(trace[firstPause].dialogBuyDisabled,true);
    assert.ok(trace.at(-1).wallet);
    rows.push({attempt,controlled_order:'PASS',immediate_original_style_checkpoint:checkpoint,
     first_mutation_snapshot_open_at_pause:trace[firstPause].dialogOpen,
     first_mutation_snapshot_disabled_when_open:trace[firstPause].dialogBuyDisabled,
     pause_to_close_dom_ms:Math.round((trace[closed].ms-trace[firstPause].ms)*100)/100,
     close_to_receipt_dom_ms:Math.round((trace[shown].ms-trace[closed].ms)*100)/100,quotes:s.quotes,checkout:s.writes,
     read_receipt_rpc:s.receipts,legacy_or_resolver:s.legacyOrResolver.length,grants:s.grants.length,
     owner_quote_request_match:s.matchingOwnerQuoteRequest,ledger:s.ledger,wallet:s.balance,fixture_trace:s.trace,dom_trace:trace});
   }catch(e){
    rows.push({attempt,controlled_order:'FAIL',immediate_original_style_checkpoint:checkpoint,
      error:String(e.message).split('\n')[0].replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/ig,'<fixture-id>'),
      quotes:s.quotes,checkout:s.writes,read_receipt_rpc:s.receipts,legacy_or_resolver:s.legacyOrResolver.length,ledger:s.ledger,
      fixture_trace:s.trace,dom_trace:trace});
    throw e;
   }finally{f.release();await c.close();}
  });
 }
 }finally{writeFileSync(process.env.QA_JSON,JSON.stringify({chromium:browser.version(),tree:process.env.QA_TREE,attempts:rows},null,2)+'\n');}
});
