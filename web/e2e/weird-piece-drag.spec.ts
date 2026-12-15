import { expect, test, type Locator, type Page } from '@playwright/test';
import { DECK_PRESETS, PRESETS, presetFor } from 'shared';
import { signInTestProfile } from './auth';

const piece = (page: Page, sq: string) => page.locator(`.wcb [data-sq="${sq}"]`);
const ghost = (page: Page) => page.locator('.wcb-ghost');
const board = (page: Page) => page.locator('.wcb');
const storage = (bot: boolean) => bot ? 'co-vua:weird-may' : 'co-vua:weird-chung-may';
const clean = (page: Page) => expect(page.locator('.wcb-ghost, .lifted-away, body[data-weird-piece-drag]')).toHaveCount(0);
const moves = (page: Page, bot: boolean) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).moves, storage(bot));

async function open(page: Page, bot: boolean, skin = 'default') {
  await page.goto('/');
  await signInTestProfile(page);
  const white = presetFor('w', PRESETS[0]);
  const black = presetFor('b', PRESETS[0]);
  const decks = { w: DECK_PRESETS[0].deck, b: DECK_PRESETS[0].deck };
  await page.evaluate(({ bot, k, white, black, decks, skin }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc-skin', skin);
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem(k, JSON.stringify({ v: bot ? 1 : 3, level: 'easy', human: 'w', cardRules: 2, white, black, decks, seed: 13, moves: [] }));
  }, { bot, k: storage(bot), white, black, decks, skin });
  await page.goto(bot ? '/weird-bot' : '/weird');
  await expect(piece(page, 'e2').locator('.wcb-piece')).toHaveCount(1);
}

async function center(el: Locator) {
  await el.scrollIntoViewIfNeeded();
  const box = (await el.boundingBox())!;
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
}
async function rawRelease(page: Page, point: {x: number; y: number}) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', buttons: 0, clickCount: 1, ...point });
  await cdp.detach();
}

for (const bot of [false, true]) {
  test(`${bot ? '/weird-bot' : '/weird'}: no ghost after outside release before a square move; exact release still works`, async ({ page }) => {
    await open(page, bot);
    const target = await center(piece(page, 'e4'));
    const source = await center(piece(page, 'e2'));
    const outside = { x: 4, y: 120 };
    await page.mouse.move(source.x, source.y);
    await page.mouse.down();
    await page.mouse.move(outside.x, outside.y);
    await rawRelease(page, outside);
    await page.mouse.move(target.x, target.y);
    await clean(page);
    expect(await moves(page, bot)).toEqual([]);

    // No intermediate mouseMoved on the target, not even when the drop arrives
    // before the first drag frame or before target indicators were rendered.
    await page.mouse.move(source.x, source.y);
    await page.mouse.down();
    await rawRelease(page, target);
    await clean(page);
    await expect.poll(async () => (await moves(page, bot))[0]).toEqual({ from: 'e2', to: 'e4' });
  });
}

test('Weird coalesces a burst to the latest coordinates and cancels before the next paint', async ({ page }) => {
  await open(page, false, 'horrorfic-chess');
  const to = await center(piece(page, 'e4'));
  const from = await center(piece(page, 'e2'));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y);
  await expect(ghost(page)).toBeVisible();
  const outcome = await page.evaluate(async ({ x, y }) => {
    const image = document.querySelector<HTMLImageElement>('.wcb-ghost')!;
    const frame = () => new Promise(requestAnimationFrame);
    const update = (x: number, y: number) => window.dispatchEvent(new PointerEvent('pointermove', {
      pointerId: 1, pointerType: 'mouse', buttons: 1, clientX: x, clientY: y,
    }));
    const starts = image.style.transform;
    let mutations = 0;
    const observer = new MutationObserver(r => { mutations += r.length; });
    observer.observe(image, { attributes: true, attributeFilter: ['style'] });
    for (let i = 1; i <= 18; i++) update(x + i, y + i);
    const before = image.style.transform;
    await frame();
    mutations += observer.takeRecords().length;
    observer.disconnect();
    const rect = image.getBoundingClientRect();
    update(4, 4);
    window.dispatchEvent(new Event('blur'));
    await frame();
    return { sameBeforeFrame: before === starts, mutations, center: [rect.x + rect.width / 2, rect.y + rect.height / 2] };
  }, to);
  await page.mouse.up();
  expect(outcome.sameBeforeFrame).toBe(true);
  expect(outcome.mutations).toBe(1);
  expect(Math.abs(outcome.center[0] - (to.x + 18))).toBeLessThan(1);
  expect(Math.abs(outcome.center[1] - (to.y + 18))).toBeLessThan(1);
  await clean(page);
  expect(await moves(page, false)).toEqual([]);
  await expect(piece(page, 'e2')).toHaveAttribute('aria-selected', 'true');
  await piece(page, 'e4').click();
  await expect.poll(async () => (await moves(page, false))[0]).toEqual({ from: 'e2', to: 'e4' });
});

test('Weird ignores another pointer, handles lost capture and allows a Bash-only target', async ({ page }) => {
  await open(page, false);
  const from = await center(piece(page, 'e2'));
  const to = await center(piece(page, 'd3'));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y);
  await expect(ghost(page)).toBeVisible();
  await expect(piece(page, 'd3')).toHaveClass(/\babt\b/);
  await board(page).evaluate(el => el.dispatchEvent(new PointerEvent('pointerup', {
    pointerId: 99, pointerType: 'touch', bubbles: true,
  })));
  await expect(ghost(page)).toBeVisible();
  await piece(page, 'e2').evaluate(el => el.dispatchEvent(new PointerEvent('lostpointercapture', {
    pointerId: 1, pointerType: 'mouse', bubbles: true,
  })));
  await clean(page);
  await page.mouse.up();
  expect(await moves(page, false)).toEqual([]);

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await rawRelease(page, to);
  await expect.poll(async () => (await moves(page, false))[0]).toEqual({ from: 'e2', to: 'd3' });
});

test('Weird supports direct touch drag', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 820 }, hasTouch: true, isMobile: true });
  try {
    await open(page, true);
    const from = await center(piece(page, 'e2'));
    const to = await center(piece(page, 'e4'));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [to] });
    await expect(ghost(page)).toBeVisible();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await clean(page);
    await expect.poll(async () => (await moves(page, true))[0]).toEqual({ from: 'e2', to: 'e4' });
  } finally { await page.close(); }
});
