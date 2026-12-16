// Run after npm ci and npm run build. Executes the real root npm start.
// A test-only guard constrains the launcher's requested all-interface bind
// to loopback, so this command never exposes a development preview.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {mkdtemp,readFile,rm,writeFile}=require('node:fs/promises');
const {createServer}=require('node:net');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const {test}=require('node:test');
const {setTimeout:sleep}=require('node:timers/promises');
const root=resolve(__dirname,'..');

test('R3-10 root npm start serves built SPA, assets, static predecessors and QA headers on PORT', {timeout:30_000}, async t=>{
  const appIndex=await readFile(join(root,'web/dist/index.html'),'utf8');
  const about=await readFile(join(root,'web/dist/gioi-thieu/index.html'),'utf8');
  const qaHtml=await readFile(join(root,'web/dist/qa/nhat-nguyet/index.html'),'utf8');
  const asset=appIndex.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
  assert.ok(asset);
  const dir=await mkdtemp(join(tmpdir(),'gate01-frontend-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const guard=join(dir,'loopback.cjs');
  await writeFile(guard,`
    const net=require('node:net');
    const listen=net.Server.prototype.listen;
    net.Server.prototype.listen=function(port,host,...rest){
      if (port!==Number(process.env.PORT)||host!=='0.0.0.0') throw new Error('Unexpected test listener');
      const server=listen.call(this,port,'127.0.0.1',...rest);
      server.once('listening',()=>console.log('Gate01 loopback test listener:',server.address().address,server.address().port));
      return server;
    };
  `,{mode:0o600});
  const reserve=createServer().listen(0,'127.0.0.1');
  await once(reserve,'listening');
  const {port}=reserve.address();
  await new Promise((resolve,reject)=>reserve.close(e=>e?reject(e):resolve()));
  const child=spawn('npm',['start'],{cwd:root,detached:true,stdio:['ignore','pipe','pipe'],
    env:{PATH:process.env.PATH,HOME:dir,PORT:String(port),NODE_OPTIONS:'--require='+guard}});
  let output='';
  for(const source of [child.stdout,child.stderr])source.on('data',b=>{output+=b;});
  const exit=once(child,'exit');
  t.after(async()=>{
    try {process.kill(-child.pid,'SIGTERM');} catch(e){if(e.code!=='ESRCH')throw e;}
    await exit;
  });
  const end=Date.now()+10_000;
  while(!output.includes('Gate01 loopback test listener: 127.0.0.1 '+port)&&Date.now()<end&&child.exitCode===null) await sleep(30);
  assert.match(output,new RegExp('WeirdChess frontend listening on '+port));
  assert.match(output,new RegExp('Gate01 loopback test listener: 127\\.0\\.0\\.1 '+port));
  const url=`http://127.0.0.1:${port}`;
  for(const path of ['/','/history?tab=ranked','/shop','/history?tab=ranked']){
    const response=await fetch(url+path);
    assert.equal(response.status,200,path);
    assert.equal(await response.text(),appIndex,path);
  }
  const js=await fetch(url+asset);
  assert.equal(js.status,200);
  assert.match(js.headers.get('content-type')??'',/javascript/);
  await js.arrayBuffer();
  for(const path of ['/assets/gate01-missing-file.js','/qa/gate01-missing-file']){
    const response=await fetch(url+path);
    assert.equal(response.status,404,path);
    await response.text();
  }
  const page=await fetch(url+'/gioi-thieu/');
  assert.equal(page.status,200);
  assert.equal(await page.text(),about);
  const qa=await fetch(url+'/qa/nhat-nguyet/');
  assert.equal(qa.status,200);
  assert.equal(await qa.text(),qaHtml);
  assert.match(qa.headers.get('x-robots-tag')??'',/noindex, nofollow/);
  assert.equal(qa.headers.get('cache-control'),'no-store');
  assert.match(qa.headers.get('content-security-policy')??'',/connect-src 'none'/);
  t.diagnostic('Actual npm start + PORT; isolated loopback guard; deep-link reload, missing assets, static pages and QA headers.');
});
