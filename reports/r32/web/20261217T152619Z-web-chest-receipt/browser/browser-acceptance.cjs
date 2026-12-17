'use strict';
const assert = require('node:assert/strict');
const {once} = require('node:events');
const {createServer} = require('node:http');
const {readFileSync, writeFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {chromium} = require(process.env.QA_PLAYWRIGHT);
const serve = require(process.env.QA_STATIC);
const {test} = require('node:test');
const SITE='http://127.0.0.1:43961', API='http://127.0.0.1:43962';
const USER_A='10201020-1234-4789-8123-111111111111';
const USER_B='10201020-1234-4789-8123-222222222222';
const ITEM='sakura-blossom:frame', CHEST='chest:common';
const rxPending=/reconcil|checking this (chest )?opening|chưa xác định|đang đối soát/i;
const rxCheck=process.env.QA_CHECK_RX ? new RegExp(process.env.QA_CHECK_RX,'i') : /check( again| receipt| status| this opening)?$|kiểm tra lại|kiểm tra biên nhận/i;
const rxPresent=/you (got|received)|won|bạn nhận được/i;
const rxDuplicate=/refund|returned|already owned|hoàn/i;
const money=n=>new Intl.NumberFormat('en-US').format(n);
const delay=(ms)=>new Promise(r=>setTimeout(r,ms));
async function wait(fn,label,ms=6500){
  for(let end=Date.now()+ms;Date.now()<end;){if(await fn()) return;await delay(25);}
  throw Error('missing expected behavior: '+label);
}
const profile={display_name:'Synthetic QA',rating:1200,equipped_skin:'default',avatar:'auto',frame:'none',wallpaper:'none'};
function mock(initialMode, duplicate=false) {
  const own=(existing=false)=>({balance:60000,rows:[],items:existing?[ITEM]:[],receipts:new Map()});
  const owners=new Map([[USER_A,own(duplicate)],[USER_B,own()]]);
  const trace=[];
  let mode=initialMode, shown=true, readMode='actual';
  const json=(r,code,payload)=>r.writeHead(code,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(payload));
  function ledger(u,delta,reason,ref){
    u.balance+=delta;
    u.rows.push({id:u.rows.length+1,delta,reason,ref,balance_after:u.balance,created_at:new Date().toISOString()});
  }
  const credit=(amount)=>ledger(owners.get(USER_A),amount,'game_result','synthetic-ranked-credit');
  function shelf(){
    const now=Date.now();
    const single={slot:0,id:CHEST,kind:'chest',skinId:null,part:null,value:'common',rarity:'common',price:5000,placeholder:false,owned:false};
    return {now:new Date(now).toISOString(),discount:0.2,bundles:[],bundlesEndAt:new Date(now+3600000).toISOString(),
      singles:shown?[single]:[],singlesEndAt:new Date(now+3600000).toISOString(),
      chests:[],chestOdds:{frame:.69,board:.28,pieces:.021,set:.009,refund:.35}};
  }
  const authUser=id=>({id,email:'synthetic@local.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}});
  async function handler(q,r){
    r.setHeader('Access-Control-Allow-Origin',SITE);
    r.setHeader('Access-Control-Allow-Headers','authorization,apikey,x-client-info,content-type,accept,content-profile,prefer,x-supabase-api-version');
    r.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
    if(q.method==='OPTIONS')return r.writeHead(204).end();
    const url=new URL(q.url,API), match=/^Bearer (.+)$/.exec(q.headers.authorization||'');
    const user=owners.has(match?.[1])?match[1]:null;
    if(url.pathname==='/auth/v1/user')return user?json(r,200,authUser(user)):json(r,401,{message:'No synthetic user'});
    if(url.pathname==='/auth/v1/logout')return r.writeHead(204).end();
    if (url.pathname.startsWith('/socket.io/')) return r.writeHead(404).end(); // no live game server
    if (!user) return json(r,401,{code:'fixture_unauthenticated'});
    const u=owners.get(user);
    const found=/^\/rest\/v1\/rpc\/([^/]+)$/.exec(url.pathname);
    const actor=user===USER_A?'A':'B';
    if(found){
      const chunks=[];for await (const c of q)chunks.push(c);
      const args=JSON.parse(Buffer.concat(chunks).toString()||'{}'), op=found[1];
      trace.push({actor,op,id:args.p_request_id??null,ownerArg:args.p_expected_owner===user});
      if (op==='get_shop')return json(r,200,shelf());
      if (op==='inbox_summary')return json(r,200,[{friend_requests:0,match_invites:0,unread_messages:0}]);
      if (op==='get_chest_receipt'){
        if(readMode==='unavailable')return json(r,503,{code:'fixture_read_unavailable',message:'synthetic receipt unavailable'});
        return json(r,200,readMode==='actual'?(u.receipts.get(args.p_request_id)||{status:'unknown'}):{status:'unknown'});
      }
      if (op==='open_chest_with_receipt') {
        if(args.p_expected_owner!==user)return json(r,400,{code:'fixture_wrong_account'});
        if(args.p_chest_id!==CHEST || !/^[0-9a-f-]{36}$/i.test(args.p_request_id||''))return json(r,400,{code:'fixture_bad_data'});
        if(u.receipts.has(args.p_request_id))return json(r,200,u.receipts.get(args.p_request_id));
        if(mode==='old-schema')return json(r,404,{code:'PGRST202',message:'fixture: new receipt RPC unavailable'});
        if(mode==='unobserved')return json(r,503,{code:'fixture_uncertain',message:'synthetic outcome unobserved'});
        const repeated=u.items.includes(ITEM), refund=repeated?1750:0, items=repeated?[]:[ITEM];
        ledger(u,-5000,'purchase',args.p_request_id);
        if (refund) ledger(u,refund,'refund',args.p_request_id);
        u.items.push(...items);
        const envelope={status:'committed',receipt:{requestId:args.p_request_id,chestId:CHEST,chest:'common',
          skinId:'sakura-blossom',prize:'frame',items,debit:5000,refund,balanceAfter:u.balance}};
        u.receipts.set(args.p_request_id,envelope);
        if(mode==='lost') return json(r,503,{code:'fixture_uncertain',message:'mock response not delivered'});
        return json(r,200,envelope);
      }
      if (op==='open_chest') return json(r,400,{code:'fixture_no_legacy_writes'});
      return json(r,200,null);
    }
    trace.push({actor,op:url.pathname.replace('/rest/v1/',''),id:null});
    if (url.pathname==='/rest/v1/wallets')return json(r,200,[{balance:u.balance}]);
    if (url.pathname==='/rest/v1/wpoint_ledger')return json(r,200,[...u.rows].reverse());
    if (url.pathname==='/rest/v1/profiles')return json(r,200,[{...profile,id:user}]);
    if (url.pathname==='/rest/v1/user_items')return json(r,200,u.items.map(item_id=>({item_id})));
    if (q.method!=='GET')return json(r,405,{code:'fixture_only'});
    return json(r,200,[]);
  }
  return {handler,trace,owners,credit,seedLegacy:(id)=>{const u=owners.get(USER_A);ledger(u,-5000,'purchase',id);ledger(u,1750,'refund',id);u.receipts.set(id,{status:'legacy',requestId:id,debit:5000,refund:1750});},setMode:s=>{mode=s;},setReadMode:s=>{readMode=s;},removeShelf:()=>{shown=false;}};
}
async function listen(port,fn) {
  const server=createServer((q,r)=>Promise.resolve(fn(q,r)).catch(()=>r.writeHead(500).end()));
  server.listen(port,'127.0.0.1');await once(server,'listening');return server;
}
async function seed(page,id) {
  await page.goto(SITE+'/__qa_blank');
  await page.evaluate(id => {
    localStorage.setItem('wc-locale','en-US');
    localStorage.setItem('wc:tour:account:'+id,'1');
    localStorage.setItem('sb-127-auth-token',JSON.stringify({
      access_token:id,refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+3600,
      user:{id,email:'synthetic@local.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}},
    }));
  },id);
}
const receipt=p=>p.getByRole('region',{name:'Chest receipt',exact:true});
const pending=p=>receipt(p).getByRole('status').filter({hasText:rxPending});
const receiptMark=(p,pattern)=>receipt(p).getByRole('status').filter({hasText:pattern});
const check=p=>p.getByRole('button',{name:rxCheck}).first();
const balance=p=>p.locator('.wcsv-balance b').first();
const chest=p=>p.getByRole('article',{name:/common chest|chest.*common|hòm thường/i}).getByRole('button',{name:/^open|^mở/i});
async function open(p) {
  await chest(p).click({timeout:8000});
  const confirm=p.getByRole('dialog').getByRole('button',{name:/^open$|^mở$/i});
  await confirm.click({timeout:5000});
}
async function bal(p,n){await wait(async()=>await balance(p).textContent().catch(()=>null)===money(n),'displayed current balance '+n);}
async function shop(p) {await p.goto(SITE+'/shop',{waitUntil:'domcontentloaded'});await bal(p,60000);}
const writeCalls=(m)=>m.trace.filter(x=>x.op==='open_chest_with_receipt'||x.op==='open_chest');
const filterCheck=(m)=>m.trace.filter(x=>x.op==='get_chest_receipt');
async function readOnlyCheck(page,m){
  const previous=writeCalls(m).length, priorRead=filterCheck(m).length;
  await check(page).click({timeout:8000});
  await wait(()=>filterCheck(m).length>priorRead,'separate receipt read');
  assert.equal(writeCalls(m).length,previous);
}
async function history(p,expected){
  await p.getByRole('button',{name:'Wpoint history',exact:true}).click({timeout:8000});
  const dialog=p.getByRole('dialog',{name:'Wpoint history',exact:true});
  const rows=dialog.getByRole('listitem');
  await wait(async()=>await rows.count()===expected.length,'history row count');
  const got=await rows.locator('b[data-direction]').allTextContents();
  assert.deepEqual(got,expected);
  await dialog.getByRole('button',{name:'Close',exact:true}).click({timeout:5000});
}
function accounted(m,expected,items,who=USER_A){
  const state=m.owners.get(who);
  assert.equal(state.balance,expected);
  assert.equal(state.rows.reduce((n,r)=>n+r.delta,60000),expected);
  assert.deepEqual(state.items,items);
  return {balance:state.balance,debits:state.rows.filter(r=>r.reason==='purchase').length,
    refunds:state.rows.filter(r=>r.reason==='refund').length,items:state.items.length,receiptCount:state.receipts.size};
}
const output=[];
test('patched Shop actual Chromium with loopback REST fixture', {timeout:100000},async t=>{
  const ifaces=readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(s=>s.split(':')[0].trim());
  assert.deepEqual(ifaces,['lo']);assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
  let fixture;
  const site=await listen(43961,(q,r)=>q.url==='/__qa_blank'?r.writeHead(200,{'Content-Type':'text/html'}).end('<title>QA setup</title>'):serve(q,r,{public:resolve(process.env.QA_WEB_DIST),rewrites:[{source:'**',destination:'/index.html'}]}));
  const api=await listen(43962,(q,r)=>fixture.handler(q,r));
  t.after(()=>{site.close();site.closeAllConnections();api.close();api.closeAllConnections();});
  const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
  t.after(()=>browser.close());
  const ctx=async()=>{const c=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
    await c.route('**/*',route=>{let o;try{o=new URL(route.request().url()).origin;}catch{}return o===SITE||o===API?route.continue():route.abort();});
    return c;
  };
  let c,p;
  try {
    fixture=mock('success');
    c=await ctx();p=await c.newPage();await seed(p,USER_A);await shop(p);await open(p);
    await bal(p,55000);await receiptMark(p,rxPresent).waitFor({timeout:8000});
    assert.equal(writeCalls(fixture).length,1);assert.ok(writeCalls(fixture)[0].ownerArg);
    output.push({ids:['H01'],kind:'browser-mock',newItem:true,oneConfirmation:true,...accounted(fixture,55000,[ITEM])});
    await c.close();
    for(const dup of [true,false]){
      fixture=mock('lost',dup);fixture.setReadMode('hidden');
      c=await ctx();p=await c.newPage();await seed(p,USER_A);await shop(p);await open(p);
      await pending(p).waitFor({timeout:8000});assert.equal(writeCalls(fixture).length,1);
      const id=writeCalls(fixture)[0].id;
      if(dup) fixture.removeShelf(); // Receipt stays available even though the UI has no purchasable SKU.
      const current=dup?56750:55000;
      // A second tab on the same identity recovers pending without another purchase.
      const b=await c.newPage();await b.goto(SITE+'/shop',{waitUntil:'domcontentloaded'});await pending(b).waitFor({timeout:9000});
      assert.equal(writeCalls(fixture).length,1);await b.close();
      fixture.setReadMode('actual');
      await p.reload();await check(p).waitFor({timeout:2500}).catch(()=>{}); // auto-read is allowed too
      if(await check(p).isVisible().catch(()=>false))await readOnlyCheck(p,fixture);
      await bal(p,current);
      await receiptMark(p,dup?rxDuplicate:rxPresent).waitFor({timeout:9000});
      assert.equal(writeCalls(fixture).length,1);
      assert.equal(await receipt(p).getByRole('list',{name:'Items received',exact:true}).count(),dup?0:1);
      await history(p,dup?['+1,750','−5,000']:['−5,000']);
      assert.ok(filterCheck(fixture).length>0&&filterCheck(fixture).every(x=>x.id===id));
      output.push({ids:[dup?'H02':'H03','H05-read'],kind:'browser-mock',duplicate:dup,lostResponseFixture:true,
        restoredAfterReload:true,secondTabStayedReadOnly:true,historyDisplayedExactly:true,receiptGrantsDisplayedExactly:true,shelfHidden:dup,...accounted(fixture,current,[ITEM])});
      if(!dup){
        fixture.credit(25);
        fixture.setMode('success');
        await p.reload();
        await bal(p,55025);
        await receiptMark(p,rxPresent).waitFor({timeout:6000});
        // An explicit fresh confirmation is the only allowed subsequent write.
        assert.equal(writeCalls(fixture).length,1);
        await open(p);
        await bal(p,51775);
        const writes=writeCalls(fixture);
        assert.equal(writes.length,2);assert.notEqual(writes[0].id,writes[1].id);
        output.push({ids:['H06'],kind:'browser-mock',laterCredit:25,distinctExplicitIntent:true,...accounted(fixture,51775,[ITEM])});
      }
      await c.close();
    }
    fixture=mock('lost');fixture.setReadMode('hidden');
    c=await ctx();p=await c.newPage();await seed(p,USER_A);await shop(p);
    const other=await c.newPage();await shop(other);
    await Promise.all([chest(p).click({timeout:8000}),chest(other).click({timeout:8000})]);
    const confirm=a=>a.getByRole('dialog').getByRole('button',{name:'Open',exact:true});
    await Promise.allSettled([confirm(p).click({timeout:1200}),confirm(other).click({timeout:1200})]);
    await wait(()=>writeCalls(fixture).length===1,'one admitted chest open when both tabs have confirmation');
    await delay(150);
    assert.equal(writeCalls(fixture).length,1);
    output.push({ids:['H05-two-tab-confirm'],kind:'browser-mock',oneAcceptedAcrossTwoConfirmViews:true,...accounted(fixture,55000,[ITEM])});
    await c.close();
    fixture=mock('unobserved');fixture.setReadMode('unavailable');
    c=await ctx();p=await c.newPage();await seed(p,USER_A);await shop(p);await open(p);
    await pending(p).waitFor({timeout:8000});await readOnlyCheck(p,fixture);
    fixture.setReadMode('actual');await readOnlyCheck(p,fixture);await pending(p).waitFor({timeout:8000});
    assert.equal(writeCalls(fixture).length,1);
    output.push({ids:['H04'],kind:'browser-mock',readUnavailableThenUnknown:true,noNewOpen:true,...accounted(fixture,60000,[])});
    // Same browser storage, separately seeded synthetic account at the same origin.
    await seed(p,USER_B);await shop(p);
    assert.equal(await pending(p).isVisible().catch(()=>false),false);
    assert.equal(filterCheck(fixture).filter(x=>x.actor==='B').length,0);
    output.push({ids:['H05-account-switch'],kind:'browser-mock',oldOwnerPendingHidden:true,otherOwnerReceiptCalls:0,...accounted(fixture,60000,[],USER_B)});
    await c.close();
    fixture=mock('success');const oldId='84128412-1234-4888-8123-333333333333';fixture.seedLegacy(oldId);
    c=await ctx();p=await c.newPage();await seed(p,USER_A);
    await p.evaluate(({id,owner,chest})=>localStorage.setItem('weirdchess:chest-intent:v1:'+owner,JSON.stringify({requestId:id,chestId:chest})),{id:oldId,owner:USER_A,chest:CHEST});
    await p.goto(SITE+'/shop',{waitUntil:'domcontentloaded'});
    if(await check(p).isVisible().catch(()=>false))await readOnlyCheck(p,fixture);
    await wait(()=>filterCheck(fixture).some(e=>e.id===oldId),'legacy ledger-only read');
    await bal(p,56750);
    await receiptMark(p,/recorded earlier.*prize details are unavailable/i).waitFor({timeout:8000});
    assert.equal(await receiptMark(p,rxPresent).count(),0);
    assert.equal(writeCalls(fixture).length,0);
    output.push({ids:['H05-legacy-ledger'],kind:'browser-mock',noReceiptPrizeInvented:true,noWrite:true,...accounted(fixture,56750,[])});
    await c.close();
    fixture=mock('old-schema');
    c=await ctx();p=await c.newPage();await seed(p,USER_A);await shop(p);
    if(await chest(p).isEnabled().catch(()=>false))await open(p);
    await delay(250);
    assert.equal(writeCalls(fixture).filter(e=>e.op==='open_chest').length,0);
    output.push({ids:['compat-new-ui-old-schema'],kind:'browser-mock',noLegacyWriteFallback:true,...accounted(fixture,60000,[])});

  }finally{
    if(c) await c.close().catch(()=>{});
    writeFileSync('browser-results.json',JSON.stringify({chromium:browser.version(),fixture:'loopback REST mock; no PostgreSQL/Auth/RLS proof',observations:output},null,2)+'\n');
  }
});
