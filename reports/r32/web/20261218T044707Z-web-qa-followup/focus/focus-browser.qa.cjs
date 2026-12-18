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
   if(s.holdMode)await s.holdMode;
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
const scenarios=[];
for(const display of ['desktop','tablet','mobile'])for(const locale of [...Object.keys(labels),'xx-Invalid']){
 const effective=locale==='xx-Invalid'?'en-US':locale;
 scenarios.push({id:display+'-unknown-'+locale,display,locale,mode:'network',expect:'Exact '+effective+' unknown banner; 3 disabled CTAs; no page/banner horizontal overflow; no checkout',async test(p,s){
  await ready(p,effective);
  const [mode,text]=labels[effective], banner=p.getByRole('region',{name:mode,exact:true});
  await exact(banner,text).waitFor({timeout:7000});await buttonsWait(p,true);
  const g=await geometric(p,banner,'mode banner');noHorizontal(g);
  assert.ok(s.aborts>0);assert.equal(s.quotes+s.checkouts+s.resolvers,0);
  if(display==='mobile'&&locale==='de')await shot(banner,'mobile-de-unknown');
  if(display==='tablet'&&locale==='zh-TW')await shot(banner,'tablet-zh-TW-unknown');
  return {effective,text,geometry:g,disabledCTAs:3};
 }});
}
for(const [display,locale,mode,before] of [['tablet','en-US','update',undefined],['mobile','vi','paused','paid'],['mobile','vi','network','pending']]){
 const localized=locale==='vi', bannerText=mode==='paused'?'Shop đang tạm dừng mua. Bạn vẫn có thể kiểm tra biên nhận.':mode==='update'?'An update is required for purchases. You can still check receipts.':labels[locale][1];
 scenarios.push({id:display+'-'+mode+(before?'-'+before:''),display,locale,mode,before,
 expect:before==='paid'?'Paused plus exact paid chest receipt and independent current wallet; no write':before==='pending'?'Unknown plus active read-only check; Escape and explicit dismiss no write; only explicit confirm resolves once':'Update banner distinct and no buying',
 async test(p,s){
  await ready(p,locale);const banner=p.getByRole('region',{name:labels[locale][0],exact:true});await exact(banner,bannerText).waitFor({timeout:7000});await buttonsWait(p,true);
  const g=await geometric(p,banner,'mode banner');noHorizontal(g);
  const receipt=p.getByRole('region',{name:localized?'Biên nhận mở hòm':'Chest receipt',exact:true});
  if(before==='paid'){
   await receipt.getByText(/Khung bàn cờ Anh đào/).first().waitFor({timeout:7000});
   await wait(async()=>await p.locator('.wcsv-balance b').innerText()===new Intl.NumberFormat(locale).format(55321),'current wallet 55321');
   assert.equal(s.checkouts+s.resolvers,0);await shot(receipt,'mobile-vi-paid-paused');
  }
  if(before==='pending'){
   await exact(receipt,'Đang đối soát lần mở này.').waitFor({timeout:7000});
   await shot(receipt,'mobile-vi-pending');
   const b=browserButton(receipt,'Kiểm tra lại');const beforeRead=s.reads;await b.click();await wait(()=>s.reads===beforeRead+1,'one explicit read');
   const end=browserButton(receipt,'Kết thúc chờ');await end.click();
   const dialog=p.getByRole('dialog',{name:'Kết thúc chờ giao dịch?',exact:true});
   await dialog.waitFor();await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert.equal(s.resolvers,0);
   await end.click();await browserButton(dialog,'Để sau').click();await dialog.waitFor({state:'hidden'});assert.equal(s.resolvers,0);
   await end.click();await browserButton(dialog,'Xác nhận kết thúc chờ').click();
   await exact(receipt,'Đã kết thúc chờ. Lần này không bị trừ Wpoint.').waitFor({timeout:7000});
   assert.equal(s.resolvers,1);assert.equal(s.balance,60000);
  }
  assert.equal(s.quotes+s.checkouts,0);return {text:bannerText,geometry:g,disabledCTAs:3};
 }});
}
for(const [display,locale,offer,before] of [['desktop','en-US',0,undefined],['tablet','en-US',1,undefined],['mobile','vi',2,'lose-reply'],['compact','de',2,undefined]]){
 scenarios.push({id:display+'-confirm-'+['bundle','item','chest'][offer],display,locale,mode:'quoted_only',before,
 expect:display==='compact'?'Chest quote dialog and confirmation controls fit horizontally; non-destructive close available':'Quote and controls fit; Escape/dismiss do not buy; one explicit V2 confirmation; exact pending receipt resolves by read only when applicable',
 async test(p,s){
  const obs={};
  s.observed=obs;
  await ready(p,locale);await buttonsWait(p,false);
  const trigger=allCta(p).nth(offer);const d=p.getByRole('dialog');
  const confirm=d.locator('.wc-dialog-actions .primary');const later=d.locator('.wc-dialog-actions [data-autofocus]');
  await trigger.focus();await p.keyboard.press('Enter');
  await d.waitFor({timeout:7000});await wait(()=>confirm.isEnabled().catch(()=>false),'quote available; confirmation enabled');
  await delay(180);
  const g=await geometric(p,d,'quote dialog');obs.dialog=g;
  if(display==='desktop')await shot(d,'desktop-en-bundle-quote');
  if(display==='compact')await shot(d,'compact-de-chest-quote');
  noHorizontal(g);
  const c=await geometric(p,confirm,'confirm');noHorizontal(c);
  obs.initialFocus=await later.evaluate(el=>el===document.activeElement);
  obs.initialFocus&&=await later.isVisible();
  assert.equal(obs.initialFocus,true);
  const focus=[];
  function active(el){
   const a=document.activeElement;
   return {inside:el.contains(a),body:a===document.body,tag:a?.tagName,summary:a?.matches('summary')||false,
    primary:a?.matches('.wc-dialog-actions .primary')||false,nonWrite:a?.hasAttribute('data-autofocus')||false};
  }
  for(const direction of ['Tab','Shift+Tab']){
   for(let i=0;i<9;i++){await p.keyboard.press(direction);focus.push(await d.evaluate(active));}
  }
  obs.focusSequence=focus;obs.keyboardActionsReachable=focus.some(x=>x.primary)&&focus.some(x=>x.nonWrite);
  obs.noInteractiveBackgroundFocus=focus.every(x=>x.inside||x.body);
  assert.equal(s.checkouts,0);
  await p.keyboard.press('Escape');await d.waitFor({state:'hidden'});assert.equal(s.checkouts,0);
  obs.escapeDismissed=true;
  await delay(160);
  obs.returnedFocus=await trigger.evaluate(el=>el===document.activeElement);
  obs.postEscape=await p.evaluate(()=>({tag:document.activeElement?.tagName,branch:document.activeElement?.matches('.wcsv *')?'shop':'other'}));
  obs.findings=[];
  if(!obs.keyboardActionsReachable)obs.findings.push('One or both modal actions were not reached during Tab traversal');
  if(!obs.noInteractiveBackgroundFocus)obs.findings.push('Keyboard focus escaped to an interactive background control');
  if(!obs.returnedFocus)obs.findings.push('Escape did not return keyboard focus to the opening CTA');
  await trigger.click();await d.waitFor();await later.click();await d.waitFor({state:'hidden'});assert.equal(s.checkouts,0);
  obs.explicitDismiss=true;
  if(display==='compact'){assert.equal(s.quotes,2);return obs;}
  await trigger.click();await d.waitFor();await wait(()=>confirm.isEnabled().catch(()=>false),'new explicit quote');
  await confirm.click();await wait(()=>s.checkouts===1,'only one explicit checkout');
  if(before==='lose-reply'){
   const receipt=p.getByRole('region',{name:'Biên nhận mở hòm',exact:true});
   await exact(receipt,'Đang đối soát lần mở này.').waitFor({timeout:7000});await buttonsWait(p,true);
   s.reveal=true;await browserButton(receipt,'Kiểm tra lại').click();
   await receipt.getByText(/Khung bàn cờ Anh đào/).first().waitFor({timeout:7000});
   assert.equal(s.checkouts,1);assert.equal(s.lookupMismatch,0);
  }else{
   const receipt=p.getByRole('region',{name:'Purchase receipt',exact:true});
   await receipt.getByText(/32,000|10,000/).first().waitFor({timeout:7000});
  }
  assert.equal(s.balance,[28000,50000,55000][offer]);assert.equal(s.resolvers,0);return obs;
 }});
}

