'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const {spawn}=require('node:child_process'), {once}=require('node:events');
const {createServer,request}=require('node:http'),{readFileSync,writeFileSync}=require('node:fs');
const {resolve,join}=require('node:path');
const {chromium}=require('./app/node_modules/playwright');
const serve=require('./app/node_modules/serve-handler');
const {freshDatabase}=require('./app/supabase/tests/gate01.cjs');
const {createTestApi}=require('./app/supabase/tests/gate01-app-api.cjs');
const swap=process.env.W02_SWAP==='1';
const origins={A:'http://127.0.0.1:'+(swap?'42882':'42881'),B:'http://127.0.0.1:'+(swap?'42881':'42882')};
const backend='http://127.0.0.1:42880', auth='http://127.0.0.1:42883';
const local=new Set([backend,auth,...Object.values(origins)]);
const ready=(p,pat)=>p.waitForURL(pat,{timeout:10000});
const wait=async(fn,label,max=8000)=>{const end=Date.now()+max;do{const r=await fn();if(r)return r; await new Promise(r=>setTimeout(r,25));}while(Date.now()<end);throw Error('Timed out: '+label);};
const phase=(n)=>console.log('W02 phase '+n);
const stats=[];
const settle=(id,db)=>db.query("select id, moves, settlement_status, rated from public.games where id=$1",[id]);
const count=(db)=>db.query('select count(*)::int count from public.games').then(r=>r.rows[0].count);
function listen(t,port,fn){const server=createServer(fn);t.after(()=>{server.close();server.closeAllConnections()});server.listen(port,'127.0.0.1');return once(server,'listening');}
function gateway(api){
 return (q,r)=>{
  const origin=q.headers.origin;
  if(origin&&!Object.values(origins).includes(origin)){r.writeHead(403).end();return;}
  if(origin)r.setHeader('access-control-allow-origin',origin);
  r.setHeader('access-control-allow-headers','authorization,apikey,content-profile,x-client-info,content-type,accept,x-qa-bundle');r.setHeader('access-control-allow-methods','GET,POST,OPTIONS');
  if(q.method==='OPTIONS'){r.writeHead(204).end();return;}
  const p=new URL(q.url,auth).pathname;
  if(p==='/rest/v1/rpc/inbox_summary'){
    r.writeHead(200,{'content-type':'application/json'}).end('[{"friend_requests":0,"match_invites":0,"unread_messages":0}]');return;
  }
  if(p==='/rest/v1/learning_progress'&&q.method!=='GET'){r.writeHead(204).end();return;}
  if(q.method==='GET'&&!['/rest/v1/profiles','/rest/v1/games','/auth/v1/user'].includes(p)){
    r.writeHead(200,{'content-type':'application/json'}).end('[]');return;
  }
  const out=request(api.url+q.url,{method:q.method,headers:q.headers},u=>{
    r.writeHead(u.statusCode,u.headers);u.pipe(r);
  });
  out.on('error',()=>{if(!r.headersSent)r.writeHead(503);r.end()});
  q.pipe(out);
 };
}
async function beginBackend(t,build,key,api){
 const cwd=resolve(build==='r32'?'app':'main'), origin=origins[key];
 const proc=spawn(process.execPath,['--import','tsx','server/src/main.ts'],{cwd,env:{
  PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C.UTF-8',NODE_ENV:'test',NODE_OPTIONS:'',PORT:'42880',BIND_HOST:'127.0.0.1',
  SUPABASE_URL:api.url,SUPABASE_PUBLISHABLE_KEY:api.publishableKey,SUPABASE_SECRET_KEY:api.serviceKey,WEB_ORIGIN:origin,
  ...(build==='main'?{WEB_ORIGINS:Object.values(origins).join(',')}:{GAME_OUTBOX_DIR:join(process.cwd(),'outbox-w02')}),
 },stdio:['ignore','pipe','pipe']});
 const done=once(proc,'exit');let lines=0;
 proc.stdout.on('data',s=>{if(String(s).includes('Server cờ vua'))console.log('backend '+build+' bound loopback; original entrypoint');});
 proc.stderr.on('data',()=>{lines++}); // never emit raw service payloads/IDs
 const stop=async()=>{if(proc.exitCode===null&&proc.signalCode===null){proc.kill('SIGTERM');await done;}};
 t.after(stop);
 await wait(()=>fetch(backend+'/health').then(r=>r.ok).catch(()=>false),build+' backend health');
 return {stop,notes:()=>lines};
}
function observe(page){
 const out={events:[],commands:[],ws:0,poll:0,transportUpgrade:0};
 const recording=(payload,side)=>{
  for(const packet of String(payload).split('\x1e')){
   if(packet==='3probe'){out.transportUpgrade++;continue;}
   if(!packet.startsWith('42[')){
    if(side==='RX'&&packet.startsWith('44{')){
     try{const x=JSON.parse(packet.slice(2));out.events.push(['denied',x.data?.code??x.message]);}catch{}
    }
    continue;
   }
   try{
    const p=JSON.parse(packet.slice(2));
    if(side==='TX'){out.commands.push(p[0]);continue;}
    if(['session:ready','session:replaced','game:state','room:created'].includes(p[0]))out.events.push(p);
   }catch{}
  }
 };
 page.on('websocket',socket=>{if(!socket.url().startsWith('ws://127.0.0.1:42880/socket.io'))return;out.ws++;
  socket.on('framereceived',f=>recording(f.payload,'RX'));
  socket.on('framesent',f=>recording(f.payload,'TX'));
 });
 page.on('response',async response=>{const u=response.url();
  if(!u.startsWith(backend+'/socket.io/')||!u.includes('transport=polling'))return;
  out.poll++;
  if(response.request().method()==='GET')try{recording(await response.text(),'RX')}catch{}
  if(response.request().method()==='POST')recording(response.request().postData(),'TX');
 });
 out.lastGame=()=>out.events.filter(e=>e[0]==='game:state').at(-1);
 out.has=(ev)=>out.events.some(x=>x[0]===ev);
 return out;
}
const find=(open)=>open.page.getByRole('button',{name:/^Find a match/});
const board=(open)=>open.page.locator('[data-square="e2"]');
const fire=async(open,a,b)=>{
 await open.page.locator('[data-square="'+a+'"]').click({timeout:7000});
 await open.page.locator('[data-square="'+b+'"]').click({timeout:7000});
};
async function tab(t,browser,build,key,id,path='/menu'){
 const context=await browser.newContext({extraHTTPHeaders:{'x-qa-bundle':build},serviceWorkers:'block',reducedMotion:'reduce'});
 t.after(()=>context.close());
 await context.route('**/*',route=>{try{return local.has(new URL(route.request().url()).origin)?route.continue():route.abort();}catch{return route.abort();}});
 await context.addInitScript(({id,origin})=>{
  if(location.origin!==origin)return;
  localStorage.setItem('wc-locale','en-US');
  localStorage.setItem('wc:tour:account:'+id,'1'); // Returning synthetic account.
  localStorage.setItem('sb-127-auth-token',JSON.stringify({
   access_token:id,refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+3600,
   user:{id,email:'qa@fixture.invalid',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{}},
  }));
 },{id,origin:origins[key]});
 const page=await context.newPage();
 const trace=observe(page); await page.goto(origins[key]+path,{waitUntil:'domcontentloaded'});
 return {page,trace,context,id};
}
async function admitted(x,hasGame=false){
 const frame=await wait(()=>x.trace.events.find(e=>e[0]==='session:ready'), 'ready frame');
 assert.equal(frame[1],hasGame);
 return frame.slice(1);
}
async function denied(tab,expected,room){
 await wait(()=>tab.trace.events.some(e=>e[0]==='denied'&&e[1]===expected),'mixed version refusal '+expected);
 await find(tab).waitFor({timeout:8000});assert.ok(await find(tab).isDisabled());
 const code=tab.page.getByPlaceholder('e.g. K7P2QX');await code.fill(room);
 assert.ok(await tab.page.getByRole('button',{name:'Join',exact:true}).isDisabled());
 const open=tab.page.getByRole('button',{name:'Create a custom casual match'});
 if(await open.isEnabled()){
   await open.click({timeout:4000});
   assert.ok(await tab.page.getByRole('button',{name:'Create room',exact:true}).isDisabled());
 }
 
 const path=new URL(tab.page.url());assert.equal(path.pathname,'/menu');
 if(room)assert.equal(path.searchParams.get('room'),room);
 assert.ok(!tab.trace.has('session:ready')&&!tab.trace.has('game:state')&&!tab.trace.has('room:created'));
 assert.deepEqual(tab.trace.commands.filter(c=>/^queue:|^room:|^game:/.test(c)),[]);
 const note=expected==='unauthorized'?'This online version could not be verified.':null;
 if(note)await tab.page.getByText(note,{exact:false}).waitFor({timeout:8000});
 return {refusal:expected,menuDisabled:true,privateRoomControlsDisabled:true,admissionCommands:0,validInvitePreserved:!!room,pollingResponses:tab.trace.poll,webSocketConnections:tab.trace.ws};
}
function both(a,b,predicate,msg){return wait(()=>a.trace.lastGame()&&b.trace.lastGame()&&predicate(a.trace.lastGame()[1],b.trace.lastGame()[1]),msg);}
test('W02 on exact browser bundles: 4 web/backend combinations and incumbent reconnects', {timeout:115000},async t=>{
 assert.equal(readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(s=>s.includes(':')).map(x=>x.split(':')[0].trim()).join(','),'lo');
 assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
 const fx=await freshDatabase(t); const {db,a,b,c,connect}=fx;
 await db.query('update public.profiles set rating=1200'); // Two ordinary equally ranked players.
 const api=await createTestApi(t,[a,b,c],connect);
 await listen(t,42883,gateway(api));
 for(const port of [42881,42882])await listen(t,port,(q,r)=>{
  const build=q.headers['x-qa-bundle']; if(!['main','r32'].includes(build)){r.writeHead(400).end();return;}
  return serve(q,r,{public:join(process.cwd(),build==='r32'?'app':'main','web/dist'),
   rewrites:[{source:'**',destination:'/index.html'}],
   headers:[{source:'**',headers:[{key:'Cache-Control',value:'no-store'}]}]});
 });
 const browser=await chromium.launch({executablePath:readFileSync('chrome-path.txt','utf8').trim(),
  args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-zygote']});
 t.after(()=>browser.close()); stats.push({browser:browser.version(),postgres:(await db.query('show server_version')).rows[0].server_version,network:'lo only, no routes',originOrder:swap?'swapped':'primary'});
 phase('main/main positive on origin A');
 let engine=await beginBackend(t,'main','A',api);
 let A=await tab(t,browser,'main','A',a),B=await tab(t,browser,'main','A',b);
 assert.deepEqual(await admitted(A),[false]);assert.deepEqual(await admitted(B),[false]);
 await find(A).click({timeout:8000});await find(B).click({timeout:8000});
 await both(A,B,(x,y)=>x.id===y.id,'main game for both');
 await ready(A.page,'**/play');await ready(B.page,'**/play');
 let first=A.trace.lastGame()[1].id;
 let [W,K]=A.trace.lastGame()[2]==='w'?[A,B]:[B,A];
 await fire(W,'e2','e4');
 await both(A,B,(x,y)=>x.moves.length===1&&y.moves.length===1,'main first normal move');
 phase('R3.2/main mixed same account and ordinary valid reconnect');
 let M=await tab(t,browser,'r32','A',W.id,'/menu?room=K7P2QX');
 const mainDenied=await denied(M,'unauthorized','K7P2QX');assert.ok(!W.trace.has('session:replaced'));
 await M.context.close();
 await W.context.close();
 const resumed=await tab(t,browser,'main','A',W.id,'/play');
 assert.deepEqual(await admitted(resumed,true),[true]);
 assert.ok(await wait(()=>resumed.trace.lastGame()?.[1].id===first,'same main game resumed'));
 assert.deepEqual(resumed.trace.lastGame()[1].moves,['e4']);
 await K.page.locator('[data-square="e7"]').click({timeout:8000});await K.page.locator('[data-square="e5"]').click({timeout:8000});
 await both(resumed,K,(x,y)=>x.moves.length===2&&y.moves.length===2,'main continued after valid reconnect');
 assert.equal(await count(db),0);
 stats.push({id:'W02-B01',web:'main',backend:'main',origin:'A',result:'PASS',queue:true,reconnectSameMatch:true,movesAfterReconnect:2,rows:0,pendingAck:'not applicable; no comparable main contract'});
 stats.push({id:'W02-B02',web:'r32',backend:'main',origin:'A',result:'PASS',sameAccountLivePreserved:true,rows:0,...mainDenied});
 await engine.stop();await resumed.context.close();await K.context.close();
 phase('R3.2/R3.2 positive on origin B / actual room invite');
 engine=await beginBackend(t,'r32','B',api);
 A=await tab(t,browser,'r32','B',a);
 assert.deepEqual(await admitted(A),[false,'durable-result-v1',true]);
 await A.page.getByRole('button',{name:'Create a custom casual match'}).click({timeout:8000});
 await A.page.getByRole('button',{name:'Create room',exact:true}).click({timeout:8000});
 const room=(await wait(()=>A.trace.events.find(x=>x[0]==='room:created'),'positive room creation'))[1].code;
 B=await tab(t,browser,'r32','B',b,'/menu?room='+room);
 await both(A,B,(x,y)=>x.id===y.id,'candidate room accepted');
 await ready(A.page,'**/play');await ready(B.page,'**/play');
 assert.equal(new URL(B.page.url()).searchParams.has('room'),false);
 const id=A.trace.lastGame()[1].id;
 [W,K]=A.trace.lastGame()[2]==='w'?[A,B]:[B,A];
 phase('main/R3.2 mixed tab, active incumbent untouched');
 M=await tab(t,browser,'main','B',W.id,'/menu?room='+room);
 const r32Denied=await denied(M,'ONLINE_CAPABILITY_REQUIRED',room);assert.ok(!W.trace.has('session:replaced'));
 await M.context.close();await fire(W,'e2','e4');
 await both(W,K,(x,y)=>x.moves.length===1&&y.moves.length===1,'candidate first move');
 await W.context.close();
 const rejoined=await tab(t,browser,'r32','B',W.id,'/play');
 assert.deepEqual(await admitted(rejoined,true),[true,'durable-result-v1',true]);
 await wait(()=>rejoined.trace.lastGame()?.[1].id===id,'candidate active same game');
 await fire(K,'e7','e5');await both(rejoined,K,(x,y)=>x.moves.length===2&&y.moves.length===2,'candidate active continued');
 api.controls.recordMode='hold-ack';
 await rejoined.page.getByRole('button',{name:'Offer draw',exact:true}).click({timeout:8000});
 await K.page.getByRole('button',{name:'Accept',exact:true}).click({timeout:8000});
 await both(rejoined,K,(x,y)=>x.savingResult&&y.savingResult&&!x.result&&!y.result,'candidate both wait for receipt');
 const row=await wait(async()=>{const q=await settle(id,db);return q.rowCount===1&&q.rows[0];},'committed one candidate game');
 assert.deepEqual(row.moves,['e4','e5']);
 assert.equal(await count(db),1);
 phase('main/R3.2 pending same account denial; compatible reconnect while held');
 M=await tab(t,browser,'main','B',W.id,'/menu?room='+room);
 const pendingDenied=await denied(M,'ONLINE_CAPABILITY_REQUIRED',room);
 assert.ok(!rejoined.trace.has('session:replaced'));await M.context.close();
 await rejoined.context.close();
 const restored=await tab(t,browser,'r32','B',W.id,'/play');
 assert.deepEqual(await admitted(restored,true),[true,'durable-result-v1',true]);
 await wait(()=>restored.trace.lastGame()?.[1].id===id&&restored.trace.lastGame()[1].savingResult,'candidate pending reconnect same id');
 for(const x of [restored,K]){
  assert.equal(x.trace.lastGame()[1].result,null);
  await x.page.getByText('Waiting for the result to be saved…',{exact:true}).waitFor({timeout:8000});
  assert.equal(await x.page.getByRole('button',{name:'Find a new match',exact:true}).count(),0);
 }
 assert.equal(await count(db),1);
 (await wait(()=>api.controls.releaseAck,'release control'))();
 await both(restored,K,(x,y)=>x.id===id&&y.id===id&&x.result?.reason==='agreement'&&y.result?.reason==='agreement','after ACK only terminal');
 for(const x of [restored,K])await x.page.getByRole('button',{name:'Find a new match',exact:true}).waitFor({timeout:8000});
 assert.equal(await count(db),1);
 const ledger=(await db.query('select count(*)::int n from public.wpoint_ledger where ref=$1',[id])).rows[0].n;
 assert.equal(ledger,0);
 assert.equal(api.controls.attempts.length,1);
 assert.deepEqual(api.controls.errors,[]);
 stats.push({id:'W02-B03',web:'main',backend:'r32',origin:'B',result:'PASS',sameAccountLivePreserved:true,sameAccountPendingPreserved:true,beforeAfterRows:1,...r32Denied,pendingRefusal:pendingDenied.refusal});
 stats.push({id:'W02-B04',web:'r32',backend:'r32',origin:'B',result:'PASS',roomAndInvite:true,reconnectLiveSameGame:true,reconnectPendingSameGame:true,bothUIsPendingBeforeAck:true,bothUIsTerminalAfterAck:true,rows:1,ledgerRows:ledger,plies:2,casual:true,writes:1,pollingResponses:restored.trace.poll,webSocketConnections:restored.trace.ws});
 writeFileSync(swap?'evidence/browser-matrix-swapped.json':'evidence/browser-matrix.json',JSON.stringify(stats,null,2)+'\n');
 await engine.stop();
});

