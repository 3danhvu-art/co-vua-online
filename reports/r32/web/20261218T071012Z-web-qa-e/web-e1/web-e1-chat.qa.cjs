'use strict';
// Ordinary UI only, mock REST and synthetic local accounts/messages. Never invoke a locked action.
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createServer}=require('node:http');
const {readFileSync,writeFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {chromium}=require(process.env.QA_PLAYWRIGHT);
const serve=require(process.env.QA_STATIC);
const SITE='http://127.0.0.1:43961', API='http://127.0.0.1:43962';
const ids=Object.fromEntries(['A','B','C'].map((letter,i)=>[letter,'10201020-1234-4789-8123-'+String(i+1).padStart(12,'0')]));
const names={A:'QA Alpha',B:'QA Beta',C:'QA Older'};
const user={id:ids.A,aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{},email:'fixture@local.invalid'};
const draft='Fixture typing only';
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const exact=(p,name)=>p.getByText(name,{exact:true});
const msgBtn='Nhắn tin', sendBtn='Gửi', archiveLabel='Tin nhắn cũ', searchLabel='Tìm người chơi';
const archivePeer=k=>'Xem tin nhắn cũ với '+names[k];
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(check,label,limit=7000){for(let t=Date.now()+limit;Date.now()<t;){if(await check())return;await delay(30);}throw Error('Expected '+label);}
async function listen(port,h){const x=createServer(h);x.listen(port,'127.0.0.1');await once(x,'listening');return x;}
function hold(){const o={};o.promise=new Promise(r=>o.release=r);return o;}
function setup(kind){
 const s={friend:kind==='draft'||kind==='block'||kind==='narrow',releaseRoster:null,releaseSearch:null,searchPhase:'visible',
  searches:[],rosterReads:0,rosterReplies:0,learning:0,arch:[],unexpected:[],expectedSends:0,errors:[]};
 const dated=(i)=>new Date(Date.UTC(2026,11,17,13,0,i)).toISOString();
 const msgs=(code,start,n)=>Array.from({length:n},(_,i)=>{
  const seq=start+i, sender=i%2?ids.A:ids[code], recipient=i%2?ids[code]:ids.A;
  return {id:seq,sender,recipient,body:'Fixture row '+seq,created_at:dated(seq),read_at:dated(seq+200)};
 });
 const fixture=kind==='narrow'?[...msgs('C',1,61),...msgs('B',62,50)]:msgs('B',1,61);
 const json=(r,c,b)=>r.writeHead(c,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(b));
 async function mock(req,res){
  res.setHeader('access-control-allow-origin',SITE);
  res.setHeader('access-control-allow-headers','authorization,apikey,x-client-info,content-type,accept,content-profile,prefer,x-supabase-api-version');
  res.setHeader('access-control-allow-methods','GET,POST,OPTIONS');
  if(req.method==='OPTIONS')return res.writeHead(204).end();
  const u=new URL(req.url,API), p=u.pathname, q=u.searchParams;
  if(p.startsWith('/socket.io/')||p.startsWith('/realtime/'))return res.writeHead(404).end();
  if(req.headers.authorization!=='Bearer '+ids.A)return json(res,401,{code:'fixture_only'});
  if(p==='/auth/v1/user')return json(res,200,user);
  if(req.method==='POST'&&p==='/rest/v1/learning_progress'){s.learning++;return json(res,409,{code:'fixture_read_only'});}
  const op=p.match(/^\/rest\/v1\/rpc\/([^/]+)$/)?.[1];
  if(op){
   let chunks=[];for await(const c of req)chunks.push(c);
   const a=JSON.parse(Buffer.concat(chunks).toString()||'{}');
   if(op==='list_friends'){
    s.rosterReads++;
    if(s.releaseRoster)await s.releaseRoster.promise;
    s.rosterReplies++;
    return json(res,200,s.friend?[{user_id:ids.B,display_name:names.B,status:'friend',rating:1200,since:dated(0),unread:0}]:[]);
   }
   if(op==='list_blocked'||op==='list_match_invites')return json(res,200,[]);
   if(op==='inbox_summary')return json(res,200,[{friend_requests:0,match_invites:0,unread_messages:0}]);
   if(op==='search_players'){
    s.searches.push(s.searchPhase);
    if(s.releaseSearch)await s.releaseSearch.promise;
    return json(res,200,[]);
   }
   if(op==='send_direct_message'){
    if(kind!=='draft'||!s.friend||!s.allowSend||s.expectedSends!==0){s.unexpected.push(op);return json(res,409,{code:'fixture_no_write'});}
    assert.equal(a.p_to,ids.B);assert.equal(a.p_body,draft);
    s.expectedSends++;return json(res,200,1000);
   }
   s.unexpected.push(op);return json(res,409,{code:'fixture_no_write'});
  }
  if(req.method!=='GET'){s.unexpected.push('unexpected_write');return json(res,409,{code:'fixture_no_write'});}
  if(p==='/rest/v1/profiles'){
   const target=q.get('id')??'';
   return json(res,200,Object.keys(ids).filter(k=>target.includes(ids[k])).map(k=>({id:ids[k],display_name:names[k],rating:1200,equipped_skin:'default',avatar:'auto',frame:'none',wallpaper:'none'})));
  }
  if(p==='/rest/v1/wallets')return json(res,200,[{balance:60000}]);
  if(p==='/rest/v1/direct_messages'){
   const proj=q.get('select'), index=proj==='id,sender,recipient';
   const cursor=q.get('id')??'', before=cursor?Number(cursor.replace(/^lt\./,'')):null;
   const or=q.get('or')??'';
   const peer=or.includes(ids.C)?'C':'B';
   const expectOr=index?'(sender.eq.'+ids.A+',recipient.eq.'+ids.A+')':'(and(sender.eq.'+ids.A+',recipient.eq.'+ids[peer]+'),and(sender.eq.'+ids[peer]+',recipient.eq.'+ids.A+'))';
   assert.equal(or,expectOr);assert.equal(q.get('order'),'id.desc');assert.equal(q.get('limit'),'50');
   const out=[...fixture].reverse().filter(m=>(index||[m.sender,m.recipient].includes(ids[peer]))&&(before===null||m.id<before)).slice(0,50);
   const type=index?'index':proj.includes('read_at')?'live':'archive';
   s.arch.push({type,count:out.length,older:before!==null});
   return json(res,200,index?out.map(({id,sender,recipient})=>({id,sender,recipient})):out);
  }
  if(p.startsWith('/rest/v1/'))return json(res,200,[]);
  return json(res,404,{code:'fixture_only'});
 }
 return {s,mock};
}
async function seed(p){
 await p.clock.install();
 await p.goto(SITE+'/__qa_blank');
 await p.evaluate(data=>{
  localStorage.setItem('wc-locale','vi');localStorage.setItem('wc:tour:account:'+data.id,'1');
  localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:data.id,refresh_token:'fixture-only',expires_at:Math.floor(Date.now()/1000)+3600,user:data}));
 },user);
 await p.goto(SITE+'/friends',{waitUntil:'domcontentloaded'});
 await p.getByRole('heading',{name:'Bạn bè',level:1,exact:true}).waitFor();
 assert.equal(await p.evaluate(()=>document.visibilityState),'visible');
}
const composer=p=>p.locator('#wcs-draft');
const archiveTab=p=>p.getByRole('radio',{name:archiveLabel,exact:true});
const search=p=>p.getByRole('searchbox',{name:searchLabel,exact:true});
async function snap(p,ref){
 return p.evaluate(({old,draft})=>{
  const el=document.querySelector('#wcs-draft');const send=document.querySelector('.wcs-composer button[type=submit]');
  return {present:!!el,sameNode:el===old,oldConnected:old?.isConnected??false,focused:document.activeElement===el,
   cursor:el?.selectionStart??null,end:el?.selectionEnd??null,draftLength:el?.value.length??0,draftMatches:el?.value===draft,
   inputEditable:!!el&&!el.disabled&&!el.readOnly,sendAvailable:!!send&&!send.disabled};
 },{old:ref,draft});
}
async function startDraft(p,ob){
 await button(p,msgBtn).click();const input=composer(p);await input.waitFor();
 await input.fill(draft);await input.press('Home');
 for(let i=0;i<7;i++)await input.press('ArrowRight');
 const handle=await input.elementHandle();
 ob.before=await snap(p,handle);
 assert.ok(ob.before.focused&&ob.before.draftMatches&&ob.before.cursor===7&&ob.before.end===7&&ob.before.sendAvailable);
 return {input,handle};
}
async function refreshHeld(p,s){
 const before=s.rosterReads;
 const gate=hold();s.releaseRoster=gate;
 try{
  // Advance the actual production 60s fallback timer once; no replacement callback or private trigger.
  await p.clock.fastForward(60100);
  await wait(()=>s.rosterReads>before,'normal polling callback requested relationship state');
  return gate;
 }catch(e){gate.release();throw e;}
}
async function refreshRelease(s,g){
 const old=s.rosterReplies;s.releaseRoster=null;g.release();
 await wait(()=>s.rosterReplies>old,'relationship reply returned');
}
async function normal(which,p,s,ob,v){
 const {input,handle}=await startDraft(p,ob);
 const g=await refreshHeld(p,s);
 try{
  if(v!=='base')await wait(async()=>!(await snap(p,handle)).sendAvailable,'write blocked pending relationship verification');
  // Sample the same phases even on the original comparison, which did not gate stale DOM.
  await delay(100);ob.during=await snap(p,handle);
  if(which==='block')s.friend=false;
  await refreshRelease(s,g);
  if(which==='draft'){
   await wait(async()=>(await snap(p,handle)).sendAvailable,'verified friend again');
   ob.after=await snap(p,handle);
   ob.retained=[ob.during,ob.after].every(x=>x.sameNode&&x.focused&&x.draftMatches&&x.cursor===7&&x.end===7);
   ob.failClosedDuring=!ob.during.sendAvailable;
   s.allowSend=true;
   // If the pre-patch UI lost focus, clicking the ordinary composer is part of the follow-up send, not the measured retention.
   if(!ob.after.focused)await input.focus();
   await input.press('Enter');
   await wait(()=>s.expectedSends===1,'one expressly confirmed mock message after positive roster');
   await wait(async()=>(await input.inputValue())==='','single message clears local draft');
   ob.sends=1;
  }else{
   await wait(async()=>!(await snap(p,handle)).present,'no composer after authoritative no-friend roster');
   ob.after=await snap(p,handle);
   assert.equal(ob.after.sendAvailable,false);
   ob.failClosedDuring=!ob.during.sendAvailable;
   if(v!=='base'){
    await p.getByRole('region',{name:archivePeer('B'),exact:true}).waitFor();
    ob.archiveReadOnly=await p.getByRole('region',{name:archivePeer('B'),exact:true}).locator('form,input,textarea,[contenteditable=true]').count()===0;
   }
   assert.equal(s.expectedSends,0);ob.sends=0;
  }
 }finally{s.releaseRoster=null;g.release();}
}
async function hidden(which,p,s,ob){
 const tab=archiveTab(p);
 if(await tab.count()===0){ob.inapplicable='archive_not_in_baseline';return;}
 let g;
 try{
  if(which==='search-in-flight'){g=hold();s.releaseSearch=g;}
  await search(p).fill('qa browser');
  if(g){
   await p.clock.runFor(350);
   await wait(()=>s.searches.length===1,'visible initial search already dispatched');
  }
  await tab.check();await wait(async()=>await search(p).count()===0,'search hidden on archive');
  s.searchPhase='archive';
  await p.clock.runFor(400);
  if(g){
   s.releaseSearch=null;g.release();
   const before=s.rosterReads;
   await p.clock.fastForward(60100);
   await wait(()=>s.rosterReads>before,'normal poll after hiding search');
   await p.clock.runFor(400);
  }
  await delay(80);
  ob.initialVisibleRequests=s.searches.filter(x=>x==='visible').length;
  ob.hiddenRequests=s.searches.filter(x=>x==='archive').length;
  ob.hiddenSearchUI=await search(p).count()===0;
  ob.hiddenSearchClear=ob.hiddenSearchUI&&ob.hiddenRequests===0;
 }finally{s.releaseSearch=null;g?.release();}
}
async function narrow(p,s,ob){
 const tab=archiveTab(p);
 if(await tab.count()===0){
  await button(p,msgBtn).click();const live=p.locator('.wcs-chat').filter({has:composer(p)});
  await button(live,'Danh sách').click();await button(p,msgBtn).waitFor();
  ob.baselineLiveBack=true;ob.archiveInapplicable=true;return;
 }
 await tab.check();
 await button(p,archivePeer('B')).waitFor();
 assert.equal(await button(p,archivePeer('C')).count(),0);
 const moreIndex=p.getByRole('button',{name:'Tìm thêm hội thoại cũ',exact:true});
 await moreIndex.click();
 await button(p,archivePeer('C')).click();
 const arc=p.getByRole('region',{name:archivePeer('C'),exact:true});
 const rows=arc.locator('li.wcs-msg');
 await wait(async()=>await rows.count()===50,'newest 50 rows for older index counterpart');
 await button(arc,'Tin cũ hơn').click();
 await wait(async()=>await rows.count()===61,'61 after requesting older message page');
 const rendered=await rows.locator('p').allTextContents();
 assert.deepEqual(rendered,Array.from({length:61},(_,i)=>'Fixture row '+(i+1)));
 assert.equal(await arc.locator('form,input,textarea,[contenteditable=true]').count(),0);
 const indices=s.arch.filter(x=>x.type==='index').length;
 await button(arc,'Danh sách').click();
 await arc.waitFor({state:'hidden'});
 await button(p,archivePeer('C')).waitFor();
 assert.equal(s.arch.filter(x=>x.type==='index').length,indices);
 ob.narrowBack=true;ob.olderIndexBeforeBack=indices;ob.messages=[50,61];ob.sends=0;
}
const cases=[['draft','desktop'],['block','desktop'],['search-debounce','desktop'],['search-in-flight','desktop'],['narrow','narrow']];
function summarize(s){
 return {rosterReads:s.rosterReads,rosterReplies:s.rosterReplies,visibleSearch:s.searches.filter(x=>x==='visible').length,hiddenSearch:s.searches.filter(x=>x==='archive').length,
   archiveRequests:s.arch.map(({type,count,older})=>({type,count,older})),expectedSends:s.expectedSends,unexpectedCount:s.unexpected.length,fixtureErrors:s.errors.length,blockedStartupLearning:s.learning};
}
async function run(){
 const dev=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(x=>x.split(':')[0].trim());
 assert.deepEqual(dev,['lo']);assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 const variant=process.env.QA_VARIANT;assert.ok(['base','qa-d','proposal'].includes(variant));
 let active;
 const front=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>QA setup</title>'):serve(q,r,{public:resolve(process.env.QA_WEB_DIST),rewrites:[{source:'**',destination:'/index.html'}]}));
 const api=await listen(43962,(q,r)=>active.mock(q,r).catch(e=>{active.s.errors.push(String(e.message));if(!r.headersSent)r.writeHead(500);r.end();}));
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 const result={chromium:browser.version(),variant,cases:[]};
 try{
 for(const [id,view] of cases){
  active=setup(id);const {s}=active;const ctx=await browser.newContext({viewport:view==='narrow'?{width:390,height:844}:{width:1280,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
  const ob={};let status='PASS';
  try{
   await ctx.route('**/*',route=>{const u=new URL(route.request().url());return u.origin===SITE||u.origin===API?route.continue():route.abort();});
   const p=await ctx.newPage();p.setDefaultTimeout(7000);await seed(p);
   if(id==='draft'||id==='block')await normal(id,p,s,ob,variant);
   else if(id==='narrow')await narrow(p,s,ob);
   else await hidden(id,p,s,ob);
   assert.deepEqual(s.unexpected,[]);assert.deepEqual(s.errors,[]);
   assert.equal(s.expectedSends,id==='draft'?1:0);
   if(ob.inapplicable||ob.archiveInapplicable)status='NOT_APPLICABLE';
   else if(id==='draft'&&(!ob.retained||(variant!=='base'&&!ob.failClosedDuring))||id==='block'&&variant!=='base'&&(!ob.failClosedDuring||!ob.archiveReadOnly)||id.startsWith('search-')&&!ob.hiddenSearchClear)status='FAIL';
  }catch(e){status='QA_ERROR';ob.error=String(e.message).split('\n')[0];ob.privateTrace=String(e.stack);}
  finally{await ctx.close();}
  result.cases.push({id,view,status,...ob,counters:summarize(s)});
  console.log(status,variant,id,ob.error||'');
 }
 }finally{
  writeFileSync(resolve(process.env.QA_OUTPUT,'results.raw.json'),JSON.stringify(result,null,2)+'\n');
  await browser.close();for(const x of [front,api]){x.closeAllConnections();x.close();}
 }
 process.exitCode=result.cases.some(x=>x.status==='FAIL'||x.status==='QA_ERROR')?1:0;
}
run().catch(e=>{console.error(e);process.exit(1);});
