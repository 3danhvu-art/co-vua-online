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
   s.modeHits++;if(s.holdMode)await s.holdMode.promise;s.modeReplies++;
   if(s.mode==='update')return body(res,404,{code:'PGRST202',message:'fixture: capability not installed'});
   return body(res,200,{mode:s.mode,revision:s.revision,checkoutRpc:'checkout_shop_quote_v2',quotesEnabled:s.mode==='quoted_only',resolveEnabled:true});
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
   const quote={quoteId:randomUUID(),kind:k,itemId:a.p_item_id,price:chest?(s.price??5000):k==='bundle'?32000:10000,items:chest?[]:k==='bundle'?ids:[a.p_item_id],extras:[],discountBps:k==='bundle'?2000:null,expiresAt:new Date(Date.now()+(s.ttl??90000)).toISOString(),terms:chest?{chest:'common',odds:{frame:.69,board:.28,pieces:.021,set:.009},duplicateRefundBps:3500,duplicateRefundWp:1750,pool:[SKIN],grantableParts:[grant],ownedParts:[]}:{rarity:'rare',fullPrice:k==='bundle'?40000:10000,itemKind:'skin_part'}};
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

const dims={
 vi:{width:390,height:844,summary:'Vật phẩm có thể nhận',terms:'Điều khoản được báo giá',dismiss:'Để sau',confirm:'Mở'},
 de:{width:320,height:640,summary:'Mögliche Gegenstände',terms:'Angebotsbedingungen',dismiss:'Später',confirm:'Öffnen'},
};
const sameCases=['vi','de'].flatMap(locale=>['escape','later'].map(via=>({id:locale+'-same-'+via,locale,via,caseType:'same'})));
const controls=[['vi','revision-price'],['de','pause-reopen'],['vi','unknown'],['de','expiry'],['de','missing-revision']].map(([locale,caseType])=>({id:locale+'-'+caseType,locale,caseType,via:'escape'}));
const panel=(p,d)=>p.getByRole('region',{name:d.terms,exact:true});
const dlg=p=>p.locator('dialog.wc-dialog[open]');
async function status(p,d,old){
 return p.evaluate(({label,saved})=>{
  const pop=document.querySelector('dialog.wc-dialog[open]');
  const terms=pop?.querySelector('section[aria-label="'+label+'"]');
  const summary=terms?.querySelector('details > summary');
  const active=document.activeElement;
  return {terms:Boolean(terms),open:summary?.parentElement?.open??null,sameNode:summary===saved,
   oldConnected:saved?.isConnected??null,focusOnSummary:active===summary,
   currentDialog:pop?.open??false,confirmDisabled:pop?.querySelector('.wc-dialog-actions button.primary')?.disabled??null};
 },{label:d.terms,saved:old});
}
function hold(s){
 const gate={};gate.promise=new Promise(resolve=>{gate.release=resolve;});s.holdMode=gate;return gate;
}
async function start(c,p,s,ob){
 const d=dims[c.locale];
 await ready(p,c.locale);await buttonsWait(p,false);
 const trigger=allCta(p).nth(2);
 await trigger.focus();await p.keyboard.press('Enter');
 const buy=browserButton(dlg(p),d.confirm);
 await wait(()=>buy.isEnabled().catch(()=>false),'valid initial quote');
 const summary=panel(p,d).locator('details > summary');
 assert.equal((await summary.innerText()).trim(),d.summary);
 const intro=await summary.elementHandle();
 await summary.focus();await p.keyboard.press('Enter');
 ob.before=await status(p,d,intro);
 assert.equal(ob.before.open,true);assert.equal(ob.before.focusOnSummary,true);assert.equal(ob.before.confirmDisabled,false);
 return {d,buy,intro,trigger};
}
async function startReread(p,s){
 const before=s.modeHits;const g=hold(s);
 try{await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await wait(()=>s.modeHits>before,'mode reread request held in mock');return g;}
 catch(error){g.release();throw error;}
}
async function release(s,g){
 const prev=s.modeReplies;g.release();s.holdMode=null;
 await wait(()=>s.modeReplies>prev,'mock capability reply sent');
}
async function noWriteDismiss(c,p,s,ob,h){
 const d=h.d;
 if(c.via==='escape')await p.keyboard.press('Escape');
 else{await browserButton(dlg(p),d.dismiss).focus();await p.keyboard.press('Enter');}
 await dlg(p).waitFor({state:'hidden',timeout:7000});
 await wait(()=>h.trigger.evaluate(el=>el===document.activeElement).catch(()=>false) || false,'closed UI focus stable');
 ob.dismissed=true;ob.returnTarget='OPENER';
 assert.equal(s.checkouts+s.resolvers+s.reads+s.legacy,0);assert.equal(s.balance,60000);
 assert.deepEqual(s.ledger,[]);assert.deepEqual(s.grants,[]);
}
async function one(c,p,s,ob){
 s.revision=c.caseType==='missing-revision'?null:1;
 if(c.caseType==='expiry')s.ttl=2200;
 const h=await start(c,p,s,ob);const {d,buy,intro}=h;
 const g=await startReread(p,s);
 try{
  await wait(()=>buy.isDisabled().catch(()=>false),'confirm blocked while read pending');
  ob.during=await status(p,d,intro);
  assert.equal(ob.during.confirmDisabled,true);
  assert.equal(s.quotes,1);
  if(c.caseType==='same'){
   await release(s,g);await wait(()=>buy.isEnabled().catch(()=>false),'same mode and epoch verified');
   ob.after=await status(p,d,intro);
   ob.retained=ob.during.terms&&ob.during.open&&ob.during.sameNode&&ob.during.focusOnSummary&&ob.after.terms&&ob.after.open&&ob.after.sameNode&&ob.after.focusOnSummary;
   ob.qualifies=ob.retained;assert.equal(s.quotes,1);
  }else{
   if(c.caseType==='expiry'){
    const ms=Date.parse(s.quote.expiresAt)-Date.now()+1100;if(ms>0)await delay(ms);
    ob.expiredDuring=await status(p,d,intro);
    assert.equal(ob.expiredDuring.terms,false);
   }
   if(c.caseType==='revision-price'){s.revision=2;s.price=6000;}
   if(c.caseType==='pause-reopen'){s.mode='paused';s.revision=2;}
   if(c.caseType==='unknown'){s.mode='unknown';s.revision=null;}
   await release(s,g);
   await wait(async()=>{
    const z=await status(p,d,intro);
    return !z.terms&&z.confirmDisabled===true;
   },'invalidation removes old details and keeps confirm disabled');
   ob.after=await status(p,d,intro);assert.equal(s.quotes,1);
   if(c.caseType==='pause-reopen'||c.caseType==='unknown'){
    const hits=s.modeReplies;
    s.mode='quoted_only';s.revision=3;
    await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await wait(()=>s.modeReplies>hits,'allowed state after explicit reread');
   }
   const requestNew=dlg(p).locator('.wc-dialog-actions button').nth(1);
   await wait(async()=>await dlg(p).locator('.wc-dialog-actions button').count()===3&&await requestNew.isEnabled(),'fresh quote control, no auto fetch');
   ob.beforeFresh=await status(p,d,intro);
   assert.equal(ob.beforeFresh.terms,false);assert.equal(ob.beforeFresh.confirmDisabled,true);assert.equal(s.quotes,1);
   // A read-only refresh with explicit keyboard confirmation of the refresh control, never a purchase.
   if(c.caseType==='expiry')s.ttl=90000;
   await requestNew.focus();await p.keyboard.press('Enter');
   await wait(()=>buy.isEnabled().catch(()=>false),'second legitimate explicit quote read');
   ob.fresh=await status(p,d,intro);
   assert.equal(s.quotes,2);assert.equal(ob.fresh.open,false);assert.equal(ob.fresh.sameNode,false);
   if(c.caseType==='revision-price'){
    assert.match(await panel(p,d).innerText(),/6[.,]000/);
    assert.doesNotMatch(await panel(p,d).innerText(),/5[.,]000/);
    ob.freshPrice=6000;
   }
   ob.qualifies=true;
  }
 }finally{g.release();s.holdMode=null;}
 // Closing is examined independently of disclosures, and may run while availability rechecks.
 if(c.via==='escape'){
  await browserButton(dlg(p),d.dismiss).focus();
 }
 await noWriteDismiss(c,p,s,ob,h);
}
async function runC1(){
 const interfaces=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(line=>line.split(':')[0].trim());
 assert.deepEqual(interfaces,['lo']);assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 let active;
 const ftp=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>QA setup</title>'):serve(q,r,{public:resolve(process.env.QA_WEB_DIST),rewrites:[{source:'**',destination:'/index.html'}]}));
 const api=await listen(43962,(q,r)=>active.mock(q,r).catch(err=>{active.s.errors.push(err.message);if(!r.headersSent)r.writeHead(500);r.end();}));
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 const result={chromium:browser.version(),phase:process.env.QA_PHASE,scope:'Loopback fixture, ordinary Shop UI. No real Auth/RPC/checkout.',cases:[]};
 try{
  const scenarios=process.env.QA_PHASE==='base'?sameCases:[...sameCases,...controls];
  for(const c of scenarios){
   active=setup('quoted_only');const {s}=active;
   s.modeHits=0;s.modeReplies=0;
   const env=dims[c.locale];const ctx=await browser.newContext({viewport:{width:env.width,height:env.height},locale:c.locale,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
   const ob={};let classification='PASS';
   try{
    await ctx.route('**/*',route=>{const u=new URL(route.request().url());return u.origin===SITE||u.origin===API?route.continue():route.abort();});
    const p=await ctx.newPage();p.setDefaultTimeout(7000);
    await seed(p,c.locale,s);
    await one(c,p,s,ob);
    if(!ob.qualifies)classification='FAIL';
   }catch(e){classification='QA_ERROR';ob.error=String(e.message).split('\n')[0];ob.privateTrace=String(e.stack);}
   finally{await ctx.close();}
   result.cases.push({...c,viewport:[env.width,env.height],classification,...ob,counters:{modeReads:s.modeHits,modeReplies:s.modeReplies,quotes:s.quotes,checkout:s.checkouts,receiptReads:s.reads,resolver:s.resolvers,legacy:s.legacy,ledger:s.ledger.length,grants:s.grants.length,wallet:s.balance,errors:s.errors.length}});
   console.log(classification,c.id,ob.error||'');
  }
 }finally{
  writeFileSync(resolve(process.env.QA_OUTPUT,'result.raw.json'),JSON.stringify(result,null,2)+'\n');
  await browser.close();for(const server of [ftp,api]){server.closeAllConnections();server.close();}
 }
 process.exitCode=result.cases.some(r=>r.classification!=='PASS')?1:0;
}
runC1().catch(e=>{console.error(e);process.exit(1);});

