import { expect, test, type Page } from '@playwright/test';
import { nameOf, newWeirdGame, playAction, PRESETS, presetFor, weirdStatus, type MoveInput, type WeirdState, viewMoves, replayWeird } from 'shared';
import { signInTestProfile } from './auth';

const storage = 'co-vua:weird-chung-may';
const white = presetFor('w', PRESETS[0]), black = presetFor('b', PRESETS[0]);
const nextRock = (s: WeirdState) => [s.weather?.plan, s.weather?.pending].some(p => p?.skill === 'rock' && p.at - s.weather!.ply === 1);

function lavaExample() {
  for (let seed = 1; seed < 100; seed++) {
    let s = newWeirdGame({ w: white, b: black }, { seed });
    if (s.weather?.kind !== 'lava') continue;
    let rng = seed + 7919;
    const moves: MoveInput[] = [];
    for (let i = 0; i < 48 && !weirdStatus(s).over; i++) {
      const all = viewMoves(s);
      const legal = all.filter(m =>
        (m.kind === 'normal' || m.kind === 'double') && !m.promotion && !s.board[m.to]
        && all.filter(p => p.from === m.from && p.to === m.to).length === 1);
      if (!legal.length) break;
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      const m = legal[rng % legal.length];
      const move = { from: nameOf(m.from), to: nameOf(m.to) };
      const result = playAction(s, move);
      if (!result || result === 'forbidden') break;
      if (nextRock(s) && result.events.some(e => e.type === 'skill' && e.skill === 'rock') && !weirdStatus(result.state).over && moves.length) {
        return { seed, moves: moves.slice(0, -1), warning: moves.at(-1)!, impact: move, final: result.state };
      }
      moves.push(move);s=result.state;
    }
  }
  throw new Error('No unmodified playable Dung Nham forecast fixture');
}

const select = (page: Page, square: string) => page.locator(`.wcb [data-sq="${square}"]`);
async function play(page: Page, move: MoveInput) {
  await select(page, move.from).click();
  await select(page, move.to).click();
}
async function join(page: Page, imminent=false) {
  const f=lavaExample();
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate(({ key, saved })=>{
    localStorage.setItem('wc-locale','vi');
    localStorage.setItem('wc:tour:account:e2e-player','1');
    localStorage.setItem('wc:tour:weird-match','1');
    localStorage.setItem('wc-motion','full');
    localStorage.setItem(key,JSON.stringify(saved));
  },{key:storage,saved:{v:3,seed:f.seed,white,black,moves:imminent?[...f.moves,f.warning]:f.moves}});
  await page.goto('/weird');
  await expect(page.locator('.wcb')).toBeVisible();
  return f;
}
test('Playable board: Rock warning on four rails, not inside squares; then native impact @pr-smoke', async ({page}, info)=>{
  await page.setViewportSize({width:360,height:740});
  const f = await join(page);
  const frame = page.locator('.wcw-lava-warning');
  await expect(frame).toBeHidden();
  await play(page,f.warning);
  await expect(frame).toBeVisible();
  await expect(frame).toHaveAttribute('data-phase','warn');
  await expect(frame.locator('.wcw-lava-plaque')).toHaveText('Dung Nham');
  await expect(frame.locator('.wcw-lava-plaque')).toHaveCSS('color', 'rgb(255, 244, 222)');
  await expect(page.locator('.wcb .wcb-tag[title*="Đá Lửa"]').first()).toBeVisible();
  expect(await frame.evaluate(el=>{
    const b=el.parentElement!.querySelector<HTMLElement>('.wcb')!;
    const rect=el.getBoundingClientRect();
    const c=el.querySelector('canvas')!;
    const k=b.clientWidth/320, lx=Math.round((b.offsetLeft+b.clientLeft-(el as HTMLElement).offsetLeft)/k);
    const data=c.getContext('2d')!.getImageData(lx+1,66,318,318).data;
    const banner=document.querySelector('.wcw-banner')!.getBoundingClientRect();
    const tabs=document.querySelector('.wc-board-tabs')!.getBoundingClientRect();
    const title=el.querySelector('.wcw-lava-plaque')!.getBoundingClientRect();
    const artBottom = rect.top + 418 * k;
    return {
      fits:rect.left>=0&&rect.right<=document.documentElement.clientWidth,
      noChromeOverlap:title.top>=banner.bottom&&artBottom<=tabs.top,
      transparent:data.every((v,i)=>i%4!==3||v===0), pointer:getComputedStyle(el).pointerEvents,
    };
  })).toEqual({fits:true,noChromeOverlap:true,transparent:true,pointer:'none'});
  await expect.poll(()=>frame.evaluate(e=>Number(getComputedStyle(e).opacity))).toBeGreaterThan(.7);
  await page.screenshot({path:info.outputPath('mobile-warning.png')});
  await play(page,f.impact);
  await expect(frame).toHaveAttribute('data-phase','cool');
  await expect(frame).toBeHidden();
  await expect(frame.locator('.wcw-lava-plaque b')).toBeEmpty();
  const played=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).moves,storage);
  expect(played).toHaveLength(f.moves.length+2);expect(played.at(-1)).toEqual(f.impact);
});

test('Loading at last warning never replays the cue; reduced motion keeps one static forecast when approached live',async ({page})=>{
  await page.setViewportSize({width:360,height:740});
  await page.emulateMedia({reducedMotion:'reduce'});
  await join(page,true);
  const idleFrame = page.locator('.wcw-lava-warning');
  await expect(idleFrame).toBeHidden();
  await expect(idleFrame.locator('.wcw-lava-plaque b')).toBeEmpty();
  let f=await join(page);
  await play(page,f.warning);
  const frame=page.locator('.wcw-lava-warning');
  await expect(frame).toBeVisible();
  expect(await frame.evaluate(e=>Number(getComputedStyle(e).opacity))).toBeCloseTo(.68);
  await play(page,f.impact);
  await expect(frame).toBeHidden();
});

test('Weird Bot can issue a real last-ply warning to the arriving human', async ({page})=>{
  const f=lavaExample();
  const prior=replayWeird({w:white,b:black},f.moves,f.seed).state;
  const human=prior.turn==='w'?'b':'w';
  const key='co-vua:weird-may';
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate(({key,record})=>{
    localStorage.setItem('wc-locale','vi');
    localStorage.setItem('wc:tour:account:e2e-player','1');
    localStorage.setItem('wc:tour:weird-match','1');
    localStorage.setItem(key,JSON.stringify(record));
  },{key,record:{v:1,level:'easy',human,seed:f.seed,white,black,moves:f.moves}});
  await page.goto('/weird-bot');
  const frame=page.locator('.wcw-lava-warning');
  await expect(frame).toHaveAttribute('data-phase','warn',{timeout:15_000});
  const moves=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).moves as MoveInput[],key);
  const live=replayWeird({w:white,b:black},moves,f.seed).state;
  expect(live.turn).toBe(human);
  expect(nextRock(live)).toBeTruthy();
  const legal=viewMoves(live);
  const move=legal.find(m=>!m.promotion && ['normal','double'].includes(m.kind)
    && legal.filter(x=>x.from===m.from&&x.to===m.to).length===1)!;
  expect(move).toBeTruthy();
  await play(page,{from:nameOf(move.from),to:nameOf(move.to)});
  await expect(frame).toHaveAttribute('data-phase','cool');
  await expect(frame).toBeHidden();
});
