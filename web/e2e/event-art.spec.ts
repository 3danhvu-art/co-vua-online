import { expect, test, type Locator } from '@playwright/test';
import { signInTestProfile } from './auth';

const sets = ['01-sun-moon', '02-horrorfic', '03-weird', '04-puzzle'];

async function expectArt(img: Locator, file: string) {
  await expect.poll(() => img.evaluate((el: HTMLImageElement, expected) =>
    el.complete && el.naturalWidth > 0 && el.currentSrc.endsWith('/' + expected), file,
  )).toBe(true);
}

for (const [os, game] of [
  ['no-preference', 'full'],
  ['reduce', 'full'],
  ['no-preference', 'reduce'],
  ['reduce', 'reduce'],
] as const) {
  test(`event art: lobby, popup and event pages (OS ${os}, game ${game})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: os });
    const gifs: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/art/events/') && req.url().endsWith('.gif')) gifs.push(req.url());
    });
    const ext = game === 'reduce' ? 'png' : 'gif';
    const banner = (id: string) => `${id}-banner-800x120.${ext}`;
    const cover = (id: string) => `${id}-cover-640x300.${ext}`;

    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('wc-locale', 'vi');
      localStorage.setItem('wc-theme', 'light');
    });
    await signInTestProfile(page);
    if (game === 'reduce') {
      await page.goto('/settings');
      await page.getByRole('radio', { name: 'Giảm tối đa' }).check();
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
    }
    await page.goto('/menu');
    await page.getByRole('button', { name: 'Để sau' }).click();
    const overview = page.locator('.wcev-hub-btn');
    const image = overview.locator('img');
    await expectArt(image, `event-overview-day-800x120.${ext}`);
    expect(gifs.some((url) => url.includes('event-overview-night'))).toBe(false);
    await page.getByRole('button', { name: 'Chuyển sang giao diện tối' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expectArt(image, `event-overview-night-800x120.${ext}`);
    await page.getByRole('button', { name: 'Chuyển sang giao diện sáng' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expectArt(image, `event-overview-day-800x120.${ext}`);
    await expect(overview).toContainText('Tổng quan Sự kiện');
    await expect(overview.locator('.wcev-unread-pill')).toHaveText('7');
    const bars = page.locator('.wcev-bar-list .wcev-card-bg');
    for (const [i, id] of sets.entries()) await expectArt(bars.nth(i), banner(id));
    await expectArt(bars.last(), 'update-news.png');
    await expectArt(page.locator('.wcl-banner-img'), `lobby-localized/vi/horrorfic-lobby-1200x156.${ext}`);
    await overview.click();
    await expectArt(page.locator('.wcev-stage-hero img'), cover('01-sun-moon'));
    await page.keyboard.press('Escape');
    await expect(overview.locator('.wcev-unread-pill')).toHaveText('6');
    await page.locator('.wcev-bar').nth(1).click();
    await expectArt(page.locator('.wcev-stage-hero img'), cover('02-horrorfic'));
    await page.locator('.wcev-rail-item').nth(3).click();
    await expectArt(page.locator('.wcev-stage-hero img'), cover('04-puzzle'));
    await page.getByRole('link', { name: 'Xem trang sự kiện' }).click();
    await expectArt(page.locator('.wcev-detail-stage img.wcev-cover-img'), cover('04-puzzle'));
    await expectArt(page.locator('.wcev-switcher img').first(), banner('01-sun-moon'));

    await page.goto('/events');
    const cards = page.locator('.wcev-event-stack img.wcev-cover-img');
    await expect(cards).toHaveCount(sets.length);
    for (const [i, id] of sets.entries()) await expectArt(cards.nth(i), cover(id));
    if (game === 'reduce') {
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
      for (const [i, id] of sets.entries()) await expectArt(cards.nth(i), cover(id));
    }
    if (ext === 'png') expect(gifs).toEqual([]);
    if (game === 'reduce') {
      await page.getByRole('link', { name: 'Cài đặt', exact: true }).click();
      await page.getByRole('radio', { name: 'Đầy đủ', exact: true }).check();
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
      await page.goBack();
      for (const [i, id] of sets.entries()) {
        await expectArt(cards.nth(i), `${id}-cover-640x300.gif`);
        expect(gifs.some((url) => url.endsWith(`/${id}-cover-640x300.gif`))).toBe(true);
      }
    }
  });
}

test('missing animations fall back to the matching still, then the original cover', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/weirdchess-main/**/*.gif', (route) => route.abort());
  await page.route('**/01-sun-moon-cover-640x300.png', (route) => route.abort());
  await page.goto('/events');
  const cards = page.locator('.wcev-event-stack img.wcev-cover-img');
  await expectArt(cards.first(), 'cover-sun-moon.png');
  await expectArt(cards.nth(1), '02-horrorfic-cover-640x300.png');
});

test('overview never borrows the first event banner if its own art is missing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('wc-theme', 'dark'));
  await signInTestProfile(page);
  await page.route('**/overview/event-overview-night-800x120.gif', (route) => route.abort());
  await page.goto('/menu');
  const overview = page.locator('.wcev-hub-btn');
  await expectArt(overview.locator('img'), 'event-overview-night-800x120.png');
  await page.route('**/overview/event-overview-night-800x120.png', (route) => route.abort());
  await page.reload();
  await expect(overview).toBeVisible();
  await expect(overview.locator('img')).toHaveCount(0);
  await expectArt(page.locator('.wcev-bar img').first(), '01-sun-moon-banner-800x120.gif');
});