const focusCases=[];
for(const [kind,offer] of [['bundle',0],['item',1],['disabled',0],['removed',0]]){
 for(const method of ['escape','later']){
  focusCases.push({id:kind+'-'+method,display:offer===1?'tablet':'desktop',locale:'en-US',mode:'quoted_only',expect:'Keyboard dismissal restores exact available opener or safe programmatic heading; no checkout',
   async test(p,s){
    const obs={};s.observed=obs;await ready(p,'en-US');await buttonsWait(p,false);
    let trigger=allCta(p).nth(offer);
    if(kind==='removed'){
     await p.evaluate(()=>{document.documentElement.dataset.motion='reduce'});
     const intro=p.getByRole('button',{name:/^Watch the .*board intro$/i}).first();
     await intro.focus();await p.keyboard.press('Enter');
     const preview=p.locator('dialog.wcs-show[open]');
     await preview.waitFor();
     if(await preview.locator('.wcs-show-skip').isVisible())await preview.locator('.wcs-show-skip').click();
     trigger=preview.locator('.wcs-actions button.primary');
    }
    await trigger.focus();
    const opener=await trigger.elementHandle();
    await p.keyboard.press('Enter');
    const dialog=p.locator('dialog.wc-dialog[open]').filter({has:p.getByRole('button',{name:'Buy',exact:true})});
    const dismiss=dialog.getByRole('button',{name:'Not now',exact:true});
    await wait(()=>dialog.getByRole('button',{name:'Buy',exact:true}).isEnabled().catch(()=>false),'valid quote');
    if(kind==='removed')assert.equal(await opener.evaluate(el=>el.isConnected),false);
    if(kind==='disabled'){
     s.mode='paused';await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
     await exact(dialog,'Shop purchases are paused. You can still check receipts.').waitFor();
     assert.equal(await opener.evaluate(el=>el.isConnected&&el.disabled),true);
    }
    if(method==='escape'){
     // Leave the default action deliberately; Escape should close from either control.
     if(kind!=='disabled')await p.keyboard.press('Tab');
     await p.keyboard.press('Escape');
    }else{
     await dismiss.focus();await p.keyboard.press('Enter');
    }
    await dialog.waitFor({state:'hidden'});obs.closed=true;
    const heading=p.getByRole('heading',{level:1});const expected=kind==='removed'||kind==='disabled'?'heading':'opener';
    obs.expectedFocus=expected;
    obs.actual=await p.evaluate(()=>({tag:document.activeElement?.tagName,hasFocus:document.hasFocus()}));
    if(expected==='heading'){
     await wait(()=>heading.evaluate(el=>el===document.activeElement&&el.tabIndex===-1),'programmatically focused Shop heading');
     await p.keyboard.press('Tab');
     obs.next=await p.evaluate(()=>document.activeElement?.getAttribute('role'));
     assert.equal(obs.next,'tab');
    }else await wait(()=>opener.evaluate(el=>el===document.activeElement),'exact opening button focused');
    obs.actual=await p.evaluate(()=>({tag:document.activeElement?.tagName,hasFocus:document.hasFocus()}));
    assert.equal(s.checkouts+s.resolvers+s.legacy,0);
    assert.deepEqual(s.ledger,[]);assert.equal(s.balance,60000);
    assert.equal(await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('weirdchess:shop-quote-intent:v1:'))),false);
    return obs;
   }});
 }
}

