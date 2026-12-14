import { expect, test, type Locator } from '@playwright/test';
import { signInTestProfile } from './auth';

const sets = ['01-sun-moon', '02-horrorfic', '03-weird', '04-puzzle'];

async function expectArt(img: Locator, file: string) {
  await expect.poll(() => img.evaluate((el: HTMLImageElement, expected) =>
    el.complete && el.naturalWidth > 0 && el.currentSrc.endsWith('/' + expected), file,
  )).toBe(true);
}

for (const mode of ['no-preference', 'reduce'] as const) {
  test(`event art: lobby, popup and event pages (${mode})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: mode });
    const gifs: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/weirdchess-main/') && req.url().endsWith('.gif')) gifs.push(req.url());
    });
    const ext = mode === 'reduce' ? 'png' : 'gif';
    const banner = (id: string) => `${id}-banner-800x120.${ext}`;
    const cover = (id: string) => `${id}-cover-640x300.${ext}`;

    await page.goto('/');
    await page.evaluate(() => localStorage.setItem('wc-locale', 'vi'));
    await signInTestProfile(page);
    await page.goto('/menu');
    await page.getByRole('button', { name: 'Để sau' }).click();
    const bars = page.locator('.wcev-bar-list .wcev-card-bg');
    for (const [i, id] of sets.entries()) await expectArt(bars.nth(i), banner(id));
    await expectArt(bars.last(), 'update-news.png');
    await expectArt(page.locator('.wcl-banner-img'), banner('02-horrorfic'));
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
    if (mode === 'reduce') expect(gifs).toEqual([]);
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
