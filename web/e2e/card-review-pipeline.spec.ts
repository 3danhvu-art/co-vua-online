import { expect, test, type Locator, type Page } from '@playwright/test';
import { cardTargets, newWeirdGame, type CardCode, type WeirdAction } from 'shared';
import { DECKS, LOADOUTS, seedWith } from '../src/weird/cards.test-utils';
import { signInTestProfile } from './auth';

const key = 'co-vua:weird-chung-may';
const handOf = (page: Page) => page.getByLabel('Bài trên tay');
const square = (page: Page, sq: string) => page.getByRole('gridcell').and(page.locator(`[data-sq="${sq}"]`));
const card = (page: Page, name: string) => handOf(page).getByRole('button', { name, exact: true }).first();

type Evidence = {
  animations: { classes: string; duration: number; frames: string }[];
  cues: { kind: 'flight' | 'ping' | 'return'; key: string }[];
  shots: string[];
};
async function observe(page: Page) {
  await page.addInitScript(() => {
    const report: Evidence = { animations: [], cues: [], shots: [] };
    Object.defineProperty(window, '__approvedCardQA', { value: report });
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.matches('.wcw-card-slot, .wcw-card-flipper, .wcw-card-motion, .wcw-back-slot, .wcw-return-flyer')) {
        report.animations.push({
          classes: this.getAttribute('class') ?? '',
          duration: typeof options === 'number' ? options : Number(options?.duration ?? 0),
          frames: JSON.stringify(frames),
        });
      }
      return animate.call(this, frames, options);
    };
    const cueSelector = '.wcw-cast-trail[data-card-cast-id], .wcw-cast-ping, .wcw-return-flyer';
    const mounted = new WeakSet<Element>();
    const shotsSeen = new WeakMap<Element, string>();
    const record = (el: Element) => {
      if (el.matches(cueSelector) && !mounted.has(el)) {
        mounted.add(el);
        report.cues.push({
          kind: el.classList.contains('wcw-cast-ping') ? 'ping' : el.classList.contains('wcw-return-flyer') ? 'return' : 'flight',
          key: el.getAttribute('data-card-cast-id') ?? '',
        });
      }
      if (el.matches('.wcb-vfx')) {
        const names = el.getAttribute('data-card-shots') ?? '';
        if (names && shotsSeen.get(el) !== names) report.shots.push(names);
        shotsSeen.set(el, names);
      }
    };
    new MutationObserver((entries) => {
      for (const entry of entries) {
        if (entry.type === 'attributes' && entry.target instanceof Element) record(entry.target);
        for (const node of entry.addedNodes) {
          if (!(node instanceof Element)) continue;
          record(node);
          node.querySelectorAll(`${cueSelector}, .wcb-vfx[data-card-shots]`).forEach(record);
        }
      }
    }).observe(document, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['data-card-shots', 'data-card-cast-id'],
    });
  });
}
const evidence = (page: Page) => page.evaluate(() => (window as unknown as { __approvedCardQA: Evidence }).__approvedCardQA);
async function clearEvidence(page: Page) {
  await page.evaluate(() => {
    const log = (window as unknown as { __approvedCardQA: Evidence }).__approvedCardQA;
    log.animations.length = 0;
    log.cues.length = 0;
    log.shots.length = 0;
  });
}
const played = (page: Page) => page.evaluate((saveKey) => JSON.parse(localStorage.getItem(saveKey)!).moves as WeirdAction[], key);

async function open(page: Page, wanted: readonly CardCode[], options: {
  seed?: number; motion?: 'full' | 'reduce'; moveEffects?: boolean; moves?: WeirdAction[]; bot?: boolean;
} = {}) {
  await observe(page);
  await page.goto('/');
  await signInTestProfile(page);
  const seed = options.seed ?? seedWith(wanted);
  const game = {
    v: options.bot ? 1 : 3, cardRules: 3, white: LOADOUTS.w, black: LOADOUTS.b, decks: DECKS,
    seed, moves: options.moves ?? [], ...(options.bot && { human: 'w', level: 'easy' }),
  };
  await page.evaluate(({ saveKey, game, motion, moveEffects }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem('wc-settings', JSON.stringify({ motion, moveEffects }));
    localStorage.setItem(saveKey, JSON.stringify(game));
  }, { saveKey: options.bot ? 'co-vua:weird-may' : key, game, motion: options.motion ?? 'full', moveEffects: options.moveEffects ?? true });
  await page.goto(options.bot ? '/weird-bot' : '/weird');
  await expect(handOf(page)).toBeVisible();
  return newWeirdGame(LOADOUTS, { seed, decks: DECKS, cardRules: 3 });
}

