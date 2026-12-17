const assert=require('node:assert/strict');
const {chromium}=require('@playwright/test');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
 try {
 const page=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:1,hasTouch:true,isMobile:true});
 const errors=[];page.on('pageerror',err=>errors.push(String(err)));
 await page.goto(process.env.SWAP_LAB_URL || 'http://127.0.0.1:4180/qa/transpose/',{waitUntil:'networkidle'});
 const lab=page.locator('.swap-lab');
 const tile=sq=>page.locator('[data-sq="'+sq+'"]');
 await tile('d4').click();
 assert.equal(await tile('f6').evaluate(el=>el.classList.contains('abt')),true);
 await tile('f6').click();
 await page.waitForFunction(()=>['d4','f6'].every(sq=>document.querySelector('[data-sq="'+sq+'"] .wcb-piece')?.getAnimations().some(a=>a.effect?.getKeyframes().length===6)));
 assert.match(await page.locator('[data-swap-position]').textContent(),/d4: Xe · f6: Tượng/);
 assert.equal(await lab.getAttribute('data-turn'),'b');
 assert.equal(await lab.getAttribute('data-check'),'false');
 assert.equal(await lab.getAttribute('data-count'),'1');
 await page.getByRole('button',{name:'Đổi chỗ tạo chiếu'}).click();
 await tile('c3').click();await tile('e5').click();
 assert.match(await page.locator('[data-swap-position]').textContent(),/c3: Mã · e5: Xe/);
 assert.equal(await lab.getAttribute('data-turn'),'b');
 assert.equal(await lab.getAttribute('data-check'),'true');
 await page.evaluate(async()=>{document.documentElement.dataset.motion='reduce';await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
 await page.getByRole('button',{name:'Đặt lại'}).click();
 await tile('c3').click();await tile('e5').click();
 assert.match(await page.locator('[data-swap-position]').textContent(),/c3: Mã · e5: Xe/);
 assert.equal(await lab.getAttribute('data-check'),'true');
 assert.equal(await page.evaluate(()=>['c3','e5'].some(sq=>document.querySelector('[data-sq="'+sq+'"] .wcb-piece')?.getAnimations().some(a=>a.effect?.getKeyframes().length===6))),false);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
 assert.deepEqual(errors,[]);
 console.log('PASS: 360px Chromium, legal allied target, one turn, no capture geometry, check and reduced motion.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
