import { expect, test, type Page } from '@playwright/test';
import { signInTestProfile } from './auth';

const key = 'co-vua:van-voi-may';
const opening = ['e3', 'd6', 'd4', 'Nc6', 'c4', 'f6', 'f3', 'h5', 'g3', 'g6', 'Be2', 'g5', 'e4', 'h4'];
const ghost = '.wcc-pointer-ghost';

async function bot(page: Page, moves = opening, fen?: string, you: 'w' | 'b' = 'w') {
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate(({ key, moves, fen, you }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc-skin', 'minimalist');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem(key, JSON.stringify({ level: 'elo400', you, moves, fen }));
  }, { key, moves, fen, you });
  await page.goto('/bot');
  await expect(page.locator('.wcc-status')).toHaveText('Đến lượt bạn', { timeout: 35_000 });
}

const played = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).moves as string[], key);
async function center(page: Page, square: string) {
  const rect = await page.locator(`[data-square="${square}"]`).boundingBox();
  if (!rect) throw new Error(square);
  return { x: Math.round(rect.x + rect.width / 2), y: Math.round(rect.y + rect.height / 2) };
}

async function pick(page: Page, square: string) {
  const { x, y } = await center(page, square);
  await page.mouse.move(x, y);
  await page.mouse.down();
}

// Send the final coordinates independently, without a matching mouseMoved.
async function releaseAt(page: Page, point: { x: number; y: number }) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', buttons: 0, clickCount: 1, ...point });
  await cdp.detach();
}

test('Basic /bot: first fast jump follows the mouse; release, not stale hover, chooses the square', async ({ page }) => {
  await bot(page);
  await expect(page.locator('.wcc-board-motion')).toHaveAttribute('data-minimalist', 'true');
  const to = await center(page, 'e3');
  const side = (await page.locator('.wcc-side').boundingBox())!;
  const x = Math.round(side.x + 60), y = Math.round(side.y + 200);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  try {
    await pick(page, 'c1');
    // A lost capture while still held can precede the first movement in Chromium.
    await page.locator('[data-square="c1"]').evaluate(el => {
      el.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 1, buttons: 1, bubbles: true }));
    });
    await page.mouse.move(x, y);
    const box = await page.locator(ghost).boundingBox({ timeout: 2_000 });
    expect(box).toBeTruthy();
    expect(Math.abs(box!.x + box!.width / 2 - x)).toBeLessThan(1);
    expect(Math.abs(box!.y + box!.height / 2 - y)).toBeLessThan(1);
    await releaseAt(page, to);
    await expect(page.locator(ghost)).toHaveCount(0);
    await expect.poll(async () => (await played(page))[opening.length]).toBe('Be3');
    await expect(page.locator('[data-square="e3"] [data-piece="wB"]')).toHaveCount(1);
  } finally {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await cdp.detach();
  }
});

test('Basic /bot: stale legal hover does not commit on release outside; cancellation and click-click recover', async ({ page }) => {
  await bot(page);
  const to = await center(page, 'e3');
  for (const how of ['outside', 'escape', 'blur', 'lost', 'cancel'] as const) {
    await pick(page, 'c1');
    await page.mouse.move(to.x, to.y);
    await expect(page.locator(ghost)).toHaveCount(1);
    if (how === 'outside') await releaseAt(page, { x: 3, y: 3 });
    else {
      if (how === 'escape') await page.keyboard.press('Escape');
      if (how === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      if (how === 'lost' || how === 'cancel') await page.evaluate(how => {
        const square = document.querySelector('[data-mouse-lifted]')!;
        square.dispatchEvent(new PointerEvent(how === 'lost' ? 'lostpointercapture' : 'pointercancel', { pointerId: 1, bubbles: true }));
      }, how);
      await expect(page.locator(ghost)).toHaveCount(0);
      await page.mouse.up();
    }
    await expect(page.locator('[data-mouse-lifted], [data-mouse-over], .wcc-pointer-ghost')).toHaveCount(0);
    expect(await played(page)).toEqual(opening);
  }
  await page.locator('[data-square="c1"]').click();
  await page.locator('[data-square="e3"]').click();
  await expect.poll(async () => (await played(page))[opening.length]).toBe('Be3');
});

test('Basic /bot: black orientation, fast drop without intermediate movement, explicit promotion', async ({ page }) => {
  await bot(page, [], '4k3/8/8/8/8/8/p7/4K3 b - - 0 1', 'b');
  await pick(page, 'a2');
  await releaseAt(page, await center(page, 'a1'));
  await expect(page.locator('.wcp-promote')).toBeVisible();
  expect(await played(page)).toEqual([]);
  await page.locator('.wcp-promote-choice').first().click();
  await expect.poll(async () => (await played(page))[0]).toMatch(/^a1=Q/);
});

test('Basic /bot: touch tap-to-move remains available', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 820 } });
  try {
    const page = await context.newPage();
    await bot(page);
    await page.locator('[data-square="c1"]').tap();
    await page.locator('[data-square="e3"]').tap();
    await expect.poll(async () => (await played(page))[opening.length]).toBe('Be3');
    await expect(page.locator(ghost)).toHaveCount(0);
  } finally { await context.close(); }
});
