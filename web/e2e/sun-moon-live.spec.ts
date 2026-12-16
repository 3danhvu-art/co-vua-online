import { expect, test } from '@playwright/test';
import { authOrigin,signInTestProfile } from './auth';
import type { LiveState } from '../src/events/sunMoonLive';

test.skip(process.env.VITE_SUN_MOON_ACCOUNT_EVENT !== 'true', 'Only run against the opted-in staging client.');

const url='/events/sun-moon-launch';
const createState=():LiveState=>({
  id:'sm-launch-v1',version:'sm-v1',phase:'earning',signedIn:true,today:'2026-12-16',
  start:'2026-12-16T00:00+07:00',earnEnds:'2026-12-31T00:00+07:00',spendEnds:'2027-01-01T00:00+07:00',
  cost:150,solveMarks:30,solvePoints:15,onlinePoints:15,onlineMarks:15,onlineCap:3,onlineMinPlies:20,
  softStart:60,hardPull:70,pityStepBp:100,activity:0,goal:300,mainPrize:false,freeAvailable:true,
  wallet:{sun:{marks:0,stars:0,misses:0,pulls:0,odds:[]},moon:{marks:0,stars:0,misses:0,pulls:0,odds:[]}},
  solved:[],checkins:[],calendar:[{step:1,sun_marks:0,moon_marks:100,sun_stars:0,moon_stars:1}],
  onlineUsed:0,online:[],inventory:[],shop:[],frames:[],chestOdds:[],
});

test('live event saves a versioned multi-move solution and safely reconciles lost receipts',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('wc-locale','vi'));
  await page.goto('/');
  await signInTestProfile(page);
  const state=createState();
  let loseFirstReceipt=true;
  const claims:Record<string,unknown>[]=[];
  await page.route(authOrigin+'/rest/v1/rpc/sun_moon_progress', async route=>{
    expect(route.request().method()).toBe('GET');
    await route.fulfill({json:state});
  });
  await page.route(authOrigin+'/rest/v1/rpc/sun_moon_action', async route=>{
    const input=route.request().postDataJSON();
    claims.push(input);
    if(input.p_action==='solve'){
      expect(input.p_target).toBe('sm-v1-sun-06');
      expect(input.p_moves).toEqual(['e4f6','d7h7']);
      state.solved.push(input.p_target);
      state.wallet.sun.marks+=30; state.activity+=15;
      await route.fulfill({json:{ok:true,code:'ok',state}});
      return;
    }
    if(input.p_action==='checkin'&&loseFirstReceipt){
      state.checkins.push(state.today);
      state.wallet.moon.marks+=100;state.wallet.moon.stars++;
      loseFirstReceipt=false;
      await route.abort('connectionreset');
      return;
    }
    expect(input.p_request).toBe(claims.at(-2)?.p_request);
    await route.fulfill({json:{ok:true,code:'ok',replayed:true,state}});
  });
  await page.goto(url);
  const live=page.locator('#nhat-nguyet-live');
  await expect(live).toBeVisible();
  await expect(live.getByText(/không dùng Wpoint hay tiền thật/i)).toBeVisible();
  await live.getByRole('button',{name:'Nhật 6',exact:true}).click();
  const board=live.getByRole('grid',{name:'Bàn cờ thử thách'});
  for(const sq of ['e4','f6','d7','h7']) await board.locator('[data-sq='+sq+']').click();
  await expect(live.locator('[data-balance=sun]')).toContainText('30 Ấn');
  await live.getByRole('button',{name:'Điểm danh',exact:true}).click();
  await live.getByRole('button',{name:'Nhận mốc hôm nay'}).click();
  const retry=live.getByRole('button',{name:'Gửi lại yêu cầu cũ'});
  await expect(retry).toBeVisible();
  await page.reload();
  await expect(retry).toBeVisible();
  await retry.click();
  await expect(retry).toBeHidden();
  await expect(live.locator('[data-balance=moon]')).toContainText('100 Ấn · 1 Sao');
  await live.getByRole('button',{name:'Điểm danh',exact:true}).click();
  await expect(live.getByRole('button',{name:'Nhận mốc hôm nay'})).toBeDisabled();
  expect(claims.map(x=>x.p_action)).toEqual(['solve','checkin','checkin']);
});

test('guest can see published timeline but cannot draw or earn; spend window is accurately labeled',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('wc-locale','vi'));
  const snapshot=createState();
  snapshot.signedIn=false;snapshot.phase='spend';
  await page.route(authOrigin+'/rest/v1/rpc/sun_moon_progress',route=>route.fulfill({json:snapshot}));
  await page.goto(url);
  const live=page.locator('#nhat-nguyet-live');
  await expect(live.getByText('Sự kiện thật · Chỉ tiêu phần đã tích')).toBeVisible();
  await expect(live.getByRole('link',{name:'Đăng nhập để lưu và nhận thưởng'})).toBeVisible();
  await expect(live.getByText(/Hết giờ kiếm thưởng/)).toBeVisible();
  await expect(live.getByText(/Hết giờ tiêu/)).toBeVisible();
  await live.getByRole('button',{name:'Vòng quay',exact:true}).click();
  await expect(live.getByRole('button',{name:'Quay 1 Sao',exact:true})).toBeDisabled();
  await expect(page.locator('#nhat-nguyet-preview')).toHaveCount(0);
});

test('live prize reveal uses the server receipt exactly once',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('wc-locale','vi');
    localStorage.setItem('wc-settings',JSON.stringify({motion:'reduce'}));
  });
  await page.goto('/');
  await signInTestProfile(page);
  const state=createState();state.wallet.moon.stars=1;
  let calls=0;
  await page.route(authOrigin+'/rest/v1/rpc/sun_moon_progress',route=>route.fulfill({json:state}));
  await page.route(authOrigin+'/rest/v1/rpc/sun_moon_action',async route=>{
    const p=route.request().postDataJSON();calls++;
    expect(p.p_action).toBe('draw');expect(p.p_banner).toBe('moon');
    expect(p).not.toHaveProperty('roll');
    state.wallet.moon.stars=0;state.wallet.moon.pulls=1;
    await route.fulfill({json:{ok:true,code:'ok',state,result:{item:'moon-skin',kind:'skin',banner:'moon',label:'Nguyệt Điện · Bản Đêm'}}});
  });
  await page.goto(url);
  const live=page.locator('#nhat-nguyet-live');
  await live.getByRole('button',{name:'Vòng quay',exact:true}).click();
  await live.getByRole('button',{name:'Nguyệt',exact:true}).click();
  await live.getByRole('button',{name:'Quay 1 Sao',exact:true}).click();
  const reveal=page.getByRole('dialog',{name:'Vòng quay · Nguyệt'});
  await expect(reveal.getByText('Nguyệt Điện · Bản Đêm',{exact:true})).toBeVisible();
  await reveal.getByRole('button',{name:'Đóng'}).click();
  await expect(reveal).toBeHidden();
  await expect(live.getByRole('button',{name:'Quay 1 Sao',exact:true})).toBeDisabled();
  expect(calls).toBe(1);
});
