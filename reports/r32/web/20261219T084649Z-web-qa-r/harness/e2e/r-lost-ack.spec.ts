import {test,expect} from '@playwright/test';import {authOrigin,signInTestProfile} from './auth';
for(const mode of ['drop-ack'])test('state '+mode,async({page,context})=>{
 const tree=process.env.Q_C;const row={user_id:'e2e-player',updated_at:'2020-01-01T00:00:00Z',puzzle_rating:801,puzzle_streak:1,puzzle_best_streak:1,solved_puzzle_ids:['fixture-puzzle'],failed_puzzle_ids:[],completed_lesson_ids:['fide-en-passant']};
 let simulatedCommit=0,posts=0,gets=0,ack=0,offline=false,stage='mount',release=()=>{},entered=()=>{};const down=new Promise<void>(ok=>release=ok),arrive=new Promise<void>(ok=>entered=ok);const obs:any[]=[];
 await page.goto('/');if(mode!=='guest')await signInTestProfile(page);await page.unrouteAll();
 if(mode.includes('quota'))await page.addInitScript(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('co-vua:learning-v2:'))throw new DOMException('QA quota','QuotaExceededError');return set.call(this,k,v)}});
 await context.route(authOrigin+'/**',async r=>{const req=r.request(),p=new URL(req.url()).pathname;if(p!=='/rest/v1/learning_progress'){await r.fulfill(p==='/rest/v1/profiles'?{json:[{display_name:'Fixture',rating:1200}]}:{status:404,json:{}});return}
 if(req.method()==='GET'){gets++;if(offline){await r.abort('internetdisconnected');return}await r.fulfill({json:mode==='cloud-quota'?[row]:[]});return}
 posts++;if((mode==='ack'||mode==='drop-ack')&&stage==='edit'&&posts===1&&req.postDataJSON().user_id==='e2e-player'){simulatedCommit++;entered();await down;if(mode==='ack'){ack++;await r.fulfill({json:{}})}else await r.abort('connectionreset')}else{await r.abort('internetdisconnected')}});
 const read=async(when:string)=>{obs.push(await page.evaluate(({when})=>{const e=document.querySelector('.wccr-sync,.wcpz-sync'),keys=Object.keys(localStorage).filter(k=>k.startsWith('co-vua:learning-v2:'));return{when,status:e?.getAttribute('data-status')||null,text:e?.textContent?.trim()||null,lessonOnDisk:keys.some(k=>k.endsWith('co-vua:courses')&&localStorage.getItem(k)?.includes('fide-castling')),serverLessonOnDisk:keys.some(k=>k.endsWith('co-vua:courses')&&localStorage.getItem(k)?.includes('fide-en-passant')),done:document.querySelectorAll('.wccr-lesson-btn.done').length}}, {when}))};
 await page.goto('/courses?qa='+tree);
 if(mode==='guest'){await page.waitForTimeout(800);await read('guest');console.log('RSTATE '+JSON.stringify({mode,tree,obs,gets,posts,ack,route:new URL(page.url()).pathname}));expect(posts).toBe(0);return}
 await page.locator('.wccr-lesson-btn').first().waitFor();await page.waitForTimeout(350);await read('initial-course');
 if(['empty','cloud-quota'].includes(mode)){await page.goto('/puzzles?qa='+tree);await page.locator('.wcpz-sync').waitFor();await page.waitForTimeout(350);await read('puzzle');}
 else{
 await page.locator('.wccr-lesson-btn').first().click();let cdp=await context.newCDPSession(page);if(mode.startsWith('offline')){offline=true;await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})}
 stage='edit';await page.locator('[data-square=e1]').first().click();await page.locator('[data-square=g1]').first().click();await page.locator('.wccr-lesson-panel button').first().click();await read('after-user-edit');
 if(mode==='ack'||mode==='drop-ack'){await arrive;await read('in-flight-before-reply');release();await page.waitForTimeout(8500);await read('after-result')}
 if(mode.startsWith('offline')){await page.waitForTimeout(1700);await read('offline-settled');stage='reload';await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 // App resources are available again. Service remains offline during reload so RAM loss is distinguishable from rehydration.
 await page.reload();await page.locator('.wccr-lesson-btn').first().waitFor();await page.waitForTimeout(200);await read('reload-service-offline');}
 }
 console.log('RSTATE '+JSON.stringify({mode,tree,obs,gets,posts,ack,simulatedCommit}));
 if(mode==='empty')expect(obs.every(x=>!/(Synced|Đã đồng bộ)/i.test(x.text||''))).toBe(true);
 if(mode==='cloud-quota')expect(obs.every(x=>x.status==='cloud-read'&&!x.serverLessonOnDisk)).toBe(true);
 if(mode==='offline')expect(obs.at(-1)).toMatchObject({status:'pending',done:1,lessonOnDisk:true});
 if(mode==='offline-quota'){expect(obs.find(x=>x.when==='offline-settled')).toMatchObject({status:'memory-only',done:1,lessonOnDisk:false});expect(obs.at(-1)).toMatchObject({done:0,lessonOnDisk:false})}
 if(mode==='ack'||mode==='drop-ack'){expect(simulatedCommit).toBe(1);expect(posts).toBe(1);expect(obs.find(x=>x.when==='in-flight-before-reply').status).toBe('sending');expect(obs.at(-1).status).toBe(mode==='ack'?'saved':'unknown');}
});
