const assert=require('node:assert/strict');
const {chromium}=require('@playwright/test');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {}),args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:360,height:620},deviceScaleFactor:1,hasTouch:true,isMobile:true});
  const errs=[];page.on('pageerror',err=>errs.push(String(err)));
  await page.goto(process.env.GUARD_LAB_URL || 'http://127.0.0.1:4179/qa/guard/',{waitUntil:'networkidle'});
  const lab=page.locator('.guard-lab');
  await lab.waitFor();
  async function assertPose(square,kind) {
    const node=page.locator(`[data-sq="${square}"] .wcb-piece[data-guard-pose="${kind}"]`);
    await node.waitFor();
    assert.equal(await node.evaluate(el=>el.getAnimations().some(a=>a.effect?.getKeyframes().length>5)),true);
  }
  await page.getByRole('button',{name:'Thử cú ăn c3 × d5'}).click();
  await assertPose('c3','block');
  assert.equal(await lab.getAttribute('data-limited'),'true');
  assert.equal(await lab.getAttribute('data-turn'),'b');
  assert.match(await lab.textContent(),/Ô đi của Xe d5:/);
  assert.equal(await page.locator('[data-sq="d5"] .wcb-piece img').count(),1);
  if (process.env.GUARD_SCREENSHOT) await page.screenshot({path:process.env.GUARD_SCREENSHOT});
  await page.getByRole('button',{name:'Đi Xe d5 → d6'}).click();
  assert.equal(await lab.getAttribute('data-limited'),'false');
  assert.equal(await page.locator('[data-sq="d6"] .wcb-piece img').count(),1);
  await page.getByRole('button',{name:'Phản Chấn',exact:true}).click();
  await page.getByRole('button',{name:'Thử cú ăn c3 × d5'}).click();
  await assertPose('c3','recoil');
  assert.equal(await lab.getAttribute('data-locked'),'true');
  assert.equal(await page.locator('[data-sq="c3"] .wcb-piece img').count(),1);
  await page.getByRole('button',{name:'Đi Vua h8 → g8'}).click();
  assert.equal(await lab.getAttribute('data-locked'),'true');
  await page.getByRole('button',{name:'Đi quân khác để hết choáng'}).click();
  assert.equal(await lab.getAttribute('data-locked'),'false');
  await page.getByRole('button',{name:'Break × Phản Chấn'}).click();
  await page.getByRole('button',{name:'Thử cú ăn c3 × d5'}).click();
  await assertPose('d5','break');
  assert.equal(await lab.getAttribute('data-locked'),'true');
  assert.equal(await page.locator('[data-sq="c3"] .wcb-piece img').count(),0);
  assert.equal(await page.locator('[data-sq="d5"] .wcb-piece img').count(),1);
  assert.match(await lab.textContent(),/Break xuyên được/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
  await page.evaluate(async()=>{document.documentElement.dataset.motion='reduce';await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
  await page.getByRole('button',{name:'Khiên',exact:true}).click();
  await page.getByRole('button',{name:'Thử cú ăn c3 × d5'}).click();
  assert.equal(await lab.getAttribute('data-limited'),'true');
  assert.equal(await page.locator('[data-guard-pose]').count(),0);
  assert.deepEqual(errs,[]);
  console.log('PASS: 360px Chromium UI, Shield step+expiry, Recoil+expiry, Break landing+stun, local motion on all three and none when reduced; no page errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
