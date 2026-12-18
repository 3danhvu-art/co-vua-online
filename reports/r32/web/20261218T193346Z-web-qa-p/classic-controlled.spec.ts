import { test, expect } from '@playwright/test';
for(const delay of [65,950])test('controlled click '+delay, async({page})=>{
  await page.addInitScript((delay)=>{
    localStorage.setItem('wc-locale','vi');localStorage.setItem('wc-settings',JSON.stringify({motion:'full'}));
    let started=false;new MutationObserver(()=>{
      const board=document.querySelector('[data-orientation]'),btn=Array.from(document.querySelectorAll('button')).find(b=>b.textContent?.includes('Xoay bàn'));
      if(started||!btn||!board)return;started=true;const t=performance.now(),q=(window as any).q={click:null,orientation:[],done:false};
      const take=()=>q.orientation.push([Math.round(performance.now()-t),board.getAttribute('data-orientation')]);take();
      const o=new MutationObserver(take);o.observe(board,{attributes:true,attributeFilter:['data-orientation']});setTimeout(()=>{q.click=Math.round(performance.now()-t);btn.click()},delay);
      setTimeout(()=>{take();q.done=true;o.disconnect()},delay+1500)
    }).observe(document,{subtree:true,childList:true})
  },delay);
  await page.goto('/local/classic');await page.waitForFunction(()=>(window as any).q?.done);const q=await page.evaluate(()=>(window as any).q);console.log('QACTRL',JSON.stringify(q));expect(q.orientation.at(-1)[1]).toBe('black');
});
