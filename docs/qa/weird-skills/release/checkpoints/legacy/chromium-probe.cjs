const {chromium}=require('playwright'),assert=require('assert/strict'),fs=require('fs'),crypto=require('crypto');
const k='co-vua:weird-chung-may',origin='http://offline-fixture.test';const snapshots=require('./native.json');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||require('path').resolve('test-headless/qa-chromium'),args:['--disable-gpu','--disable-webgl']});const tests=[];const fail=[];
try{
for(const item of snapshots.filter(x=>x.id.startsWith('ice-')||x.id.startsWith('fog-')||x.id==='castle-v2-pending')){
 const ctx=await browser.newContext({locale:'vi-VN',acceptDownloads:true});const raw=JSON.stringify(item.save);const page=await ctx.newPage();page.setDefaultTimeout(4000);
 await ctx.route('**/*',route=>{let u=new URL(route.request().url());if(u.origin!==origin)return route.abort();if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<title>QA</title>'});
 const match=u.pathname.match(/^\/(6079986|7033b55)\/(index.html|app.js)$/);if(match)return route.fulfill({path:'out/'+match[1]+'/'+match[2],contentType:match[2].endsWith('.js')?'text/javascript':'text/html'});return route.fulfill({status:404,body:''});});
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 const open=async ref=>{await page.goto(origin+'/'+ref+'/index.html');await page.waitForFunction(()=>document.querySelector('.wc')||document.querySelector('.wc-panel'));};
 const view=async()=>{await page.getByRole('gridcell').first().waitFor();return {board:(await page.getByRole('gridcell').evaluateAll(xs=>xs.map(x=>x.getAttribute('aria-label')).sort())),turn:await page.getByRole('status').innerText(),hand:await page.locator('[aria-label="Bài trên tay"] .wc-card').evaluateAll(xs=>xs.map(x=>x.getAttribute('aria-label')??x.textContent))}};
 const rawNow=()=>page.evaluate(k=>localStorage.getItem(k),k);const pass=page.getByRole('button',{name:'Bỏ nước đi thêm'});let trace={};try{
 await page.goto(origin+'/');await page.evaluate(([k,v])=>localStorage.setItem(k,v),[k,raw]);await open('6079986');const base=await view();assert.equal(base.board.length,64);assert.equal(await rawNow(),raw);trace.initial=hash(base);await open('7033b55');
 if(item.id.startsWith('ice-')){
 const warning=page.getByText(/Ván đã lưu không tương thích với luật thẻ bài hiện tại/);await warning.waitFor();assert.equal(await page.getByRole('gridcell').count(),0);assert.equal(await rawNow(),raw);assert.equal(await page.evaluate(k=>localStorage.getItem(k+':archive:v1'),k),null);
 const link=page.getByRole('button',{name:/Tải.*sao lưu|Tải.*bản sao|Xuất.*bản sao/});if(!(await link.count()))throw Error('Export button not matched: '+JSON.stringify(await page.getByRole('button').allTextContents()));
 const waiting=page.waitForEvent('download');await link.click();const download=await waiting;const buf=[];for await (const x of await download.createReadStream())buf.push(x);const backup=JSON.parse(Buffer.concat(buf));assert.equal(backup.sourceKey,k);assert.deepEqual(backup.records,[raw]);assert.equal(await rawNow(),raw);trace.exportExact=true;await open('6079986');assert.deepEqual(await view(),base);assert.equal(await rawNow(),raw);trace.rollbackExact=true;
 }else if(item.id==='castle-v2-pending'){
 assert.deepEqual(await view(),base);assert.equal(base.turn,'Lượt Trắng');await pass.click();await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).moves.length===10,k);const after=await rawNow();assert.deepEqual(JSON.parse(after).moves,snapshots.find(x=>x.id==='castle-v2-pass').save.moves);
 const afterView=await view();assert.equal(afterView.turn,'Lượt Đen');for(const r of ['7033b55','6079986']){await open(r);assert.equal(await pass.count(),0);assert.deepEqual(await view(),afterView);assert.equal(await rawNow(),after);}trace.passed='d1d1';trace.reloadRollbackBlack=true;
 }else{
 assert.deepEqual(await view(),base);assert.ok(base.hand.length>0);if(item.id.endsWith('-1'))assert.ok(base.board.some(x=>x.startsWith('e3')&&x.includes('sương dày')));await open('6079986');assert.deepEqual(await view(),base);assert.equal(await rawNow(),raw);trace.handBoardRollbackMatch=true;
 }
 assert.deepEqual(errs,[]);tests.push({id:item.id,pass:true,...trace});
 }catch(e){tests.push({id:item.id,pass:false,error:e.message,uncaught:errs});fail.push(item.id);}
 await ctx.close();
}
const result={chromium:browser.version(),environment:'Headless Chromium, two isolated esbuild entry points rendering exact WeirdLocal components; intercepted local example origin; no external servers, routing, CSS or screenshots.',tests};fs.writeFileSync('chromium.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));if(fail.length)process.exitCode=1;
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
