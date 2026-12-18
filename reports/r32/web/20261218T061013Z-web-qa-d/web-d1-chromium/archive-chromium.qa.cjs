'use strict';
// Synthetic UI access only; no direct test requests, no social write is replayed.
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {createServer}=require('node:http');
const {readFileSync,writeFileSync}=require('node:fs');
const {test}=require('node:test');
const {chromium}=require(process.env.QA_PLAYWRIGHT);
const serve=require(process.env.QA_STATIC);
const SITE='http://127.0.0.1:43961', API='http://127.0.0.1:43962';
const keys=Object.fromEntries(['A','B','C'].map((x,i)=>[x,'10201020-1234-4789-8123-'+String(i+1).padStart(12,'0')]));
const names={A:'QA Alpha',B:'QA Beta',C:'QA Control'};
const history=Array.from({length:61},(_,n)=>({id:n+1,sender:keys[n%2?'A':'B'],recipient:keys[n%2?'B':'A'],
 body:'Public synthetic fixture '+(n+1),created_at:new Date(Date.UTC(2026,11,17,13,0,n)).toISOString()}));
const clientUser=x=>({id:keys[x],aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{},email:'fixture@local.invalid'});
const rosterReads=new Set(['list_friends','list_blocked','inbox_summary','list_match_invites','search_players']);
const labels={tab:'Tin nhắn cũ',readonly:'Chỉ đọc. Mở tin cũ không đánh dấu đã đọc.',noSearch:'Không tìm thấy người chơi nào.',
 empty:'Chưa có tin nhắn cũ.',content:name=>'Xem tin nhắn cũ với '+name,more:'Tin cũ hơn'};