async function drag(page: Page, from: Locator, to: Locator, touch: boolean) {
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  const sx = a.x + a.width * .35;
  const sy = a.y + 16;
  const dx = b.x + b.width / 2;
  // The mobile aiming reticle sits above the player's finger.
  const dy = b.y + b.height / 2 + (touch ? 46 : 0);
  if (!touch) {
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(dx, dy, { steps: 14 });
    await expect(page.locator('.wcw-card-table')).toHaveAttribute('data-card-drag', 'w');
    await page.mouse.up();
    return;
  }
  const session = await page.context().newCDPSession(page);
  try {
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await send('touchStart', sx, sy);
    for (let i = 1; i <= 10; i++) await send('touchMove', sx + (dx - sx) * i / 10, sy + (dy - sy) * i / 10);
    await expect(page.locator('.wcw-card-table')).toHaveAttribute('data-card-drag', 'w');
    await send('touchEnd', dx, dy);
  } finally {
    await session.detach();
  }
}
const accepted = async (page: Page, code: CardCode, targets?: string[]) => {
  await expect.poll(async () => (await played(page)).length).toBe(1);
  expect((await played(page))[0]).toMatchObject(targets ? { card: code, targets } : { card: code });
};
const singleFlight = async (page: Page, name: RegExp) => {
  await expect.poll(async () => (await evidence(page)).cues.filter((c) => c.kind === 'flight').length).toBe(1);
  await expect.poll(async () => (await evidence(page)).shots.join(' ')).toMatch(name);
  const { cues } = await evidence(page);
  expect(cues.filter((c) => c.kind === 'flight')).toHaveLength(1);
  expect(cues.filter((c) => c.kind === 'ping')).toHaveLength(0);
};