focusCases.push({id:'pending-read-keeps-user-focus',display:'desktop',locale:'en-US',mode:'quoted_only',
 expect:'When a purchase-mode read has temporarily disabled the opener, leaving fallback heading for the Shop tab is respected after read settles',
 async test(p,s){
  const obs={};s.observed=obs; await ready(p,'en-US');await buttonsWait(p,false);
  const opener=allCta(p).first();await opener.focus();await p.keyboard.press('Enter');
  const dialog=p.locator('dialog.wc-dialog[open]').filter({has:p.getByRole('button',{name:'Buy',exact:true})});
  await wait(()=>dialog.getByRole('button',{name:'Buy',exact:true}).isEnabled().catch(()=>false),'quoted confirmation');
  let release;
  s.holdMode=new Promise(r=>{release=r;});
  try{
   await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await wait(()=>opener.isDisabled(),'temporary recheck disables origin');
   await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
   const heading=p.getByRole('heading',{level:1});
   await wait(()=>heading.evaluate(el=>el===document.activeElement),'Shop heading during the pending read');
   await p.keyboard.press('Tab');
   const chosen=p.getByRole('tab',{selected:true});
   await wait(()=>chosen.evaluate(el=>el===document.activeElement),'user-selected Shop tab');
   release();await buttonsWait(p,false);
   await delay(120);
   obs.userFocusPreserved=await chosen.evaluate(el=>el===document.activeElement);
   assert.equal(obs.userFocusPreserved,true);
   assert.equal(s.checkouts+s.resolvers+s.legacy,0);
   return obs;
  }finally{release();}
 }});
