'use strict';
const assert = require('node:assert/strict');
const {once} = require('node:events');
const {randomUUID} = require('node:crypto');
const {createServer} = require('node:http');
const {readFileSync,writeFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {test} = require('node:test');
const {chromium} = require(process.env.QA_PLAYWRIGHT);
const serve = require(process.env.QA_STATIC);
const SITE='http://127.0.0.1:43961', API='http://127.0.0.1:43962';
const UID='10201020-1234-4789-8123-111111111111', CHEST='chest:common', SKIN='sakura-blossom';
const authUser={id:UID,aud:'authenticated',role:'authenticated',email:'fixture@local.invalid',user_metadata:{},app_metadata:{}};
const UK_US={
 mode:'Shop purchase mode', network:'Purchase mode could not be verified. New purchases are unavailable for now.',
 update:'An update is required for purchases. You can still check receipts.', paused:'Shop purchases are paused. You can still check receipts.',
 receipt:'Chest receipt', pending:'Checking this chest opening.', check:'Check again', end:'End waiting', title:'End waiting for this purchase?',
 later:'Not now', confirm:'Confirm end waiting', cancelled:'Waiting ended. No Wpoint was charged for this request.',
};
const copy={
 'en-US':UK_US,
 'en-GB':UK_US,
 vi:{mode:'Chế độ mua Shop',network:'Chưa xác minh được chế độ mua. Tạm thời không thể mua mới.',
     update:'Cần cập nhật để mua hàng. Bạn vẫn có thể tra cứu biên nhận.',paused:'Shop đang tạm dừng mua. Bạn vẫn có thể kiểm tra biên nhận.',
     receipt:'Biên nhận mở hòm',pending:'Đang đối soát lần mở này.',check:'Kiểm tra lại',end:'Kết thúc chờ',title:'Kết thúc chờ giao dịch?',
     later:'Để sau',confirm:'Xác nhận kết thúc chờ',cancelled:'Đã kết thúc chờ. Lần này không bị trừ Wpoint.'},
 de:{mode:'Shop-Kaufmodus',network:'Der Kaufmodus konnte nicht bestätigt werden. Neue Käufe sind vorerst nicht möglich.'},
 'zh-CN':{mode:'商店购买模式',network:'无法确认购买模式，暂时无法进行新的购买。'},
 'zh-TW':{mode:'商店購買模式',network:'無法確認購買模式，暫時無法進行新的購買。'},
};
const forbidden=new Set(['get_shop_quote','checkout_shop_quote_v2','checkout_shop_quote','open_chest_with_receipt','open_chest','buy_skin','buy_bundle','buy_shop_item']);
const results=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function measured(predicate,label,ms=6000){
 for(const end=Date.now()+ms;Date.now()<end;){if(await predicate())return;await pause(25);}
 throw Error('Missing observation: '+label);
}
function shelf(){
 const end=new Date(Date.now()+3600000).toISOString();
 return {now:new Date().toISOString(),discount:.2,bundlesEndAt:end,singlesEndAt:end,chests:[],
 bundles:[{slot:0,skinId:SKIN,rarity:'rare',endsAt:end,fullPrice:40000,price:32000,missing:4,parts:['background','board','pieces','frame'].map((part,i)=>({id:SKIN+':'+part,part,price:[12000,10000,14000,4000][i],owned:false})),extras:[]}],
 singles:[{slot:0,id:SKIN+':board',kind:'skin_part',skinId:SKIN,part:'board',value:'board',rarity:'rare',price:10000,placeholder:false,owned:false},
 {slot:1,id:CHEST,kind:'chest',skinId:null,part:null,value:'common',rarity:'common',price:5000,placeholder:false,owned:false}]};
}
function fixture(transport, pending){
 const state={transport,requestId:pending?randomUUID():null,cancelled:false,modeHTTP:0,networkAborts:0,receiptReads:0,resolves:0,
  matchingLookups:0,confirmedScopeMatched:false,balance:60000,ledger:[],grants:[],forbidden:[],errors:[]};
 const json=(r,status,body)=>r.writeHead(status,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(body));
 async function handle(q,r){
   r.setHeader('Access-Control-Allow-Origin',SITE);
   r.setHeader('Access-Control-Allow-Headers','authorization,apikey,x-client-info,content-type,accept,content-profile,prefer,x-supabase-api-version');
   r.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
   if(q.method==='OPTIONS')return r.writeHead(204).end();
   const path=new URL(q.url,API).pathname;
   if(path.startsWith('/socket.io/'))return r.writeHead(404).end();
   if(q.headers.authorization!=='Bearer '+UID)return json(r,401,{code:'fixture_only'});
   if(path==='/auth/v1/user')return json(r,200,authUser);
   if(path==='/rest/v1/wallets')return json(r,200,[{balance:state.balance}]);
   if(path==='/rest/v1/profiles')return json(r,200,[{id:UID,display_name:'Synthetic QA',rating:1200,equipped_skin:'default',avatar:'auto',frame:'none',wallpaper:'none'}]);
   if(path==='/rest/v1/wpoint_ledger')return json(r,200,state.ledger);
   if(path==='/rest/v1/user_items')return json(r,200,state.grants);
   const op=path.match(/^\/rest\/v1\/rpc\/([^/]+)$/)?.[1];
   if(!op)return json(r,200,[]);
   const chunks=[];for await(const c of q)chunks.push(c);
   const args=JSON.parse(Buffer.concat(chunks).toString()||'{}');
   if(forbidden.has(op)){state.forbidden.push(op);return json(r,409,{code:'fixture_forbidden_purchase_or_quote'});}
   if(op==='get_shop')return json(r,200,shelf());
   if(op==='inbox_summary')return json(r,200,[{friend_requests:0,match_invites:0,unread_messages:0}]);
   if(op==='get_shop_purchase_mode'){
     state.modeHTTP++;
     if(transport==='network')throw Error('Unexpected HTTP capability request in network abort case');
     if(transport==='missing')return json(r,404,{code:'PGRST202',message:'Fixture capability RPC not present'});
     return json(r,200,{mode:'paused',revision:1,checkoutRpc:'checkout_shop_quote_v2',quotesEnabled:false,resolveEnabled:true});
   }
   if(op==='get_chest_receipt'){
     state.receiptReads++;
     if(args.p_request_id!==state.requestId || !state.requestId)throw Error('Receipt lookup was not for the seeded fixture intent');
     state.matchingLookups++;
     return json(r,200,state.cancelled?{status:'cancelled',requestId:state.requestId}:{status:'unknown'});
   }
   if(op==='resolve_shop_pending'){
     state.resolves++;
     if(!state.requestId || args.p_request_id!==state.requestId || args.p_expected_owner!==UID)throw Error('Confirmation was not for matching fixture owner and request');
     state.confirmedScopeMatched=true;
     state.cancelled=true;
     return json(r,200,{status:'cancelled',requestId:state.requestId});
   }
   return json(r,200,null);
 }
 return {state,handle};
}
async function listen(port,h){
 const server=createServer(h);server.listen(port,'127.0.0.1');await once(server,'listening');return server;
}
const exact=(target,value)=>target.getByText(value,{exact:true});
const button=(target,value)=>target.getByRole('button',{name:value,exact:true});
const stateSummary=(s)=>({networkAborts:s.networkAborts,capabilityHTTP:s.modeHTTP,receiptReads:s.receiptReads,resolveCalls:s.resolves,
 matchingReceiptReads:s.matchingLookups,confirmedScopeMatched:s.confirmedScopeMatched,fixtureCancellation:s.cancelled,
 quoteAndPurchaseCalls:s.forbidden.length,mockWallet:s.balance,mockLedgerRows:s.ledger.length,mockGrants:s.grants.length,
 fixtureErrors:s.errors.length});
function noPurchase(s){
 assert.deepEqual(s.forbidden,[]);assert.equal(s.balance,60000);assert.deepEqual(s.ledger,[]);assert.deepEqual(s.grants,[]);assert.deepEqual(s.errors,[]);
}
async function blocked(page,locale){
 const all=page.locator('.wcsv-bundle-foot button.primary,.wcsv-item-buy button.primary');
 await measured(async()=>await all.count()===3,'bundle + single + chest controls visible');
 assert.equal(await all.count(),3);
 for(const action of await all.all())assert.ok(await action.isDisabled());
 const wallet=page.locator('.wcsv-balance b').first(), expected=new Intl.NumberFormat(locale).format(60000);
 await measured(async()=>await wallet.textContent().catch(()=>null)===expected,'current wallet displayed');
}
async function seed(page,locale,s){
 await page.goto(SITE+'/__qa_blank');
 await page.evaluate(({user,locale,requestId,offer})=>{
   localStorage.setItem('wc-locale',locale);
   localStorage.setItem('wc:tour:account:'+user.id,'1');
   localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:user.id,refresh_token:'fixture-session',
     expires_at:Math.floor(Date.now()/1000)+3600,user}));
   if(requestId)localStorage.setItem('weirdchess:chest-intent:v1:'+user.id,JSON.stringify({requestId,chestId:offer}));
 },{user:authUser,locale,requestId:s.requestId,offer:CHEST});
}
async function cases(page,locale,config,s){
 const labels=copy[locale],banner=page.getByRole('region',{name:labels.mode,exact:true});
 await page.goto(SITE+'/shop',{waitUntil:'domcontentloaded'});
 await measured(async()=>await page.locator('html').getAttribute('lang')===locale,'exact document locale including fallback');
 await exact(banner,labels[config.transport]).waitFor({timeout:7000});
 for(const other of ['network','missing','paused']){
   if(other!==config.transport && labels[other])assert.equal(await exact(banner,labels[other]).count(),0);
 }
 await blocked(page,locale);noPurchase(s);
 if(config.transport==='network'){assert.ok(s.networkAborts>=1);assert.equal(s.modeHTTP,0);}
 else{assert.ok(s.modeHTTP>=1);assert.equal(s.networkAborts,0);}
 if(config.image)await banner.screenshot({path:config.image,timeout:5000,animations:'disabled'});
 if(!config.pending){
   assert.equal(s.receiptReads,0);assert.equal(s.resolves,0);assert.equal(s.cancelled,false);
   return {exactNotice:labels[config.transport]};
 }
 const receipt=page.getByRole('region',{name:labels.receipt,exact:true});
 await exact(receipt,labels.pending).waitFor({timeout:7000});
 await measured(()=>s.receiptReads>=1,'authenticated automatic read');
 const beforeCheck=s.receiptReads;
 await button(receipt,labels.check).click({timeout:5000});
 await measured(()=>s.receiptReads===beforeCheck+1,'exact one explicit receipt check');
 assert.equal(s.resolves,0);assert.equal(s.cancelled,false);noPurchase(s);
 const modal=page.getByRole('dialog',{name:labels.title,exact:true});
 await button(receipt,labels.end).click({timeout:5000});
 await modal.waitFor({timeout:5000});assert.equal(s.resolves,0);
 await button(modal,labels.later).click({timeout:5000});
 await modal.waitFor({state:'hidden',timeout:5000});
 await exact(receipt,labels.pending).waitFor({timeout:5000});
 assert.equal(s.receiptReads,beforeCheck+1);assert.equal(s.resolves,0);assert.equal(s.cancelled,false);noPurchase(s);
 await button(receipt,labels.end).click({timeout:5000});
 await modal.waitFor({timeout:5000});assert.equal(s.resolves,0);
 await button(modal,labels.confirm).click({timeout:5000});
 await exact(receipt,labels.cancelled).waitFor({timeout:7000});
 assert.equal(s.resolves,1);assert.ok(s.confirmedScopeMatched&&s.cancelled);noPurchase(s);
 const beforeReload=s.receiptReads;
 await page.reload({waitUntil:'domcontentloaded'});
 await exact(banner,labels[config.transport]).waitFor({timeout:7000});
 await exact(receipt,labels.cancelled).waitFor({timeout:7000});
 await measured(()=>s.receiptReads>beforeReload,'read-only reload of cancelled status');
 assert.equal(s.resolves,1);await blocked(page,locale);noPurchase(s);
 return {exactNotice:labels[config.transport],explicitReceiptCheckOnly:true,dismissWithoutCall:true,reloadOnlyRead:true};
}
test('DB34 proposed copy only: Chromium synthetic UI acceptance',{timeout:175000},async t=>{
 const devices=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(line=>line.split(':')[0].trim());
 assert.deepEqual(devices,['lo']);
 assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 // Distinguish the unchanged missing-RPC banner from the new unknown copy.
 for(const l of ['en-US','vi'])copy[l].missing=copy[l].update;
 for(const l of Object.keys(copy))assert.ok(copy[l].network);
 let active;
 const site=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>QA setup</title>'):
   serve(q,r,{public:resolve(process.env.QA_WEB_DIST),rewrites:[{source:'**',destination:'/index.html'}]}));
 const api=await listen(43962,(q,r)=>active.handle(q,r).catch(error=>{
   active.state.errors.push(error.message);if(!r.headersSent)r.writeHead(500);r.end();
 }));
 t.after(()=>{site.close();site.closeAllConnections();api.close();api.closeAllConnections();});
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 t.after(()=>browser.close());
 const scenarios=[
  {locale:'en-US',transport:'network',pending:true,image:'network-en-US.png'},
  {locale:'vi',transport:'network',pending:true,image:'network-vi.png'},
  {locale:'de',transport:'network'}, {locale:'zh-CN',transport:'network'}, {locale:'zh-TW',transport:'network'},
  {locale:'en-GB',transport:'network'},
  {locale:'en-US',transport:'missing'}, {locale:'vi',transport:'missing'},
  {locale:'en-US',transport:'paused'}, {locale:'vi',transport:'paused'},
 ];
 try{
 for(const scenario of scenarios){
   const {locale,transport}=scenario,id=transport+'-'+locale;
   await t.test(id,{timeout:20000},async()=>{
     const f=fixture(transport,scenario.pending);active=f;
     const context=await browser.newContext({viewport:{width:1120,height:760},serviceWorkers:'block',reducedMotion:'reduce'});
     try {
       await context.route('**/*',route=>{
         let url;try{url=new URL(route.request().url());}catch{return route.abort();}
         if(url.origin!==SITE && url.origin!==API)return route.abort();
         if(transport==='network' && url.origin===API && url.pathname==='/rest/v1/rpc/get_shop_purchase_mode'){
           f.state.networkAborts++;return route.abort('failed');
         }
         return route.continue();
       });
       const page=await context.newPage();
       await seed(page,locale,f.state);
       const observation=await cases(page,locale,scenario,f.state);
       results.push({id,status:'PASS',locale,transport,...observation,...stateSummary(f.state)});
     }catch(error){
       results.push({id,status:'FAIL',locale,transport,error:String(error.message).split('\n')[0],...stateSummary(f.state)});throw error;
     }finally{await context.close();}
   });
 }
 }finally{
  writeFileSync('copy-browser-results.json',JSON.stringify({chromium:browser.version(),scope:'actual Chromium and exact built Web; authenticated fixture / mock wallet+ledger+grants; no PostgreSQL, real authentication, deployment or client migration',cases:results},null,2)+'\n');
 }
});
