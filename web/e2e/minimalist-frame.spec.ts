import { expect, test } from '@playwright/test';
import { signInTestProfile } from './auth';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc-skin', 'minimalist');
  });
});

test('Basic uses the animated inlaid frame and honors motion preferences', async ({ page }) => {
  await page.goto('/');
  await signInTestProfile(page);
  await page.goto('/local');
  const root = page.locator('html');
  const board = page.locator('.board:has(> .wcc-board-motion[data-minimalist])');
  await expect(board).toBeVisible();
  await expect(board).toHaveCSS('border-image-source', /frame-inlaid\.svg/);
  await expect(page.locator('[data-square="a8"]')).toHaveCSS('background-image', /minimalist\/light\.png/);

  // Sample only the opaque upper rail, not the independent page ambience or the pieces.
  const box = await board.boundingBox();
  if (!box) throw new Error('Basic board is missing');
  const clip = { x: Math.ceil(box.x + 28), y: Math.ceil(box.y + 4), width: Math.floor(box.width - 56), height: 13 };
  const initial = await page.screenshot({ clip });
  await expect.poll(async () => !(await page.screenshot({ clip })).equals(initial),
    { intervals: [150, 300, 600, 1100, 1500], timeout: 8500 }).toBe(true);

  await root.evaluate((node) => node.removeAttribute('data-motion'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(board).toHaveCSS('border-image-source', /minimalist\/frame\.png/);
  await root.evaluate((node) => node.setAttribute('data-motion', 'full'));
  await expect(board).toHaveCSS('border-image-source', /frame-inlaid\.svg/);
  await root.evaluate((node) => node.setAttribute('data-move-effects', 'off'));
  await expect(board).toHaveCSS('border-image-source', /minimalist\/frame\.png/);

  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.getByText('1 nước')).toBeVisible();
});

test('Weird uses the same ceramic tiles and inlaid frame without changing square input', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const white = { c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'], e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'] };
    const black = { c7: ['boom'], g7: ['zombie'], e7: ['bash'], f7: ['break'], e8: ['quick'], d8: ['shield'], a8: ['castle'], b8: ['jump'] };
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ v: 2, white, black, moves: [] }));
  });
  await signInTestProfile(page);
  await page.goto('/weird');
  const board = page.locator('.wcb-frame[data-minimalist]');
  await expect(board).toBeVisible();
  await expect(board).toHaveCSS('border-image-source', /frame-inlaid\.svg/);
  await expect(board.locator('[data-sq="b8"]')).toHaveCSS('background-image', /minimalist\/dark\.png/);
  await board.locator('[data-sq="e2"]').click();
  await board.locator('[data-sq="e4"]').click();
  await expect(board.locator('[data-sq="e4"]')).toHaveAccessibleName(/Tốt trắng/);
  await page.locator('html').evaluate((node) => node.setAttribute('data-motion', 'reduce'));
  await expect(board).toHaveCSS('border-image-source', /minimalist\/frame\.png/);
});
