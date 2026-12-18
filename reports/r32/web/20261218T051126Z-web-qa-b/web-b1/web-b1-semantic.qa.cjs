'use strict';
// Isolated, synthetic UI fixture. No external Auth, purchase or account.
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { createServer } = require('node:http');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { chromium } = require(process.env.QA_PLAYWRIGHT);
const serve = require(process.env.QA_STATIC);
const SITE='http://127.0.0.1:43961', API='http://127.0.0.1:43962';
const UID='10201020-1234-4789-8123-111111111111', SKIN='sakura-blossom', CHEST='chest:common';
const user={id:UID,email:'synthetic@local.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}};
const grant=SKIN+':frame', ids=['background','board','pieces','frame'].map(part=>SKIN+':'+part);
const displays={ desktop:{width:1440,height:900}, tablet:{width:768,height:1024}, mobile:{width:390,height:844}, compact:{width:320,height:640} };
const labels={
 'en-US':['Shop purchase mode','Purchase mode could not be verified. New purchases are unavailable for now.'],
 'en-GB':['Shop purchase mode','Purchase mode could not be verified. New purchases are unavailable for now.'],
 vi:['Chế độ mua Shop','Chưa xác minh được chế độ mua. Tạm thời không thể mua mới.'],
 de:['Shop-Kaufmodus','Der Kaufmodus konnte nicht bestätigt werden. Neue Käufe sind vorerst nicht möglich.'],
 'zh-CN':['商店购买模式','无法确认购买模式，暂时无法进行新的购买。'],
 'zh-TW':['商店購買模式','無法確認購買模式，暫時無法進行新的購買。'],
};
const exact=(p,text)=>p.getByText(text,{exact:true});
const browserButton=(p,name)=>p.getByRole('button',{name,exact:true});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(test, msg){ for(let until=Date.now()+6500;Date.now()<until;){if(await test())return;await delay(30);}throw Error('Expected '+msg); }
async function listen(port, fn){const s=createServer(fn);s.listen(port,'127.0.0.1');await once(s,'listening');return s;}
function setup(active,before){
 const s={mode:active,reads:0,quotes:0,checkouts:0,resolvers:0,aborts:0,legacy:0,errors:[],lookupMismatch:0,paid:null,balance:60000,grants:[],ledger:[],quote:null,reveal:false};
 if(before==='pending'||before==='paid'){
  s.intent=randomUUID();s.reveal=before==='paid';if(s.reveal){s.paid=result(s.intent,'chest',CHEST,5000,55000,[grant]);s.balance=55321;s.grants=[grant];s.ledger=[-5000,321];}
 }
 function result(id,kind,itemId,debit,balanceAfter,items){
  return {status:'committed',receipt:kind==='chest'?{requestId:id,chestId:CHEST,chest:'common',skinId:SKIN,prize:'frame',debit,refund:0,balanceAfter,items}:{requestId:id,kind,itemId,debit,items,balanceAfter}};
 }
 const body=(res,status,data)=>res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(data));
 const mock=async (req,res)=>{
  res.setHeader('Access-Control-Allow-Origin',SITE);
  res.setHeader('Access-Control-Allow-Headers','authorization,apikey,x-client-info,content-type,accept,content-profile,prefer,x-supabase-api-version');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  if(req.method==='OPTIONS')return res.writeHead(204).end();
  const uri=new URL(req.url,API).pathname;
  if(uri.startsWith('/socket.io/'))return res.writeHead(404).end();
  if(req.headers.authorization!=='Bearer '+UID)return body(res,401,{code:'fixture_only'});
  if(uri==='/auth/v1/user')return body(res,200,user);
  if(uri==='/rest/v1/wallets')return body(res,200,[{balance:s.balance}]);
  if(uri==='/rest/v1/profiles')return body(res,200,[{id:UID,display_name:'Synthetic QA',rating:1200,equipped_skin:'default',avatar:'auto',frame:'none',wallpaper:'none'}]);
  if(uri==='/rest/v1/wpoint_ledger')return body(res,200,s.ledger.map((delta,i)=>({id:i+1,delta,balance_after:s.balance,reason:'qa',ref:'fixture',created_at:new Date().toISOString()})));
  if(uri==='/rest/v1/user_items')return body(res,200,s.grants.map(item_id=>({item_id})));
  const op=uri.match(/^\/rest\/v1\/rpc\/([^/]+)$/)?.[1];if(!op)return body(res,200,[]);
  let chunks=[];for await (const c of req)chunks.push(c);
  const a=JSON.parse(Buffer.concat(chunks).toString()||'{}');
  if(op==='get_shop_purchase_mode'){
   s.capabilityReads++;
   if(s.mode==='update')return body(res,404,{code:'PGRST202',message:'fixture: capability not installed'});
   return body(res,200,{mode:s.mode,revision:1,checkoutRpc:'checkout_shop_quote_v2',quotesEnabled:s.mode==='quoted_only',resolveEnabled:true});
  }
  if(op==='inbox_summary')return body(res,200,[{friend_requests:0,match_invites:0,unread_messages:0}]);
  if(op==='get_shop'){
   const stamp=new Date(Date.now()+3600000).toISOString();
   return body(res,200,{now:new Date().toISOString(),discount:.2,bundlesEndAt:stamp,singlesEndAt:stamp,chests:[],
    bundles:[{slot:0,skinId:SKIN,rarity:'rare',endsAt:stamp,fullPrice:40000,price:32000,missing:4,parts:ids.map((id,i)=>({id,part:id.split(':')[1],price:[12000,10000,14000,4000][i],owned:false})),extras:[]}],
    singles:[{slot:0,id:SKIN+':board',kind:'skin_part',skinId:SKIN,part:'board',value:'board',rarity:'rare',price:10000,placeholder:false,owned:false},{slot:1,id:CHEST,kind:'chest',skinId:null,part:null,value:'common',rarity:'common',price:5000,placeholder:false,owned:false}]});
  }
  if(op==='get_shop_quote'){
   s.quotes++;assert.equal(s.mode,'quoted_only');assert.equal(a.p_expected_owner,UID);
   const k=a.p_kind, chest=k==='chest';
   const quote={quoteId:randomUUID(),kind:k,itemId:a.p_item_id,price:chest?5000:k==='bundle'?32000:10000,items:chest?[]:k==='bundle'?ids:[a.p_item_id],extras:[],discountBps:k==='bundle'?2000:null,expiresAt:new Date(Date.now()+90000).toISOString(),terms:chest?{chest:'common',odds:{frame:.69,board:.28,pieces:.021,set:.009},duplicateRefundBps:3500,duplicateRefundWp:1750,pool:[SKIN],grantableParts:[grant],ownedParts:[]}:{rarity:'rare',fullPrice:k==='bundle'?40000:10000,itemKind:'skin_part'}};
   s.quote=quote;return body(res,200,{status:'quoted',quote,serverNow:new Date().toISOString()});
  }
  if(op==='checkout_shop_quote_v2'){
   s.checkouts++;assert.equal(s.mode,'quoted_only');assert.equal(a.p_expected_owner,UID);assert.equal(a.p_request_id,s.quote.quoteId);assert.equal(a.p_quote_id,s.quote.quoteId);assert.equal(s.checkouts,1);
   const q=s.quote; s.intent=q.quoteId;s.balance-=q.price;s.grants=q.kind==='chest'?[grant]:q.items;s.ledger=[-q.price];
   s.paid=result(s.intent,q.kind,q.itemId,q.price,s.balance,s.grants);
   if(before==='lose-reply')return body(res,503,{code:'fixture_unanswered'});
   s.reveal=true;return body(res,200,s.paid);
  }
  if(op==='get_chest_receipt'||op==='get_shop_checkout_receipt'){
   s.reads++;if(a.p_request_id!==s.intent)s.lookupMismatch++;
   return body(res,200,a.p_request_id===s.intent?(s.cancelled?{status:'cancelled',requestId:s.intent}:s.reveal&&s.paid||{status:'unknown'}):{status:'unknown'});
  }
  if(op==='resolve_shop_pending'){
   s.resolvers++;assert.equal(a.p_expected_owner,UID);assert.equal(a.p_request_id,s.intent);assert.equal(s.resolvers,1);s.cancelled=true;
   return body(res,200,{status:'cancelled',requestId:s.intent});
  }
  if(['checkout_shop_quote','open_chest','open_chest_with_receipt','buy_skin','buy_bundle','buy_shop_item'].includes(op)) {s.legacy++;return body(res,400,{code:'fixture_no_legacy'});}
  return body(res,200,null);
 };
 return {s,mock};
}
const allCta = p=>p.locator('.wcsv-bundle-foot button.primary,.wcsv-item-buy button.primary');
async function geometric(p, loc, name){
 return loc.evaluate((el,label)=>{
  const rect=el.getBoundingClientRect(), width=document.documentElement.clientWidth;
  const range=document.createRange();range.selectNodeContents(el);
  const rs=[...range.getClientRects()].filter(r=>r.width>0);
  const round=n=>Math.round(n*10)/10;
  return {label,width,docWidth:document.documentElement.scrollWidth,left:round(rect.left),right:round(rect.right),
   top:round(rect.top),bottom:round(rect.bottom),localWidth:el.clientWidth,localScroll:el.scrollWidth,
   textOutsideViewport:rs.filter(r=>r.left<-1||r.right>width+1).length};
 },name);
}
function noHorizontal(g){assert.ok(g.docWidth<=g.width+1&&g.left>=-1&&g.right<=g.width+1&&g.localScroll<=g.localWidth+1&&g.textOutsideViewport===0,JSON.stringify(g));}
async function buttonsWait(p,disabled){
 await wait(async()=>await allCta(p).count()===3,'three Shop CTAs');
 await wait(async()=> (await Promise.all((await allCta(p).all()).map(b=>b.isDisabled()))).every(d=>d===disabled),'expected CTA state');
}
async function seed(p,locale,s,before){
 await p.goto(SITE+'/__qa_blank');
 await p.evaluate(({user,locale,id})=>{
  localStorage.setItem('wc-locale',locale);localStorage.setItem('wc:tour:account:'+user.id,'1');
  localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:user.id,refresh_token:'fixture-token-only',expires_at:Math.floor(Date.now()/1000)+3600,user}));
  if(id)localStorage.setItem('weirdchess:chest-intent:v1:'+user.id,JSON.stringify({requestId:id,chestId:'chest:common'}));
 },{user,locale,id:['pending','paid'].includes(before)?s.intent:null});
}
async function shot(loc,name){await loc.screenshot({animations:'disabled',path:resolve(process.env.QA_OUTPUT,name+'.png')});}
async function ready(p,l){await p.goto(SITE+'/shop',{waitUntil:'domcontentloaded'});await wait(async()=>await p.locator('html').getAttribute('lang')===l,'html.lang '+l);}
function counts(s){return {quotes:s.quotes,checkouts:s.checkouts,reads:s.reads,resolvers:s.resolvers,legacy:s.legacy,aborts:s.aborts,balance:s.balance,grants:s.grants.length,ledger:s.ledger,fixtureErrors:s.errors.length,lookupMismatch:s.lookupMismatch};}

