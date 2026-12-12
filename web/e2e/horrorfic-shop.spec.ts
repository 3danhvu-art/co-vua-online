import { expect, test, type Page } from '@playwright/test';
import { authOrigin, signInTestProfile } from './auth';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('wc-locale', 'vi'));
  await signInTestProfile(page);
  await page.route(`${authOrigin}/rest/v1/wallets?*`, (route) => route.fulfill({ json: { balance: 0 } }));
  await page.route(`${authOrigin}/rest/v1/skins?*`, (route) => route.fulfill({ json: [
    { id: 'default', base_theme: null, price_wp: null, source: 'default', rarity: 'common', active: true, sort: 0 },
  ] }));
  await page.route(`${authOrigin}/rest/v1/user_skins?*`, (route) => route.fulfill({ json: [] }));
  await page.route(`${authOrigin}/rest/v1/wpoint_ledger?*`, (route) => route.fulfill({ json: [] }));
});

async function trial(page: Page, moves: readonly string[]) {
  await page.evaluate((list) => localStorage.setItem('co-vua:van-chung-may', JSON.stringify(list)), moves);
  await page.goto('/shop');
  const skin = page.getByRole('article', { name: 'Horrorfic Chess' });
  await expect(skin.getByText('Huyền thoại')).toBeVisible();
  await expect(skin.locator('img')).toHaveJSProperty('complete', true);
  expect(await skin.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(180);
  await skin.getByRole('link', { name: 'Chơi thử' }).click();
  await expect(page).toHaveURL(/\/local$/);
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'horrorfic-chess');
}

test('starts a Legendary trial with no Wpoint and restores the equipped skin', async ({ page }) => {
  await trial(page, []);
  await expect(page.locator('[data-square=e2] img[src$="/wz.png"]')).toHaveCount(1);
  await expect(page.locator('[data-square=d2] img[src$="/wp.png"]')).toHaveCount(1);
  await expect(page.locator('.wc-horror-frame')).toBeVisible();
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.locator('[data-square=e4] img[src$="/wz.png"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Dừng dùng thử' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'default');
});

const promotionGame = ['a4', 'h5', 'a5', 'h4', 'a6', 'h3', 'axb7', 'hxg2'];

test('plays both sides of the approved promotion ritual after a legal move', async ({ page }) => {
  await trial(page, promotionGame);
  await page.locator('[data-square="b7"]').click();
  await page.locator('[data-square="a8"]').click();
  await page.getByRole('button', { name: 'Mã' }).click();
  const white = page.locator('[data-square=a8] .wc-fx[data-fx=promote][data-side=w]');
  await expect(white).toHaveCount(2);
  await expect(white.first()).toHaveCSS('background-image', /promote-w-under\.png/);
  await page.locator('[data-square="g2"]').click();
  await page.locator('[data-square="h1"]').click();
  await page.getByRole('button', { name: 'Mã' }).click();
  const black = page.locator('[data-square=h1] .wc-fx[data-fx=promote][data-side=b]');
  await expect(black).toHaveCount(2);
  await expect(black.last()).toHaveCSS('background-image', /promote-b-over\.png/);
  await expect(black).toHaveCount(0);
});

test('displays the actual winner when the board is flipped and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trial(page, ['f3', 'e5', 'g4', 'Qh4#']);
  const engraving = page.locator('.wc-horror-engraving');
  await expect(engraving).toHaveAttribute('data-winner', 'b');
  await expect(engraving).toHaveCSS('background-image', /win-black\.png/);
  await expect(engraving).toHaveCSS('background-position', '100% 100%');
  await page.getByRole('button', { name: 'Xoay bàn' }).click();
  await expect(page.locator('.wc-horror-art')).toHaveAttribute('data-facing', 'b');
  await expect(engraving).toHaveAttribute('data-winner', 'b');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(engraving).toHaveCSS('animation-iteration-count', '4, 1');
  await expect(engraving).toHaveCSS('background-position', '100% 100%');
});