const cards=(page:Page) => page.locator('.wcw-card-fan .wcw-card-slot').evaluateAll(els => els.map(x => ({id:x.getAttribute('data-uid'),code:x.querySelector('[data-card]')?.getAttribute('data-card')})));
const freeze = async(page:Page) => {
 const now = new Date('2026-01-01T00:00:00Z');
 await page.clock.install({time:now});
 await page.clock.pauseAt(new Date(now.getTime()+1000));
};
const botPlayed=async(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('co-vua:weird-may')!).moves);
test('Independent: 360px hold and select, visual lock, Escape, turn and reload',async({page})=>{
 await page.setViewportSize({width:360,height:840});await open(page,['cool']);
 const el=card(page,'Hạ Nhiệt');
 const box=(await el.boundingBox())!;
 await page.mouse.move(box.x+box.width*.4,box.y+15);await page.mouse.down();
 await expect(page.locator('[data-review-cue="press"]')).toBeVisible();
 await page.mouse.up();
 await expect(page.locator('[data-review-cue="select"]')).toBeVisible();
 expect(await played(page)).toEqual([]);
 await page.keyboard.press('Escape');await expect(page.locator('[data-review-cue="select"]')).toHaveCount(0);
 await page.mouse.move(box.x+box.width*.4,box.y+15);await page.mouse.down();
 const target=(await square(page,'e7').boundingBox())!;
 await page.mouse.move(target.x+target.width/2,target.y+target.height/2,{steps:9});
 await expect(page.locator('[data-qa-drag-lock="e7"]')).toHaveCount(1);
 await expect(page.locator('.wcw-card-tether rect')).toHaveCount(14);
 await page.keyboard.press('Escape');await page.mouse.up();
 await expect(page.locator('[data-qa-drag-lock],[data-qa-drag-return],.wcw-review-cast')).toHaveCount(0);
 expect(await played(page)).toEqual([]);
 await el.click();await freeze(page);await square(page,'e7').click();
 const cast=page.locator('.wcw-cast-trail[data-card-cast-id="1"]');await expect(cast).toHaveCount(1);
 const ms=Number(await cast.getAttribute('data-card-impact-ms'));
 expect(ms).toBeGreaterThan(0);await accepted(page,'cool',['e7']);
 await page.clock.runFor(ms-1); await expect(square(page,'e7')).not.toHaveAccessibleName(/Băng Lạnh/i);
 await page.clock.runFor(24);await expect(square(page,'e7')).toHaveAccessibleName(/Băng Lạnh/i);
 await page.clock.runFor(800);await expect(cast).toHaveCount(0);
 await page.clock.resume();
});
test('Independent: bot undo while player card flies must cancel projected overlay',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await open(page,['cool'],{bot:true});
 await card(page,'Hạ Nhiệt').click(); await freeze(page); await square(page,'e7').click();
 const cast=page.locator('.wcw-cast-trail[data-card-cast-id="1"]');await expect(cast).toHaveCount(1);
 await expect.poll(()=>botPlayed(page)).toHaveLength(1);
 await page.clock.runFor(120);const undo=page.getByRole('button',{name:'Đi lại',exact:true});
 if(await undo.isDisabled()){await page.clock.runFor(645);}
 await undo.click();
 await expect.poll(()=>botPlayed(page)).toHaveLength(0);await page.clock.runFor(40);
 expect(await page.locator('.wcw-review-cast').count()).toBe(0);
 await expect(square(page,'e7')).not.toHaveAccessibleName(/Băng Lạnh/i);
 await page.clock.runFor(1200);await expect(square(page,'e7')).not.toHaveAccessibleName(/Băng Lạnh/i);
 await page.clock.resume();
});
test('Independent: duplicate same-card identities retain unspent UID',async({page})=>{
 const seed=Array.from({length:2000},(_,i)=>i+1).find(seed=>{const h=newWeirdGame(LOADOUTS,{seed,decks:DECKS,cardRules:3}).cards!.w.hand;return h[0]==='cool'&&h[1]==='cool';});expect(seed).toBeDefined();
 await open(page,['cool'],{seed});
 const before=await cards(page);await card(page,'Hạ Nhiệt').click();await square(page,'e7').click();
 await accepted(page,'cool',['e7']);await expect.poll(async()=>(await cards(page)).length).toBe(2);
 console.log('duplicate seed',seed,before.map(x=>x.id),(await cards(page)).map(x=>x.id));
 expect(await cards(page)).toEqual(before.slice(1));
});
test('Independent: FIFO swap, no fake extra slot or back leakage, narrow screen',async({page})=>{
 const moves:WeirdAction[]=['e2e4','a7a5','d1h5','a5a4','h5h7','a4a3','h7h8','b7b5','h8g8','b5b4','g8g7','b4b3'].map(s=>({from:s.slice(0,2),to:s.slice(2)}));
 await page.setViewportSize({width:360,height:920});await open(page,['cool'],{seed:13,bot:true,moves});const old=await cards(page);
 expect(old.map(x=>x.code)).toEqual(['shorten','stun','cool','revive','reinforce']);
 await page.locator('.wc-board-tabs button').nth(1).click();await page.locator('[data-queue-btn="true"]').click();
 await page.evaluate(()=>{
 const notes:string[]=[];Object.defineProperty(window,'__receipts',{value:notes});
 new MutationObserver(rs=>rs.forEach(r=>r.addedNodes.forEach(n=>{if(n instanceof Element && n.hasAttribute('data-receiving-slot'))notes.push(n.getAttribute('data-receiving-slot')!)}))).observe(document.body,{childList:true});
 });
 await page.locator('.wcw-options .wcw-card-option').nth(1).click();
 await expect.poll(async()=>(await cards(page)).at(-1)?.code).toBe('weaken');
 const now=await cards(page);expect(now.slice(0,4)).toEqual(old.filter((c,i)=>i!==1));
 expect(await page.evaluate(()=>(window as any).__receipts)).toEqual([now[4].id]);
 await expect(page.locator('[data-receiving-slot]')).toHaveCount(0);
 expect(await page.locator('.wcw-back-fan img').evaluateAll(v=>v.every(x=>x.getAttribute('src')==='/art/cards/back.png'))).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});

test('Trợ Quân: giấu lời nhắc nước giả trong lúc đối thủ vẫn thấy hiệu ứng lá tính nước',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await open(page,[],{seed:5,moves:[
   {card:'reinforce',hand:1,targets:['d3'],piece:'q'},
   {ghost:{from:'d3',to:'d4'}}
 ]});
 const skip=page.getByRole('button',{name:'Bỏ nước giả',exact:true});
 const note=page.getByText(/Đi một nước giả hoặc chọn/);
 await expect(skip).toHaveCount(0);
 await card(page,'Choáng').click();await freeze(page);await square(page,'g1').click();
 const cast=page.locator('.wcw-cast-trail[data-card-cast-id="3"]');
 await expect(cast).toHaveCount(1);
 const ms=Number(await cast.getAttribute('data-card-impact-ms'));
 expect(ms).toBeGreaterThan(0);expect(await played(page)).toHaveLength(3);
 await page.clock.runFor(ms-1);
 await expect(skip).toHaveCount(0);await expect(note).toHaveCount(0);
 await page.clock.runFor(32);
 await expect(cast).toHaveCount(1);
 await expect(skip).toHaveCount(0);await expect(note).toHaveCount(0);
 await page.clock.runFor(440);await page.clock.resume();
 const ready=page.getByRole('button',{name:'Tôi là Trắng, sẵn sàng'});
 await expect(ready).toBeVisible();await expect(skip).toHaveCount(0);
 await ready.click();await expect(skip).toBeVisible();
});
