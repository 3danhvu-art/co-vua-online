import { expect, test, type Locator, type Page } from '@playwright/test';
import { DECKS, LOADOUTS, seedWith } from '../src/weird/cards.test-utils';
import { signInTestProfile } from './auth';

async function openMatch(page: Page, mode: 'weird' | 'weird-bot', skin?: string) {
  await page.goto('/');
  await signInTestProfile(page);
  const game = {
    white: LOADOUTS.w, black: LOADOUTS.b, decks: DECKS, seed: seedWith(['stun', 'supply']), moves: [],
  };
  await page.evaluate(({ mode, game, skin }) => {
    localStorage.setItem('wc-locale', 'vi');
    if (skin) localStorage.setItem('wc-skin', skin);
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    if (mode === 'weird') localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ ...game, v: 3 }));
    else localStorage.setItem('co-vua:weird-may', JSON.stringify({ ...game, v: 1, human: 'w', level: 'easy' }));
  }, { mode, game, skin });
  await page.goto('/' + mode);
  const hand = page.getByLabel('Bài trên tay');
  await expect(hand).toBeVisible();
  return hand;
}

async function coordinates(from: Locator, to: Locator) {
  const card = (await from.boundingBox())!;
  const square = (await to.boundingBox())!;
  return { x: card.x + card.width * .35, y: card.y + 16, toX: square.x + square.width / 2, toY: square.y + square.height / 2 };
}

test('Weird thẻ bài: hiện đủ khi vừa, xem chi tiết và chỉ kích hoạt khi thả vào vùng đối thủ', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const hand = await openMatch(page, 'weird');
  const card = hand.getByRole('button', { name: 'Choáng' });
  const opponent = page.locator('[data-sq="g8"]');
  const table = page.locator('.wcw-card-viewport');
  await expect(table).toHaveAttribute('data-full-cards', '');
  await expect(page.locator('.wcw-intel')).toBeVisible();
  await expect(page.locator('.wcw-record')).toBeVisible();
  await expect(page.locator('.wc-top')).toBeHidden();

  await card.dblclick({ position: { x: 20, y: 16 } });
  const preview = page.getByRole('dialog', { name: 'Choáng' });
  await expect(preview.getByText(/choáng 1 lượt/)).toBeVisible();
  await preview.getByRole('button', { name: 'Đóng' }).click();
  await expect(opponent).not.toHaveClass(/\bcap\b/);

  const drag = async (to: Locator) => {
    const { x, y, toX, toY } = await coordinates(card, to);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(toX, toY, { steps: 12 });
    await expect(page.locator('.wcw-card-table')).toHaveAttribute('data-card-drag', 'w');
    await page.mouse.up();
  };
  await drag(page.locator('[data-sq="g4"]'));
  await expect(opponent).not.toHaveClass(/\bcap\b/);

  await page.setViewportSize({ width: 1280, height: 700 });
  await expect(table).not.toHaveAttribute('data-full-cards');
  await drag(opponent);
  await expect(opponent).toHaveClass(/\bcap\b/);
  await opponent.click();
  await page.getByRole('button', { name: 'Tôi là Đen, sẵn sàng' }).click();
  await expect(opponent).toHaveAccessibleName(/choáng/);
  await expect(page.getByText(/Trắng đánh Choáng/)).toBeVisible();
});

test('Weird với máy trên điện thoại giữ hai sidebar và nhận kéo thẻ bằng cảm ứng', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  try {
    const hand = await openMatch(page, 'weird-bot');
    const table = page.locator('.wcw-card-viewport');
    await expect(table).toHaveAttribute('data-pan', '');
    await expect(page.locator('.wcw-intel')).toBeVisible();
    await expect(page.locator('.wcw-record')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    const card = hand.getByRole('button', { name: 'Tiếp Tế' });
    const { x, y, toX, toY } = await coordinates(card, page.locator('[data-sq="e7"]'));
    const session = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', x, y);
    await touch('touchEnd', x, y);
    await touch('touchStart', x, y);
    await touch('touchEnd', x, y);
    await expect(page.getByRole('dialog', { name: 'Tiếp Tế' })).toBeVisible();
    await page.getByRole('button', { name: 'Đóng' }).tap();
    await touch('touchStart', x, y);
    for (let step = 1; step <= 8; step++) {
      await touch('touchMove', x + (toX - x) * step / 8, y + (toY - y) * step / 8);
    }
    await touch('touchEnd', toX, toY);
    await expect(page.getByText('Đã đánh 1/10')).toBeVisible();
    expect(await hand.locator('.wc-card').count()).toBe(3);
  } finally {
    await page.close();
  }
});

test('Weird Horrorfic hiển thị trọn lá trên cửa sổ rộng nhưng thấp hơn màn hình', async ({ page }) => {
  await page.setViewportSize({ width: 1680, height: 820 });
  await openMatch(page, 'weird-bot', 'horrorfic-chess');
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'horrorfic-chess');
  const area = page.locator('.wcw-card-viewport');
  const frame = page.locator('.wcw-card-surface .wcb-frame[data-horrorfic]');
  const board = frame.locator('.wcb');
  const rack = page.locator('.wcw-card-bottom');
  for (const size of [{ width: 1680, height: 820 }, { width: 1536, height: 768 }, { width: 1920, height: 900 }]) {
    await page.setViewportSize(size);
    await expect(area).toHaveAttribute('data-full-cards', '');
    await expect.poll(() => rack.evaluate((element) => {
      const fan = element.querySelector('.wcw-card-fan')!;
      const cutline = Math.min(fan.getBoundingClientRect().bottom, window.innerHeight);
      const faces = [...fan.querySelectorAll('.wcw-card-face')];
      return {
        count: faces.length,
        clipped: faces.filter((face) => face.getBoundingClientRect().bottom > cutline + 1).length,
      };
    }), { message: `Toàn bộ lá bài nằm trong khung ${size.width} × ${size.height}` })
      .toEqual({ count: 3, clipped: 0 });
    const outer = (await frame.boundingBox())!;
    const inner = (await board.boundingBox())!;
    expect(Math.abs(outer.height - (inner.height * 9) / 8)).toBeLessThan(1);
  }
});