const versions=['base','proposal'];
const dims=[
 {locale:'vi',size:[390,844],dismiss:'Để sau',confirm:'Mở',close:'Đóng',ledger:'Lịch sử Wpoint',summary:'Vật phẩm có thể nhận'},
 {locale:'de',size:[320,640],dismiss:'Später',confirm:'Öffnen',close:'Schließen',ledger:'Wpoint-Verlauf',summary:'Mögliche Gegenstände'},
];
const configs=[];
for(const d of dims){
 for(const terms of ['collapsed','expanded']){
  for(const via of ['escape','dismiss'])configs.push({...d,terms,via,kind:'chest',id:d.locale+'-chest-'+terms+'-'+via});
 }
 for(const via of ['escape','dismiss'])configs.push({...d,terms:'n/a',via,kind:'ledger',id:d.locale+'-ledger-'+via});
}
assert.equal(configs.length,12);
const legacyKeys=['Tab','Tab','Tab','Tab','Shift+Tab','Tab'];
const longKeys=[...Array(9).fill('Tab'),...Array(9).fill('Shift+Tab')];
const result={scope:'Actual Chromium, loopback static and synthetic JS REST only. No real auth, database or purchases.',cases:[]};
async function profile(p){
 return p.evaluate(()=>{
  const active=document.activeElement;
  const ctx=window.qaFocusContext;
  let target;
  if(!active||active===document.body||active===document.documentElement)target='BODY_OR_DOCUMENT';
  else if(active===ctx.opener)target='OPENER';
  else if(active===ctx.dismiss)target=ctx.kind==='chest'?'QUOTE_DISMISS':'LEDGER_CLOSE';
  else if(active===ctx.confirm)target='QUOTE_CONFIRM';
  else if(ctx.dialog.contains(active)&&active.matches('details > summary'))target='TERMS_SUMMARY';
  else if(ctx.dialog.contains(active))target='OTHER_DIALOG_ELEMENT';
  else if(active.matches('.wcsv-head h1'))target='SHOP_HEADING';
  else if(active.matches('button, a[href], input, select, textarea, [tabindex]')&&!active.matches(':disabled,[aria-disabled="true"]'))target='OTHER_INTERACTIVE';
  else target='OTHER_NONINTERACTIVE';
  return {target,documentFocused:document.hasFocus(),dialogOpen:ctx.dialog.open,openerEnabled:ctx.opener.isConnected&&!ctx.opener.disabled,
    summaryExpanded:ctx.dialog.querySelector('details')?.open??null,originalSummaryConnected:ctx.summary?.isConnected??null,isOriginalSummary:ctx.summary?active===ctx.summary:null,tag:active?.tagName??null,ms:Math.round(performance.now()-ctx.start)};
 });
}
async function track(p,label,actions){
 const start=await profile(p);
 const rows=[];
 for(const key of actions){await p.keyboard.press(key);rows.push({key,...await profile(p)});}
 return {label,start,rows};
}
function rpcSummary(s){
 return {capabilityReads:s.capabilityReads,quoteReads:s.quotes,checkouts:s.checkouts,receiptReads:s.reads,resolves:s.resolvers,legacy:s.legacy,
  wallet:s.balance,ledgerCount:s.ledger.length,grantCount:s.grants.length,fixtureErrors:s.errors.length};
}
async function captureGeometry(locator){
 return locator.evaluate(d=>{
  const x=d.getBoundingClientRect(), q=d.querySelector('.wc-dialog-actions'), a=q?.getBoundingClientRect();
  const w=document.documentElement.clientWidth,h=document.documentElement.clientHeight;
  return { viewport:[w,h],docWidth:document.documentElement.scrollWidth,dialog:[x.left,x.top,x.right,x.bottom].map(Math.round),
   horizontalFits:x.left>=-1&&x.right<=w+1&&document.documentElement.scrollWidth<=w+1,
   actionsInViewport:a? a.top>=-1&&a.bottom<=h+1: null };
 });
}
async function one(p,d,s,ob){
 await ready(p,d.locale);await buttonsWait(p,false);
 const dialog=p.locator('dialog.wc-dialog[open]');
 const opener=d.kind==='chest'?allCta(p).nth(2):browserButton(p,d.ledger);
 await opener.focus();await p.keyboard.press('Enter');
 await dialog.waitFor({timeout:7000});
 const dismiss=browserButton(dialog,d.kind==='chest'?d.dismiss:d.close);
 let confirm=null,summary=null;
 if(d.kind==='chest'){
  confirm=browserButton(dialog,d.confirm);
  await wait(()=>confirm.isEnabled().catch(()=>false),'authoritative fixture quote enabled');
  summary=dialog.locator('details > summary');
  assert.equal((await summary.innerText()).trim(),d.summary);
  if(d.terms==='expanded'){await summary.focus();await p.keyboard.press('Enter');}
  assert.equal(await summary.evaluate(el=>el.parentElement.open),d.terms==='expanded');
 }else{assert.equal(await dialog.getByRole('heading').innerText(),d.ledger);}
 const handles={
  kind:d.kind,opener:await opener.elementHandle(),dialog:await dialog.elementHandle(),dismiss:await dismiss.elementHandle(),
  confirm:confirm?await confirm.elementHandle():null,summary:summary?await summary.elementHandle():null
 };
 await p.evaluate(ctx=>{
  ctx.start=performance.now();ctx.nativeClose=null;
  window.qaFocusContext=ctx;
  ctx.dialog.addEventListener('close',()=>{
   const a=document.activeElement;
   ctx.nativeClose={ms:Math.round(performance.now()-ctx.start),target:a===ctx.opener?'OPENER':a===document.body?'BODY_OR_DOCUMENT':a?.matches('.wcsv-head h1')?'SHOP_HEADING':'OTHER',documentFocused:document.hasFocus(),openerEnabled:ctx.opener.isConnected&&!ctx.opener.disabled};
  },{once:true});
 },handles);
 await dismiss.focus();ob.geometry=await captureGeometry(dialog);
 ob.legacy=await track(p,'legacy-six-key-sample',legacyKeys);
 await dismiss.focus();
 ob.directional=await track(p,'nine-tab-then-nine-shift-tab',longKeys);
 await dismiss.focus();
 ob.reverseProbe=await track(p,'one-shift-tab-from-dismiss',['Shift+Tab']);
 await dismiss.focus();
 ob.forwardProbe=await track(p,'one-tab-from-dismiss',['Tab']);
 const all=[...ob.directional.rows];
 const paneTargets=new Set(all.map(x=>x.target));
 ob.movement={reachedDismiss:paneTargets.has(d.kind==='chest'?'QUOTE_DISMISS':'LEDGER_CLOSE'),
  reachedConfirm:d.kind==='chest'?paneTargets.has('QUOTE_CONFIRM'):null,
  reachedSummary:d.kind==='chest'?paneTargets.has('TERMS_SUMMARY'):null,
  interactiveBackground:all.some(x=>x.target==='OTHER_INTERACTIVE'),
  bodyWhileOpen:all.filter(x=>x.target==='BODY_OR_DOCUMENT'&&x.dialogOpen).length};
 ob.legacyActions={reachedDismiss:ob.legacy.rows.some(x=>x.target===(d.kind==='chest'?'QUOTE_DISMISS':'LEDGER_CLOSE')),
   reachedConfirm:d.kind==='chest'&&ob.legacy.rows.some(x=>x.target==='QUOTE_CONFIRM')};
 if(d.via==='escape'){if(confirm)await confirm.focus();else await dismiss.focus();await p.keyboard.press('Escape');}
 else{await dismiss.focus();await p.keyboard.press('Enter');}
 ob.afterKey=await profile(p);
 await dialog.waitFor({state:'hidden',timeout:7000});
 ob.firstClosed=await profile(p);
 await delay(250);
 ob.settled=await profile(p);
 ob.nativeClose=await p.evaluate(()=>window.qaFocusContext.nativeClose);
 const directionOK=ob.movement.reachedDismiss&&!ob.movement.interactiveBackground&&(d.kind==='ledger'||ob.movement.reachedConfirm&&ob.movement.reachedSummary);
 ob.keyboardStatus=directionOK?'PASS':'FAIL';
 ob.restoreStatus=ob.settled.target==='OPENER'?'PASS':ob.settled.target==='SHOP_HEADING'?'FALLBACK':'FAIL';
 assert.equal(ob.settled.dialogOpen,false);
 assert.equal(ob.settled.openerEnabled,true);
 assert.equal(s.quotes,d.kind==='chest'?1:0);
 assert.equal(s.checkouts+s.resolvers+s.legacy+s.reads,0);
 assert.equal(s.balance,60000);
 assert.deepEqual(s.ledger,[]);assert.deepEqual(s.grants,[]);assert.deepEqual(s.errors,[]);
}
async function runB1(){
 const interfaces=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(line=>line.split(':')[0].trim());
 assert.deepEqual(interfaces,['lo']);
 assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 const roots={base:process.env.QA_BASE_DIST,proposal:process.env.QA_CANDIDATE_DIST};
 assert.ok(roots.base&&roots.proposal);
 let active,safeDist;
 const site=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>QA setup</title>'):serve(q,r,{public:resolve(safeDist),rewrites:[{source:'**',destination:'/index.html'}]}));
 const api=await listen(43962,(q,r)=>active.mock(q,r).catch(err=>{active.s.errors.push(err.message);if(!r.headersSent)r.writeHead(500);r.end();}));
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 result.chromium=browser.version();
 try {
  for(let j=0;j<configs.length;j++){
   const d=configs[j];
   if(d.kind!=='chest'||d.via!=='escape')continue;
   for(const tree of (j%2?versions.slice().reverse():versions)){
    if(process.env.QA_ONLY && !d.id.includes(process.env.QA_ONLY))continue;
    safeDist=roots[tree];active=setup('quoted_only');const {s}=active;s.capabilityReads=0;
    const ctx=await browser.newContext({viewport:{width:d.size[0],height:d.size[1]},hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',locale:d.locale});
    const ob={};let status='OBSERVED';
    try{
     await ctx.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.origin!==SITE&&u.origin!==API)return route.abort();
      return route.continue();
     });
     const p=await ctx.newPage();p.setDefaultTimeout(7000);await p.bringToFront();
     await seed(p,d.locale,s);
     await one(p,d,s,ob);
    }catch(e){status='QA_ERROR';ob.error=String(e.message).split('\n')[0];ob.diagnostic=String(e.stack);}
    finally{await ctx.close();}
    result.cases.push({id:d.id,locale:d.locale,viewport:d.size,kind:d.kind,terms:d.terms,via:d.via,tree,status,...ob,rpc:rpcSummary(s)});
    console.log(status,tree,d.id,ob.keyboardStatus||'',ob.restoreStatus||'',ob.settled?.target||'',ob.error||'');
   }
  }
 }finally{
  writeFileSync(resolve(process.env.QA_OUTPUT,'results.raw.json'),JSON.stringify(result,null,2)+'\n');
  await browser.close();for(const x of [api,site]){x.closeAllConnections();x.close();}
 }
 process.exitCode=result.cases.some(c=>c.status==='QA_ERROR')?1:0;
}
runB1().catch(e=>{console.error(e);process.exit(1);});

