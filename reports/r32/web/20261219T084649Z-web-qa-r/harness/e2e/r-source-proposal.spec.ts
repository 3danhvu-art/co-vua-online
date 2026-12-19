import {test,expect,type Page} from '@playwright/test';
import {authOrigin,signInTestProfile} from './auth';
for(const mode of ['old','none','twoF','reverse'])for(const known of [false,true])test(mode+' '+(known?'known':'empty'),async({context,page})=>{
 const tabs=new Map<Page,string>(), start=Date.now(),ev:any[]=[],memo=new Map<Page,string>(); let stage='boot', offline=false;
 const row={user_id:'e2e-player',updated_at:'2020-01-01T00:00:00Z',puzzle_rating:801,puzzle_streak:1,puzzle_best_streak:1,solved_puzzle_ids:['sample'],failed_puzzle_ids:[],completed_lesson_ids:['sample']};
 await page.goto('/');await signInTestProfile(page);await page.unrouteAll();
 await context.addInitScript(()=>{
  const w=window as any;w.clock=[];
  const t=w.setTimeout.bind(w);w.setTimeout=function(fn:any,ms:number,...args:any[]){if(ms!==1500||typeof fn!=='function')return t(fn,ms,...args);w.clock.push(['debounce-schedule',Math.round(performance.now())]);return t(function(...a:any[]){w.clock.push(['debounce-fire',Math.round(performance.now())]);return fn(...a)},ms,...args)};
  const f=w.fetch.bind(w);w.fetch=function(input:any,opt:any){const u=typeof input==='string'?input:input.url;if(u?.includes('/rest/v1/learning_progress'))w.clock.push([opt?.method||input.method||'GET',Math.round(performance.now())]);return f(input,opt)};
  document.addEventListener('visibilitychange',()=>w.clock.push(['visibility:'+document.visibilityState,Math.round(performance.now())]));
 });
 await context.route(authOrigin+'/**',async route=>{
  const req=route.request(),tab=req.frame().page(),p=new URL(req.url()).pathname;
  if(p==='/rest/v1/learning_progress'){
   let method=req.method(),offlineHere=offline&&tab===page,c=Date.now()-start;
   ev.push({tab:tabs.get(tab),bundle:await tab.locator('script[type=module][src]').first().getAttribute('src'),method,stage,clock:c,action:method!=='GET'?'blocked-not-forwarded':offlineHere?'offline':'local-read'});
   if(method!=='GET'||offlineHere){await route.abort('internetdisconnected');return}
   await route.fulfill({json:known?[row]:[]});return;
  }await route.fulfill(p==='/rest/v1/profiles'?{json:[{display_name:'Fixture',rating:1200}]}:{status:404,json:{}});
 });
 const other=mode==='none'?null:await context.newPage();tabs.set(page,'edit-RP');if(other)tabs.set(other,'read-'+(mode==='twoF'?'F':'base'));
 async function firstRead(other:Page){stage='mount-readonly';await other.goto('/learn?qa='+(mode==='twoF'?'RP':'b'));await expect(other.locator('#learn-title')).toBeVisible();await other.waitForTimeout(350)}
 if(other&&mode==='reverse')await firstRead(other);
 stage='open-owned-courses';await page.goto('/courses?qa=RP');await page.locator('.wccr-lesson-btn').first().click();
 const net=await context.newCDPSession(page);await net.send('Network.enable');await net.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});offline=true;stage='offline-edit';
 await page.locator('[data-square=e1]').first().click();await page.locator('[data-square=g1]').first().click();
 await expect.poll(()=>page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('co-vua:learning-v2:')&&localStorage.getItem(k)?.includes('fide-castling')))).toBe(true);
 await page.waitForTimeout(1800);
 if(other&&mode!=='reverse')await firstRead(other);if(other&&mode==='reverse'){await other.bringToFront();await other.waitForTimeout(200)}
 stage='return-and-reconnect';await page.bringToFront();offline=false;await net.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await page.waitForTimeout(1750);
 const timeline:any={};for(const [tab,name] of tabs)timeline[name]=await tab.evaluate(()=>(window as any).clock);const posts=ev.filter(x=>x.method!=='GET');
 console.log('RSRC '+JSON.stringify({mode,known,owner:'same synthetic fixture',ev,timeline,posts:posts.length,forwarded:0}));
 expect(posts).toHaveLength(0);
});