focusCases.push({id:'independent-new-quote-keeps-dialog-focus',display:'desktop',locale:'en-US',mode:'quoted_only',
 expect:'Dismissing a first quote then opening a different offer does not restore a stale opener over the new dialog',
 async test(p,s){
  await ready(p,'en-US');await buttonsWait(p,false);
  const first=allCta(p).first(),second=allCta(p).nth(1);
  const dialog=p.locator('dialog.wc-dialog[open]').filter({has:p.getByRole('button',{name:'Buy',exact:true})});
  const later=dialog.getByRole('button',{name:'Not now',exact:true});
  await first.focus();await p.keyboard.press('Enter');await dialog.waitFor();
  await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  await second.focus();await p.keyboard.press('Enter');
  await wait(()=>later.evaluate(el=>el===document.activeElement).catch(()=>false),'new offer owns dialog focus');
  await delay(120);assert.equal(await later.evaluate(el=>el===document.activeElement),true);
  await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  await wait(()=>second.evaluate(el=>el===document.activeElement),'second offer is the only restored opener');
  assert.equal(s.checkouts+s.resolvers+s.legacy,0);
  return {staleOpenerNotRestored:true};
 }});


scenarios.splice(0,scenarios.length,...focusCases);


async function run(){
 const interfaces=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(line=>line.split(':')[0].trim());
 assert.deepEqual(interfaces,['lo']);assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 mkdirSync(process.env.QA_OUTPUT,{recursive:true});
 let active;const api=await listen(43962,(q,r)=>active.mock(q,r).catch(err=>{active.s.errors.push(err.message);if(!r.headersSent)r.writeHead(500);r.end();}));
 const site=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>QA setup</title>'):serve(q,r,{public:resolve(process.env.QA_WEB_DIST),rewrites:[{source:'**',destination:'/index.html'}]}));
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 const output={chromium:browser.version(),evidence:'Real Chromium, synthetic fixture only',cases:[]};
 try{
 for(const q of scenarios.filter(x=>!process.env.QA_ONLY||x.id.includes(process.env.QA_ONLY))){
  active=setup(q.mode,q.before);const {s}=active;
  const context=await browser.newContext({viewport:displays[q.display],hasTouch:q.display!=='desktop',serviceWorkers:'block',reducedMotion:'reduce'});
  let observation,status='PASS';
  try{
   await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin!==SITE&&u.origin!==API)return route.abort();
    if(u.origin===API&&q.mode==='network'&&u.pathname==='/rest/v1/rpc/get_shop_purchase_mode'){s.aborts++;return route.abort('failed');}
    return route.continue();
   });
   const page=await context.newPage();page.setDefaultTimeout(7500);await seed(page,q.locale,s,q.before);observation=await q.test(page,s);
   assert.deepEqual(s.errors,[]);assert.equal(s.legacy,0);assert.equal(s.lookupMismatch,0);
   if(observation?.findings?.length)status='FAIL';
  }catch(err){status='FAIL';observation={...s.observed,failure:String(err.message).split('\n')[0],diagnostic:String(err.stack)};}
  finally{await context.close();}
  output.cases.push({id:q.id,viewport:displays[q.display],locale:q.locale,expected:q.expect,status,observation,counts:counts(s)});
  console.log(status,q.id,status==='FAIL'?(observation.failure||observation.findings.join('; ')):''); 
 }
 }finally{
  writeFileSync(resolve(process.env.QA_OUTPUT,'results.raw.json'),JSON.stringify(output,null,2)+'\n');
  await browser.close();for (const x of [site,api]){x.closeAllConnections();x.close();}
 }
 process.exitCode=output.cases.some(x=>x.status==='FAIL')?1:0;
}
run().catch(error=>{console.error(error);process.exit(1);});
