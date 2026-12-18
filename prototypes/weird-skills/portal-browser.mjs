import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const file=process.argv[2]??'/tmp/WeirdChess-Phong-Thu-Lo-Sau.html';
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
 for(const w of [360,1280]){
 const page=await browser.newPage({viewport:{width:w,height:850},reducedMotion:'reduce',offline:true});
 const errors=[],network=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});await page.goto(pathToFileURL(file).href);
 assert.equal(await page.locator('#scenario option[value^=W]').count(),9);
 for(const mirror of [false,true]){
   if(mirror)await page.locator('#mirror').click();const c=n=>mirror?n[0]+(9-Number(n[1])):n;
   for(const [id,a,b,landing] of [['W01','d2','d4','e5'],['W02','d2','d4',null],['W03','b2','b3','f1'],['W04','d2','d4','g7'],['W05','b2','b3',null],['W06','b2','b3',null],['W07','b2','b3',null],['W08','d2','d4','e5'],['W09','c3','c2','d1']]){
     await page.selectOption('#scenario',id);const square=n=>page.locator('[data-square="'+c(n)+'"]');await square(a).click();await square(b).click();
     assert.equal(await page.locator('#log li').count(),1,id);
     if(landing)assert.match(await square(landing).getAttribute('class'),/arrived/);
     if(id==='W03'){
       assert.match(await page.locator('#gateReadout').innerText(),/chung 19/);assert.match(await page.locator('#status').innerText(),/đang bị chiếu/);
       await square('a1').click();await square('a2').click();assert.match(await page.locator('#gateReadout').innerText(),/chung 20/);
     }
     if(id==='W04')assert.match(await page.locator('#status').innerText(),/chiếu hết/i);
     if(id==='W07')assert.equal(await page.locator('.gate-mark').count(),6);
     if(id==='W08')assert.equal(await page.locator('.gate-mark').count(),0);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
   }
 }
 await page.selectOption('#scenario','D02');assert.equal(await page.locator('.gate-mark').count(),0);assert.equal(await page.locator('#portalInfo').isVisible(),false);
 await page.selectOption('#scenario','S01');assert.equal(await page.locator('.cell .weather-mark').count(),0);
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);await page.close();console.log('PASS '+w+'px: 9 scenarios × 2 colors, checked moves/handoff/mate/cleanup, 0 page errors or HTTP requests.');
 }
}finally{await browser.close()}
