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

for (const [width, locale, theme] of [
  [320, 'de', 'dark'],
  [390, 'vi', 'light'],
  [768, 'zh-TW', 'dark'],
  [860, 'en-US', 'light'],
  [861, 'de', 'dark'],
  [1024, 'zh-CN', 'light'],
  [1280, 'en-GB', 'dark'],
] as const) {
  test(`event content shares a responsive grid at ${width}px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(({locale, theme}) => {
      localStorage.setItem('wc-locale', locale);
      localStorage.setItem('wc-theme', theme);
    }, {locale, theme});
    for (const event of events) {
      await page.goto('/events/' + event.id);
      await expect(page.locator('.wcb-sq')).toHaveCount(64);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(document.getAnimations()
          .filter((animation) => animation.effect?.getTiming().iterations === 1)
          .map((animation) => animation.finished.catch(() => {})));
      });
      const bounds = await page.evaluate(() => {
        const rect = (selector: string) => {
          const element = document.querySelector(selector);
          if (!element) throw new Error(`Missing ${selector}`);
          const {left, right, top, bottom, width, height} = element.getBoundingClientRect();
          return {left, right, top, bottom, width, height};
        };
        const phase = [...document.querySelectorAll('.wcex-mobile-phase, .wcex-desktop-phase')]
          .filter((element) => element.getClientRects().length > 0).length;
        return {
          hero: rect('.wcev-detail-stage'), art: rect('.wcev-detail-art'),
          caption: rect('.wcev-detail-stage .wcev-stage-top'), tabs: rect('.wcex-tabs'),
          main: rect('.wcex-main'), select: rect('.wcex-select'), board: rect('.wcb-frame'),
          rail: rect('.wcex-side'), progress: rect('.wcex-progress'), rules: rect('.wcex-info'),
          other: rect('.wcev-other-events'), overflow: document.documentElement.scrollWidth - innerWidth,
          phase,
        };
      });
      const {hero, art, caption, tabs, main, select, board, rail, progress, rules, other} = bounds;
      expect(bounds.overflow).toBeLessThanOrEqual(1);
      expect(bounds.phase).toBe(1);
      expect(Math.abs(hero.left - tabs.left)).toBeLessThan(1);
      expect(Math.abs(hero.right - tabs.right)).toBeLessThan(1);
      expect(Math.abs(hero.left - main.left)).toBeLessThan(1);
      expect(Math.abs(hero.right - other.right)).toBeLessThan(1);
      expect(Math.abs(progress.left - rules.left)).toBeLessThan(1);
      expect(Math.abs(progress.right - rules.right)).toBeLessThan(1);
      expect(Math.abs(board.left + board.width / 2 - (select.left + select.width / 2))).toBeLessThan(1);
      expect(Math.abs(board.width - board.height)).toBeLessThan(1);
      expect(board.left).toBeGreaterThanOrEqual(select.left - 1);
      expect(board.right).toBeLessThanOrEqual(select.right + 1);
      if (width <= 860) {
        expect(Math.abs(main.right - rail.right)).toBeLessThan(1);
        expect(rail.top - main.bottom).toBeGreaterThanOrEqual(12);
      } else {
        expect(Math.abs(main.top - rail.top)).toBeLessThan(1);
        expect(rail.left - main.right).toBeGreaterThanOrEqual(16);
      }
      if (width < 768) {
        expect(art.bottom).toBeLessThanOrEqual(caption.top + 1);
        expect(Math.abs(art.width / art.height - 32 / 15)).toBeLessThan(.05);
      }
    }
  });
}
