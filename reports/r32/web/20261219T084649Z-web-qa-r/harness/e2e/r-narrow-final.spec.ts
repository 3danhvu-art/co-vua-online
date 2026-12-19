import {test,expect} from '@playwright/test';import {signInTestProfile} from './auth';
for(const mode of ['interrupt','undo','rapid-flip'])test('R '+mode,async({page})=>{
  await page.goto('/');
  await page.evaluate(mode => {
    const white = {
      c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'],
      e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'],
    };
    const black = {
      c7: ['boom'], g7: ['zombie'], e7: ['bash'], f7: ['break'],
      e8: ['quick'], d8: ['shield'], a8: ['castle'], b8: ['jump'],
    };
    localStorage.setItem('wc-settings', JSON.stringify({ motion: mode==='reduce'?'reduce':'full', shake: true }));
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ v: 2, white, black, moves: [] }));
  }, mode);
  await signInTestProfile(page);
  await page.goto('/weird');


 const sq=(s:string)=>page.locator('[data-sq="'+s+'"]'), mv=async(a:string,b:string)=>{await sq(a).click();await sq(b).click()};
 await sq('e2').waitFor();
 const cdp=await page.context().newCDPSession(page),flip=page.getByRole('button',{name:/Xoay bàn/}).first(); let triggered=false;
 const nativeButton=async(which:string)=>{const pos=await page.evaluate(which=>{const el=Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(x=>x.textContent?.includes(which));if(!el||!el.offsetWidth)return null;el.scrollIntoView({block:'center',behavior:'instant'});const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return el.contains(document.elementFromPoint(x,y))?{x,y}:null},which);if(!pos)return false;const c={...pos,button:'left' as const,clickCount:1};await cdp.send('Input.dispatchMouseEvent',{type:'mousePressed',...c,buttons:1});await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',...c,buttons:0});return true};
 const mouse=async()=>{if(!await nativeButton('Xoay bàn')){await nativeButton('Nhật ký trận');await nativeButton('Xoay bàn')}};
 await page.exposeFunction('rStarted',async()=>{if(!triggered&&(mode==='interrupt'||mode==='rapid-flip')){triggered=true;await mouse();if(mode==='rapid-flip')await mouse()}});
 const probe=async()=>await page.evaluate(()=>{const w=window as any;w.rEvents=[];const add=(tag:string,t:Element,trusted:boolean)=>w.rEvents.push({tag,ms:+performance.now().toFixed(1),square:t.closest('[data-sq]')?.getAttribute('data-sq')||null,piece:t.closest('[data-sq]')?.getAttribute('aria-label')?.split(',').slice(0,2).join(',')||null,first:document.querySelector('[role=grid] [data-sq]')?.getAttribute('data-sq'),plies:JSON.parse(localStorage.getItem('co-vua:weird-chung-may')!).moves.length,trusted});
 for(const name of ['animationstart','animationcancel','animationend'])document.addEventListener(name,(e:any)=>{if(e.animationName!=='wcb-slide')return;add(name,e.target,e.isTrusted);if(name==='animationstart')void w.rStarted()});
 document.addEventListener('click',(e)=>{if((e.target as Element).closest('button')?.textContent?.includes('Xoay bàn'))add('flip-click',e.target as Element,e.isTrusted)},true)});
 await probe();if(mode==='pre-rotate')await flip.click();
 for(const [a,b] of [['e2','e4'],['d7','d5'],['e4','d5']]){await mv(a,b);await page.waitForTimeout(650)}
 const pre=await page.evaluate(()=>(window as any).rEvents), expected=await sq('d5').getAttribute('aria-label');let post:any=[],next:any=[],restore='none',num=-1;
 if(mode==='undo'){await page.getByRole('button',{name:/Các nước đã đi · Nhật ký trận/}).tap();await page.getByRole('button',{name:'Đi lại'}).click();await expect(sq('d5')).toHaveAccessibleName(/Tốt đen/);num=await page.evaluate(()=>JSON.parse(localStorage.getItem('co-vua:weird-chung-may')!).moves.length);restore='undo';}
 else{await page.addInitScript(()=>{const w=window as any;w.rReload=[];document.addEventListener('animationstart',(e:any)=>{if(e.animationName==='wcb-slide')w.rReload.push([Math.round(performance.now()),(e.target as Element).closest('[data-sq]')?.getAttribute('data-sq')])})});await page.reload();await expect(sq('d5')).toHaveAccessibleName(/Tốt trắng/);await page.waitForTimeout(230);post=await page.evaluate(()=>(window as any).rReload);await mv('h7','h6');await page.waitForTimeout(500);next=await page.evaluate(()=>(window as any).rReload);num=await page.evaluate(()=>JSON.parse(localStorage.getItem('co-vua:weird-chung-may')!).moves.length);restore='reload-next';}
 const st=pre.find((x:any)=>x.tag==='animationstart'), click=pre.find((x:any)=>x.tag==='flip-click'),terminal=st&&pre.find((x:any)=>x.ms>=st.ms&&['animationend','animationcancel'].includes(x.tag)),delta=st&&click?+(click.ms-st.ms).toFixed(1):null, qualified=!!(click?.trusted&&terminal&&delta!==null&&delta>=0&&delta<180&&click.ms<terminal.ms);
 console.log('RMOTION '+JSON.stringify({mode,tree:process.env.Q_C,width:process.env.Q_WIDTH,events:pre,delta,qualified,expected,restore,num,post,next}));
 expect(expected).toMatch(/Tốt trắng/);expect(num).toBe(mode==='undo'?2:4);if(['interrupt','rapid-flip'].includes(mode))expect(qualified,'timing qualification').toBe(true);
 expect(pre.filter((x:any)=>x.tag==='animationstart').map((x:any)=>x.square)).toEqual(mode==='reduce'?[]:['e4','d5','d5']);expect(post.length).toBe(0);if(mode!=='undo')expect(next.length).toBe(mode==='reduce'?0:1);
});