const entries=[];
const text=(node,name)=>node.getByText(name,{exact:true});
const button=(node,name)=>node.getByRole('button',{name,exact:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=7000){for(const end=Date.now()+ms;Date.now()<end;){if(await fn())return;await sleep(25);}throw Error('Missing observation: '+label);}
async function listen(port,h){const s=createServer(h);s.listen(port,'127.0.0.1');await once(s,'listening');return s;}
const fresh=()=>({reads:[],writes:[],errors:[],blockedLearningSync:0,privateRequests:0,inboxReads:0,searches:0,profiles:0});
function api(state){
 const json=(res,status,value)=>res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'}).end(JSON.stringify(value));
 return async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin',SITE);
  res.setHeader('Access-Control-Allow-Headers','authorization,apikey,x-client-info,content-type,accept,content-profile,prefer,x-supabase-api-version');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  if(req.method==='OPTIONS')return res.writeHead(204).end();
  const uri=new URL(req.url,API),q=uri.searchParams,path=uri.pathname;
  if(path.startsWith('/socket.io/')||path.startsWith('/realtime/'))return res.writeHead(404).end();
  const actor=Object.keys(keys).find(k=>req.headers.authorization==='Bearer '+keys[k]);
  const id=actor?keys[actor]:null;
  const op=path.match(/^\/rest\/v1\/rpc\/([^/]+)$/)?.[1];
  if(path.startsWith('/rest/v1/'))state.privateRequests++;
  if((path.startsWith('/rest/v1/')||path.startsWith('/auth/v1/'))&&!actor)return json(res,401,{code:'fixture_only'});
  if(path==='/auth/v1/user'&&req.method==='GET')return json(res,200,clientUser(actor));
  // Signed-in shell starts an unrelated learning-progress upsert on each document load.
  // Keep this explicitly visible and deny it just like the first harness. No fixture write is applied.
  if(req.method==='POST' && path==='/rest/v1/learning_progress'){
    state.blockedLearningSync++;
    return json(res,409,{code:'fixture_read_only'});
  }
  if(req.method!=='GET'&&!(req.method==='POST'&&rosterReads.has(op))){
    state.writes.push(op??'other_non_read');return json(res,409,{code:'fixture_read_only'});
  }
  if(op){
    if(op==='list_friends'||op==='list_match_invites')return json(res,200,[]);
    if(op==='list_blocked')return json(res,200,actor==='A'?[{user_id:keys.B,display_name:names.B}]:[]);
    if(op==='inbox_summary'){state.inboxReads++;return json(res,200,[{friend_requests:0,match_invites:0,unread_messages:actor==='A'||actor==='B'?2:0}]);}
    if(op==='search_players'){state.searches++;return json(res,200,[]);}
    throw Error('Unexpected allowed operation');
  }
  if(path==='/rest/v1/profiles'){
    if(q.get('select')==='id,display_name'){
      const allowed=actor==='A'?'B':actor==='B'?'A':null;
      assert.ok(allowed&&q.get('id')==='in.('+keys[allowed]+')');
      state.profiles++;
      return json(res,200,[{id:keys[allowed],display_name:names[allowed]}]);
    }
    assert.equal(q.get('id'),'eq.'+id);
    return json(res,200,[{id,display_name:names[actor],rating:1200,equipped_skin:'default',avatar:'auto',frame:'none',wallpaper:'none'}]);
  }
  if(path==='/rest/v1/wallets')return json(res,200,[{balance:60000}]);
  if(path==='/rest/v1/direct_messages'){
    const select=q.get('select'),idx=select==='id,sender,recipient';
    const or=q.get('or'),other=actor==='A'?keys.B:actor==='B'?keys.A:null;
    if(idx)assert.equal(or,'(sender.eq.'+id+',recipient.eq.'+id+')');
    else{
      assert.ok(other&&select==='id,sender,recipient,body,created_at');
      assert.equal(or,'(and(sender.eq.'+id+',recipient.eq.'+other+'),and(sender.eq.'+other+',recipient.eq.'+id+'))');
    }
    assert.equal(q.get('limit'),'50');assert.equal(q.get('order'),'id.desc');
    const raw=q.get('id'), before=raw?Number(raw.replace(/^lt\./,'')):null;
    if(raw)assert.ok(raw.startsWith('lt.')&&Number.isInteger(before));
    const rows=[...history].reverse().filter(r=>(r.sender===id||r.recipient===id)&&(before===null||r.id<before)).slice(0,50);
    state.reads.push({type:idx?'participant_index':'archive_pair',method:req.method,resultCount:rows.length,
      cursor:before!==null,exactProjectionAndScope:true});
    return json(res,200,idx?rows.map(({id,sender,recipient})=>({id,sender,recipient})):rows);
  }
  if(path.startsWith('/rest/v1/'))return json(res,200,[]);
  return json(res,404,{code:'local_fixture'});
 };
}
async function seed(page,actor){
 await page.goto(SITE+'/__qa_blank');
 await page.evaluate(({actor,user})=>{
    localStorage.setItem('wc-locale','vi');
    if(!actor)return;
    localStorage.setItem('wc:tour:account:'+user.id,'1');
    localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:user.id,refresh_token:'synthetic-session-not-a-key',
      expires_at:Math.floor(Date.now()/1000)+3600,user}));
 },{actor,user:actor?clientUser(actor):null});
}
async function readonly(page,archive){
 await text(archive,labels.readonly).waitFor();
 assert.equal(await archive.locator('form,input,textarea,[contenteditable=true]').count(),0);
 for(const op of ['Gửi','Nhắn tin','Kết bạn','Mời','Mời bạn bè','Bỏ chặn'])assert.equal(await button(archive,op).count(),0);
 assert.equal(await page.getByRole('searchbox',{name:'Tìm người chơi',exact:true}).count(),0);
 assert.equal(await archive.getByText(/đã chặn|bị chặn|ai đã chặn/i).count(),0);
}
async function assertRows(archive,start,last,total){
 const list=archive.locator('li.wcs-msg');
 await until(async()=>await list.count()===total,'expected archived row count');
 const values=await list.locator('p').allTextContents();
 assert.deepEqual(values,Array.from({length:total},(_,i)=>'Public synthetic fixture '+(start+i)));
 assert.equal(start+total-1,last);
}
function summarize(s){
 return {privateRequests:s.privateRequests,metadataProfileReads:s.profiles,searchReads:s.searches,inboxReads:s.inboxReads,
   indexGets:s.reads.filter(r=>r.type==='participant_index'),archiveGets:s.reads.filter(r=>r.type==='archive_pair'),
   socialOrUnexpectedMutationRequests:s.writes.length,blockedLearningProgressRequests:s.blockedLearningSync,fixtureErrors:s.errors.length};
}
test('WEB-D1 actual Friends route with strict isolated archive fixtures',{timeout:53000},async t=>{
 assert.deepEqual(readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(x=>x.split(':')[0].trim()),['lo']);
 assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 let s;
 const front=await listen(43961,(req,res)=>req.url==='/__qa_blank'?res.writeHead(200,{'content-type':'text/html'}).end('<title>fixture</title>'):
   serve(req,res,{public:process.env.QA_WEB_DIST,rewrites:[{source:'**',destination:'/index.html'}]}));
 const back=await listen(43962,(req,res)=>api(s)(req,res).catch(e=>{s.errors.push(e?.code??'fixture_error');if(!res.headersSent)res.writeHead(500);res.end();}));
 t.after(()=>{front.close();front.closeAllConnections();back.close();back.closeAllConnections();});
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 t.after(()=>browser.close());
 try{
 for(const id of ['A','B','C','guest']){
  await t.test(id,{timeout:12000},async()=>{
   s=fresh();const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
   const p=await context.newPage();p.setDefaultTimeout(5000);
   try{
    await context.route('**/*',route=>{let origin;try{origin=new URL(route.request().url()).origin;}catch{}return origin===SITE||origin===API?route.continue():route.abort();});
    await seed(p,id==='guest'?null:id);
    await p.goto(SITE+'/friends',{waitUntil:'domcontentloaded'});
    let details={};
    if(id==='guest'){
      await p.waitForURL(url=>url.pathname==='/login');
      assert.equal(await p.getByRole('radio',{name:labels.tab,exact:true}).count(),0);
      assert.equal(s.privateRequests,0);details.loginGuard=true;
    }else{
      await p.getByRole('heading',{name:'Bạn bè',level:1,exact:true}).waitFor();
      const archiveTab=p.getByRole('radio',{name:labels.tab,exact:true});
      await until(()=>s.blockedLearningSync===1,'background signed-in learning sync before archive activation');
      if(id==='A'||id==='B'){
        const peer=id==='A'?'B':'A';
        await p.getByRole('searchbox',{name:'Tìm người chơi',exact:true}).fill(names[peer]);
        await text(p,labels.noSearch).waitFor();
        assert.equal(await button(p,'Kết bạn').count(),0);
        await archiveTab.check();
        await button(p,labels.content(names[peer])).click();
        const arc=p.getByRole('region',{name:labels.content(names[peer]),exact:true});
        await arc.waitFor();await readonly(p,arc);
        assert.equal(p.url().includes('/friends?archive='),true);
        await assertRows(arc,12,61,50);
        await button(arc,labels.more).click();
        await assertRows(arc,1,61,61);
        assert.equal(await button(arc,labels.more).count(),0);
        assert.equal(s.blockedLearningSync,1);
        const snap=[s.reads.filter(x=>x.type==='participant_index').length,s.reads.filter(x=>x.type==='archive_pair').length];
        await p.reload({waitUntil:'domcontentloaded'});
        await arc.waitFor();await readonly(p,arc);await assertRows(arc,12,61,50);
        await until(()=>s.blockedLearningSync===2,'background signed-in learning sync after reload');
        assert.deepEqual([s.reads.filter(x=>x.type==='participant_index').length,s.reads.filter(x=>x.type==='archive_pair').length],[snap[0]+1,snap[1]+1]);
        assert.equal(s.searches,1);
        assert.deepEqual(s.reads.filter(x=>x.type==='archive_pair').map(x=>[x.resultCount,x.cursor]),[[50,false],[11,true],[50,false]]);
        details={openFromNormalFriends:true,searchOmittedFormerPeer:true,readonlyAndNoBlockHint:true,exactVisibleRows:[50,61,50],reloadReprovesPeer:true,otherAccountNeverSeededInThisContext:true};
      }else{
        await archiveTab.check();
        await text(p,labels.empty).waitFor();
        assert.equal(await p.getByRole('button',{name:/^Xem tin nhắn cũ/}).count(),0);
        assert.equal(s.profiles,0);
        assert.deepEqual(s.reads.map(x=>[x.type,x.resultCount]),[['participant_index',0]]);
        details={emptyOrdinaryArchive:true};
      }
    }
    assert.equal(s.blockedLearningSync,id==='A'||id==='B'?2:id==='C'?1:0);
    assert.deepEqual(s.writes,[]);assert.deepEqual(s.errors,[]);
    entries.push({actor:id,status:'PASS',...details,...summarize(s)});
   }catch(error){
    entries.push({actor:id,status:'FAIL',reason:String(error.message).split('\n')[0]
      .replace(/10201020-1234-4789-8123-\d+/g,'<fixture-id>'),...summarize(s)});
    throw error;
   }finally{await context.close();}
  });
 }
 }finally{writeFileSync(process.env.QA_JSON,JSON.stringify({chromium:browser.version(),tree:process.env.QA_TREE,scope:'real Web/Chromium; authenticated mock-only RPC responses and participant database reads',entries},null,2)+'\n');}
});
