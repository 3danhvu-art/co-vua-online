import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('wc-locale', 'vi'));
});

test('khách chọn đúng hai chế độ và URL riêng yêu cầu đăng nhập', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.getByRole('link', { name: 'Chơi thử, không cần tài khoản' }).click();
  await expect(page).toHaveURL(/\/guest$/);
  await expect(page.getByRole('heading', { name: 'Chơi với tư cách khách' })).toBeVisible();
  await expect(page.locator('.wcp-guest .wcp-mode')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  for (const path of ['/weird', '/coach', '/puzzles', '/courses', '/analysis', '/editor', '/menu', '/play', '/history']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('tab', { name: 'Đăng nhập' })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Chơi với tư cách khách' }).click();
  await expect(page).toHaveURL(/\/guest$/);
});

test('ván khách khôi phục sau F5, dùng một ô lưu trong tab và mất khi đóng tab', async ({ page, context }) => {
  await page.goto('/guest');
  await page.evaluate(() => {
    localStorage.setItem('co-vua:van-chung-may', JSON.stringify(['d4']));
    localStorage.setItem('co-vua:van-voi-may', JSON.stringify({ level: 'elo3600', you: 'w', moves: [] }));
  });
  await page.locator('.wcp-guest .wcp-mode[href="/local"]').click();
  await expect(page.getByText('0 nước')).toBeVisible();
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.getByText('1 nước')).toBeVisible();
  await page.reload();
  await expect(page.getByText('1 nước')).toBeVisible();
  await page.locator('[data-square="e7"]').click();
  await page.locator('[data-square="e5"]').click();
  await expect(page.getByText('2 nước')).toBeVisible();

  await page.getByRole('link', { name: '← Về' }).click();
  await expect(page).toHaveURL(/\/guest$/);
  await page.locator('.wcp-guest .wcp-mode[href="/bot"]').click();
  await expect(page.getByRole('button', { name: /· (1500|3600)$/ })).toHaveCount(0);
  await page.getByRole('button', { name: /· 1400$/ }).click();
  await page.getByRole('button', { name: /Chớp · 3\+2/ }).click();
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await expect(page.getByRole('tab', { name: 'Huấn luyện viên' })).toHaveCount(0);
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.getByText('2 nước')).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.getByText('2 nước')).toBeVisible();
  await expect(page.getByText(/\(1400 Elo\)/)).toBeVisible();
  await expect(page.getByRole('timer')).toHaveCount(2);

  await page.goto('/local');
  await expect(page.getByText('0 nước')).toBeVisible();
  await page.goto('/bot');
  await expect(page.getByText('2 nước')).toBeVisible();
  expect(await page.evaluate(() => [
    localStorage.getItem('co-vua:van-khach'),
    localStorage.getItem('co-vua:van-chung-may'),
    JSON.parse(localStorage.getItem('co-vua:van-voi-may')!).level,
  ])).toEqual([null, '["d4"]', 'elo3600']);

  await page.close();
  const freshTab = await context.newPage();
  await freshTab.goto('/bot');
  await expect(freshTab.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();
  expect(await freshTab.evaluate(() => sessionStorage.getItem('co-vua:van-khach'))).toBeNull();
});

test('Bot khách bỏ qua FEN trong URL và ván tạm vượt Elo', async ({ page }) => {
  await page.goto('/guest');
  await page.evaluate(() => sessionStorage.setItem('co-vua:van-khach', JSON.stringify({
    mode: 'bot',
    value: JSON.stringify({ level: 'elo3600', you: 'w', moves: ['e4'] }),
  })));
  await page.goto('/bot?fen=4k3/8/8/8/8/8/8/4K3%20w%20-%20-%200%201');
  await expect(page.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();
  await expect(page.getByText('Bàn cờ xuất phát')).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('co-vua:van-khach'))).toBeNull();
});
