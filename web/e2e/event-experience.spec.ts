import { expect, test } from '@playwright/test';

const events = [
  { id: 'sun-moon-launch', cover: '01-sun-moon', skin: 'sun-moon-goddess' },
  { id: 'horrorfic-night', cover: '02-horrorfic', skin: 'horrorfic-chess' },
  { id: 'weird-mastery', cover: '03-weird', skin: null },
  { id: 'puzzle-course-sprint', cover: '04-puzzle', skin: null },
] as const;

for (const [size, theme] of [
  [{ width: 1280, height: 900 }, 'light'],
  [{ width: 390, height: 844 }, 'dark'],
] as const) {
  test(`all dedicated event pages remain playable and skin-aware at ${size.width}px`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.addInitScript((selectedTheme) => {
      localStorage.setItem('wc-locale', 'vi');
      localStorage.setItem('wc-theme', selectedTheme);
    }, theme);
    for (const event of events) {
      await page.goto('/events/' + event.id);
      const experience = page.locator('.wcex');
      await expect(experience.getByRole('button', { name: 'Chơi đơn', exact: true })).toHaveAttribute('aria-pressed', 'true');
      await expect(experience.getByRole('grid')).toBeVisible();
      await expect(experience.getByRole('gridcell')).toHaveCount(64);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      if (event.skin) await expect(experience.locator('.event-challenge-board')).toHaveAttribute('data-skin', event.skin);
      await expect.poll(() => page.locator('.wcev-detail-stage img.wcev-cover-img')
        .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0 && image.currentSrc)).toContain(event.cover);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      await experience.getByRole('button', { name: 'Đấu online', exact: true }).click();
      await expect(experience).toContainText('Chưa có ghép trận sự kiện.');
      await experience.getByRole('button', { name: 'Vòng quay', exact: true }).click();
      await expect(experience.getByRole('link', { name: 'Đăng nhập', exact: true }).first()).toBeVisible();
      await expect(experience.getByRole('button', { name: /Quay ·/ })).toHaveCount(0);
    }
  });
}

test('a guest can solve a practice board without submitting rewards', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('wc-locale', 'vi'));
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/rpc/event_')) requests.push(request.url());
  });
  await page.goto('/events/sun-moon-launch');
  await page.locator('.event-challenge [data-sq=e1]').click();
  await page.locator('.event-challenge [data-sq=e8]').click();
  await expect(page.locator('.event-challenge-feedback')).toHaveAttribute('data-result', 'won');
  expect(requests).toEqual([]);
});
