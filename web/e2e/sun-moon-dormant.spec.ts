import { expect, test } from '@playwright/test';
import { authOrigin, signInTestProfile } from './auth';

test.skip(process.env.VITE_SUN_MOON_ACCOUNT_EVENT === 'true', 'Tests the default production preview-only build.');

test('dormant build keeps preview, profile and ordinary shop; never calls live event or prize RPCs', { tag: '@pr-smoke' }, async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('wc-locale', 'vi'));
  await page.goto('/');
  await signInTestProfile(page);
  const calls: string[] = [];
  await page.route(`${authOrigin}/rest/v1/rpc/sun_moon_*`, async (route) => {
    calls.push(route.request().url());
    await route.fulfill({ status: 404, json: { code: 'PGRST202' } });
  });
  const listed = [
    { id: 'sun-moon-goddess', base_theme: null, price_wp: 15000, source: 'shop', rarity: 'legendary', active: true, sort: 70 },
    { id: 'sun-moon-night-prize', base_theme: 'dark', price_wp: null, source: 'event', rarity: 'legendary', active: true, sort: 72 },
  ];
  await page.route(`${authOrigin}/rest/v1/skins?*`, (route) => route.fulfill({ json: listed }));
  await page.route(`${authOrigin}/rest/v1/user_skins?*`, (route) => route.fulfill({ json: [{ skin_id: 'sun-moon-night-prize' }] }));
  await page.route(`${authOrigin}/rest/v1/wallets?*`, (route) => route.fulfill({ json: [{ balance: 0 }] }));

  await page.goto('/events/sun-moon-launch');
  await expect(page.locator('#nhat-nguyet-preview')).toBeVisible();
  await expect(page.locator('#nhat-nguyet-live')).toHaveCount(0);
  await page.getByRole('button', { name: /Mở Popup tổng quan/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();

  await page.goto('/settings');
  await page.getByRole('button', { name: /Chỉnh hồ sơ/ }).click();
  await expect(page.getByRole('radio', { name: /Không khung/i })).toBeVisible();

  await page.goto('/shop');
  await expect(page.getByText('Nhật Nguyệt Thần Điện', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Nguyệt Điện · Bản Đêm', { exact: true })).toHaveCount(0);
  expect(calls).toEqual([]);
});
