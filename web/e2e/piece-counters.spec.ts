import { expect, test, type Page, type Locator } from '@playwright/test';
import { DECKS, LOADOUTS, seedWith } from '../src/weird/cards.test-utils';
import { signInTestProfile } from './auth';

const square = (page: Page, sq: string) => page.locator(`[data-sq="${sq}"]`);
const detail = (page: Page, sq: string) => page.getByRole('tooltip').and(page.locator(`[data-counter-square="${sq}"]`));
const counter = (page: Page, sq: string) => square(page,sq).locator('.wcb-counter');
const visit = async (page: Page, motion: 'full' | 'reduce', bot = false) => {
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate(({ saved, motion, bot }) => {
    localStorage.setItem('wc-locale','vi');
    localStorage.setItem('wc:tour:weird-match','1');
    localStorage.setItem('wc:tour:account:e2e-player','1');
    localStorage.setItem('wc-settings', JSON.stringify({ motion, moveEffects: true }));
    localStorage.setItem(bot ? 'co-vua:weird-may' : 'co-vua:weird-chung-may',JSON.stringify(saved));
  }, { saved: { v: bot ? 1 : 3, cardRules: 3, white: LOADOUTS.w, black: LOADOUTS.b, decks: DECKS, seed: seedWith(['cool']), moves: [], ...(bot && { human:'w', level:'easy' }) }, motion, bot });
  await page.goto(bot ? '/weird-bot' : '/local/weird');
  await expect(page.getByRole('grid',{name:'Bàn cờ Weird'})).toBeVisible();
};
async function checkPlacement(tip: Locator, tile: Locator) {
  const a = (await tip.boundingBox())!, b = (await tile.boundingBox())!;
  expect(a.x).toBeGreaterThanOrEqual(7);
  const viewport = await tip.evaluate(() => [window.innerWidth, window.innerHeight]);
  expect(a.x + a.width).toBeLessThanOrEqual(viewport[0]-7);
  expect(a.y).toBeGreaterThanOrEqual(7);
  expect(a.y + a.height).toBeLessThanOrEqual(viewport[1]-7);
  expect(a.x + a.width <= b.x - 4 || a.x >= b.x+b.width+4
    || a.y+a.height <= b.y-4 || a.y >= b.y + b.height +4).toBe(true);
  expect(await tip.evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none');
}
const castCool = async (page: Page) => {
  await page.getByLabel('Bài trên tay').getByRole('button', {name:'Hạ Nhiệt', exact:true}).first().click();
  await square(page,'e2').tap();
};
test.describe('Piece turn counters on the actual 360px Weird local board', () => {
  test.use({ viewport: { width: 360, height: 850 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  test('hides the detail during cold impact, restores at rest, and mirrors the corner through handoff', async ({ page }, testInfo) => {
    await visit(page, 'full');
    // Observe real VFX; no test-only status setters or durations.
    await castCool(page);
    await expect(page.locator('.wcb-vfx[data-card-shots*="card.cool.chill"]')).toBeAttached();
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await expect(page.locator('.wcb-counter-tray')).toHaveCount(0);
    await expect(counter(page,'e2')).toHaveCount(0);
    if (process.env.COUNTER_PROOF) await page.screenshot({path:testInfo.outputPath('01-va-cham.png')});
    await expect(counter(page,'e2')).toHaveText('3', {timeout: 3000});
    const geometry = await counter(page, 'e2').evaluate((el) => {
      const cell = el.closest('[data-sq]')!.getBoundingClientRect(), x = el.getBoundingClientRect();
      return { right: cell.right-x.right, bottom: cell.bottom-x.bottom, width: window.innerWidth };
    });
    expect(geometry).toEqual({right:1,bottom:1,width:360});
    await counter(page,'e2').tap();
    await expect(detail(page,'e2')).toContainText('băng lạnh 3 lượt');
    if (process.env.COUNTER_PROOF) await page.screenshot({path:testInfo.outputPath('02-mau-chuan-trang.png')});
    await square(page,'e4').tap();
    await expect(page.getByRole('button',{name:/Tôi là Đen, sẵn sàng/})).toBeVisible();
    await page.getByRole('button',{name:/Tôi là Đen, sẵn sàng/}).click();
    await expect(counter(page,'e4')).toHaveText('2');
    await expect(counter(page,'e2')).toHaveCount(0);
    const corners = await counter(page,'e4').evaluate((el)=> {
      const cell=el.closest('[data-sq]')!.getBoundingClientRect(), badge=el.getBoundingClientRect();
      return [cell.right-badge.right,cell.bottom-badge.bottom];
    });
    expect(corners).toEqual([1,1]);
    if (process.env.COUNTER_PROOF) await page.screenshot({path:testInfo.outputPath('04-mau-chuan-den.png')});
  });

  test('restores the corner at the destination after the 180 ms native slide in Bot mode', async ({page}, testInfo) => {
    await visit(page, 'full', true);
    await castCool(page);
    await expect(counter(page,'e2')).toHaveText('3', { timeout:3000 });
    const now = new Date();
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(now.getTime()+1000));
    await square(page,'e2').tap();
    await square(page,'e4').tap();
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await expect(counter(page,'e4')).toHaveCount(0);
    if (process.env.COUNTER_PROOF) await page.screenshot({path:testInfo.outputPath('03-truot-quan.png')});
    await page.clock.runFor(185);
    await expect(counter(page,'e4')).toHaveText('2');
    await expect(detail(page,'e4')).toHaveCount(0);
  });

  test('reduced motion retains the readable stationary counter without an effect handoff', async ({page}) => {
    await visit(page,'reduce');
    await castCool(page);
    await expect(counter(page,'e2')).toHaveText('3');
    await expect(detail(page,'e2')).toHaveCount(0);
    await page.reload();
    await expect(counter(page,'e2')).toHaveText('3');
  });


  for (const [skin, theme] of [['default','light'],['picasso','light'],['picasso','dark']] as const) {
    test(`keeps 0, 1, 2 and 9 effect indicators compact and inspectable in ${skin} ${theme} at 360 px`, async ({page}, testInfo) => {
      await visit(page, 'reduce');
      await page.evaluate(async ({fixture,skin,theme}) => {
        const module = await import(fixture);
        module.showCounterFixture(theme,skin);
      }, {fixture:'/e2e/fixtures/piece-counter-visual.tsx',skin,theme});
      const part = page.locator('[data-piece-counter-fixture]');
      const cell = (sq: string) => part.locator(`[data-sq="${sq}"]`);
      const badge = (sq: string) => cell(sq).locator('.wcb-counter');
      const group = (sq: string) => detail(page,sq);
      await expect(page.locator('html')).toHaveAttribute('data-skin', skin);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(badge('a7')).toHaveCount(0);
      await expect(badge('f4')).toHaveText('2');
      await expect(badge('f4')).toHaveAttribute('data-counter-metric','turn');
      await expect(badge('f4').locator('svg')).toHaveCount(0);
      await expect(badge('c4')).toHaveText('2');
      await expect(badge('c4')).toHaveAttribute('data-counter-metric','group');
      await expect(badge('e5')).toHaveText('9');
      await expect(badge('e5')).toHaveAttribute('data-counter-metric','group');
      await expect(badge('e5').locator('svg')).toHaveCount(1);
      for (const sq of ['f4', 'e5']) {
        await expect(badge(sq)).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
        await expect(badge(sq)).toHaveCSS('border-right-width','0px');
        await expect(badge(sq)).toHaveCSS('box-shadow','none');
      }
      await expect(badge('a2')).toHaveText('1');
      await expect(badge('d2')).toHaveText('5');
      await expect(badge('h7')).toHaveCount(0);
      await expect(cell('h7')).not.toHaveAccessibleName(/trợ quân chờ/i);
      await cell('h7').tap();
      await expect(group('h7')).toHaveCount(0);
      const dim = await badge('e5').evaluate(el => {const b=el.getBoundingClientRect();return [b.width,b.height];});
      expect(dim[0]).toBeLessThanOrEqual(16);
      expect(dim[1]).toBeLessThanOrEqual(12);
      const sprite = cell('e5').locator('.wcb-piece:not(.ghost) img');
      await expect.poll(() => sprite.evaluate((el:HTMLImageElement)=>el.complete && el.naturalWidth>0)).toBe(true);
      if (process.env.COUNTER_PROOF && skin==='default') {
        await part.screenshot({path:testInfo.outputPath('05-muc-do.png')});
      }
      await badge('e5').tap();
      await expect(group('e5').getByRole('listitem')).toHaveCount(9);
      const items = [
        'Shield: đứng yên 1 lượt', 'choáng 2 lượt', 'băng lạnh 12 lượt',
        'suy yếu 2 lượt', 'bị giảm tầm, còn 3 nước', 'được +1 tầm, còn 4 lượt',
        'Phục Sinh 5 lượt','mục tiêu Phục Sinh (3 lượt)','Cháy: 4 tầng',
      ];
      for (const label of items) await expect(group('e5').getByText(label,{exact:true})).toHaveCount(1);
      await expect(group('e5').locator('[data-counter=burn]')).toHaveAttribute('data-counter-metric','stack');
      await checkPlacement(group('e5'), cell('e5'));
      if (process.env.COUNTER_PROOF) await part.screenshot({path:testInfo.outputPath(`06-${skin}-${theme}.png`)});
      await cell('a7').tap();
      await expect(group('e5')).toHaveCount(0);
      await badge('a2').tap();
      await expect(group('a2')).toHaveAttribute('data-side','right');
      await checkPlacement(group('a2'),cell('a2'));
      await badge('h4').tap();
      await expect(group('h4')).toHaveAttribute('data-side','left');
      await checkPlacement(group('h4'),cell('h4'));
      if (process.env.COUNTER_PROOF && skin==='default') await part.screenshot({path:testInfo.outputPath('07-ria-phai.png')});
    });
  }

  test('keeps the original wait count local to its owner after rotating to the enemy projection', async ({page}) => {
    await visit(page, 'reduce');
    await page.evaluate(async (fixture) => {
      const module = await import(fixture);
      module.showCounterFixture('dark','picasso','b');
    }, '/e2e/fixtures/piece-counter-visual.tsx');
    const part = page.locator('[data-piece-counter-fixture]');
    const cell = (sq: string) => part.locator(`[data-sq="${sq}"]`);
    await expect(cell('h7').locator('.wcb-counter')).toHaveText('7');
    await expect(cell('h7')).toHaveAccessibleName(/Trợ Quân chờ 7 lượt/);
    await expect(cell('d2').locator('.wcb-counter')).toHaveCount(0);
    await expect(cell('d2')).not.toHaveAccessibleName(/trợ quân chờ/i);
    await cell('d2').tap();
    await expect(detail(page,'d2')).toHaveCount(0);
    await cell('h7').locator('.wcb-counter').tap();
    await expect(detail(page,'h7')).toContainText('Trợ Quân chờ 7 lượt');
    await checkPlacement(detail(page,'h7'),cell('h7'));
    await expect(cell('f4').locator('.wcb-counter')).toHaveText('2');
  });

  test('desktop hover is marker-only; keyboard focus, Escape, modal and viewport clamp work natively', async ({page}) => {
    await visit(page,'reduce');
    await page.evaluate(async (fixture) => {
      const module = await import(fixture);
      module.showCounterFixture('light','default');
    }, '/e2e/fixtures/piece-counter-visual.tsx');
    const part = page.locator('[data-piece-counter-fixture]');
    const cell = (sq:string) => part.locator(`[data-sq="${sq}"]`);
    await cell('f4').hover();
    await expect(detail(page,'f4')).toHaveCount(0);
    await cell('f4').locator('.wcb-counter').hover();
    await expect(detail(page,'f4')).toHaveText(/được \+1 tầm, còn 2 lượt/);
    await checkPlacement(detail(page,'f4'),cell('f4'));
    const pass = await detail(page,'f4').evaluate(el => {
      const a = el.getBoundingClientRect();
      return !el.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2));
    });
    expect(pass).toBe(true);
    await cell('f5').hover();
    await expect(detail(page,'f4')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await cell('e5').focus();
    await expect(detail(page,'e5')).toContainText('băng lạnh 12 lượt');
    await page.keyboard.press('Escape');
    await expect(detail(page,'e5')).toHaveCount(0);
    await cell('f4').focus();
    await expect(detail(page,'f4')).toHaveCount(1);
    await cell('g4').focus();
    await expect(detail(page,'f4')).toHaveCount(0);
    await cell('e5').locator('.wcb-counter').hover();
    await expect(detail(page,'e5')).toHaveCount(1);
    await page.setViewportSize({width:360,height:252});
    await checkPlacement(detail(page,'e5'),cell('e5'));
    await page.evaluate(() => {
      const dlg = document.createElement('dialog');
      dlg.textContent = 'Test modal';
      document.body.append(dlg);
      dlg.showModal();
    });
    await expect(page.getByRole('tooltip')).toHaveCount(0);
  });

  test('starting a native piece drag dismisses a touch-pinned panel without swallowing the move', async ({page}) => {
    await visit(page,'reduce',true);
    await castCool(page);
    await counter(page,'e2').tap();
    await expect(detail(page,'e2')).toContainText('băng lạnh 3 lượt');
    const a = (await square(page,'e2').boundingBox())!;
    const b = (await square(page,'e4').boundingBox())!;
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
    await page.mouse.down();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await page.mouse.up();
    await expect(counter(page,'e4')).toHaveText('2');
    await expect(counter(page,'e2')).toHaveCount(0);
  });

});
