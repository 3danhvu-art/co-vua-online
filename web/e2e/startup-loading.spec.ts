import { expect, test, type Page } from '@playwright/test';

// Hold only the app entry. The HTML timer and the real React mount still run.
async function openWithPausedClock(page: Page) {
  const start = new Date('2026-12-19T08:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  await page.addInitScript(() => localStorage.setItem('wc-locale', 'vi'));
  let release!: () => void;
  const ready = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/src/main.tsx*', async route => {
    await ready;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('.wc-boot')).toBeVisible();
  await expect(page.locator('#root')).toHaveJSProperty('inert', true);
  return release;
}

test.describe('Màn khởi động', { tag: '@pr-smoke' }, () => {
  test('tải nhanh vẫn hiện một giây rồi chuyển vào trang', async ({ page }) => {
    const release = await openWithPausedClock(page);
    release();
    await expect(page.locator('#wc-boot-slow')).toHaveCount(0);
    await page.clock.runFor(999);
    await expect(page.locator('.wc-boot')).toBeVisible();
    // Allow the first animation frame that starts the timers.
    await page.clock.runFor(25);
    await expect(page.locator('.wc-boot')).toHaveCount(0);
    await expect(page.locator('#root')).toHaveJSProperty('inert', false);
    await expect(page.getByRole('link', { name: 'Chơi thử, không cần tài khoản' })).toBeVisible();
  });

  test('tải xong giữa hai mốc thì chuyển ngay, không đợi thêm', async ({ page }) => {
    const release = await openWithPausedClock(page);
    await page.clock.runFor(1800);
    await expect(page.locator('.wc-boot')).toBeVisible();
    release();
    await expect(page.locator('.wc-boot')).toHaveCount(0);
    await expect(page.locator('#root')).toHaveJSProperty('inert', false);
    await expect(page.locator('#wc-boot-slow')).toHaveCount(0);
  });

  test('sau ba giây hiện cách thử lại, tự vào trang khi mạng hồi phục', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const release = await openWithPausedClock(page);
    await page.clock.runFor(2999);
    await expect(page.locator('.wc-boot')).toBeVisible();
    await expect(page.locator('.wc-boot-bar i').first()).toHaveCSS('animation-name', 'none');
    await page.clock.runFor(25);
    await expect(page.locator('.wc-boot')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Thử lại' })).toBeVisible();
    await expect(page.locator('#root')).toHaveJSProperty('inert', false);
    release();
    await expect(page.locator('#wc-boot-slow')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Chơi thử, không cần tài khoản' })).toBeVisible();
  });
});
