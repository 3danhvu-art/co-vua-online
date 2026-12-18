const assert=require('node:assert/strict');
const {chromium}=require('@playwright/test');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:360,height:660},deviceScaleFactor:1,hasTouch:true,isMobile:true});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(process.env.REST_LAB_URL||'http://127.0.0.1:4182/qa/rest/',{waitUntil:'networkidle'});
  const lab=page.locator('.rest-lab'),button=name=>page.getByRole('button',{name,exact:true});
  for(const [text,left] of [
    ['Mã Đen ăn Tốt c4','3'],['Đi e2 → e3','2'],['Đi a7 → a6','2'],['Đi f1 → g2','1'],
    ['Đi a6 → a5','1'],['Đi e3 → e4','0'],['Đi a5 → a4','0'],
  ]){
   await button(text).click();
   assert.equal(await lab.getAttribute('data-left'),left);
   assert.equal(await page.locator('.rest-tray').count(),0);
   const rail=page.locator('.wcb-frame > .rest-rail-marker');
   assert.equal(await rail.locator('.rest-count').textContent(),left);
   const boardBox=await page.locator('.wcb-frame').boundingBox(),railBox=await rail.boundingBox();
   assert.ok(railBox.y+railBox.height<=boardBox.y+boardBox.height+1);

   assert.equal(await page.locator('.rest-plus').count(),left==='0'?1:0);
   if(text==='Mã Đen ăn Tốt c4')await page.waitForFunction(()=>document.querySelector('.rest-flight')?.getAnimations().some(a=>a.id==='rest-journey'));
   assert.match(await page.locator('[data-sq="c4"] .wcb-piece img').getAttribute('src'),/bn\.png$/);
  }
  assert.equal(await page.locator('[data-sq="b2"]').evaluate(node=>node.classList.contains('tgt')),true);
  await page.locator('[data-sq="b2"]').click();
  assert.equal(await lab.getAttribute('data-left'),'-1');
  assert.match(await page.locator('[data-sq="b2"] .wcb-piece img').getAttribute('src'),/wp\.png$/);
  assert.equal(await page.locator('.rest-plus').count(),0);
  assert.equal(await page.locator('.rest-rail-marker .rest-count').count(),0);
  assert.match(await page.locator('[data-sq="c4"] .wcb-piece img').getAttribute('src'),/bn\.png$/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  await button('Đặt lại').click();
  await button('Mã Đen ăn Tốt c4').click();
  assert.equal(await lab.getAttribute('data-left'),'3');
  assert.equal(await page.locator('.rest-flight').evaluate(el=>el.getAnimations().filter(a=>a.id==='rest-journey').length),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: 360px, owner-only countdown, b2 home return, attacker persists, one reserve removed.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
