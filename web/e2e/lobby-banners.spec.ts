import { expect, test, type Page } from '@playwright/test';
import { signInTestProfile } from './auth';

const root = 'art/banners/lobby-localized/';
const slides = [
  ['horrorfic-lobby', '/shop'],
  ['weird-hero', '/weird-bot'],
  ['puzzle-streak', '/puzzles'],
  ['update-news', '/events?tab=notices'],
] as const;

async function openLobby(page: Page, motion: 'full' | 'reduce' = 'full') {
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate((motion) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc-settings', JSON.stringify({ motion }));
    localStorage.setItem('wc:tour:account:e2e-player', '1');
  }, motion);
  await page.goto('/menu');
}

async function chooseLanguage(page: Page, locale: string) {
  await page.locator('.wc-language-btn').click();
  await page.locator(`.wc-language-opt[lang="${locale}"]`).click();
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
}

async function expectHero(page: Page, path: string) {
  await expect.poll(() => page.locator('.wcl-banner-img').evaluate((el: HTMLImageElement, path) =>
    el.complete && el.naturalWidth > 0 && el.currentSrc.endsWith('/' + path), path,
  )).toBe(true);
}

for (const [width, size] of [[1280, '1200x156'], [375, '640x200']] as const) {
  test(`language picker changes all four hero slides in place at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openLobby(page);
    const link = page.locator('.wcl-banner-link');
    const tabs = page.locator('.wcl-dot');
    await expectHero(page, root + `vi/horrorfic-lobby-${size}.gif`);
    await expect(page.locator('.wcl-banner-link h3')).toHaveAccessibleName(/Horrorfic Chess/);
    await tabs.nth(2).click();
    for (const locale of ['en-US', 'en-GB', 'de', 'zh-CN', 'zh-TW', 'vi']) {
      await chooseLanguage(page, locale);
      await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
      const lang = locale === 'en-GB' ? 'en-US' : locale;
      for (const index of [2, 3, 0, 1]) {
        const [name, href] = slides[index];
        if (index !== 2) await tabs.nth(index).click();
        await expectHero(page, root + `${index === 1 ? 'shared' : lang}/${name}-${size}.gif`);
        await expect(link).toHaveAttribute('href', href);
      }
      await tabs.nth(2).click();
    }
    await expect(page.locator('.wcl-banner-sub')).toContainText('Tiến độ của bạn');
    await chooseLanguage(page, 'de');
    await expectHero(page, root + `de/puzzle-streak-${size}.gif`);
    await expect(link).toHaveAccessibleName(/Kurse/);
    await link.click();
    await expect(page).toHaveURL(/\/puzzles$/);
    await page.goto('/menu');
    await expectHero(page, root + `de/horrorfic-lobby-${size}.gif`);
  });
}

test('Full Motion loads animated hero art at both sizes even when OS motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLobby(page, 'full');
  await expectHero(page, root + 'vi/horrorfic-lobby-1200x156.gif');
  await page.setViewportSize({ width: 375, height: 812 });
  await expectHero(page, root + 'vi/horrorfic-lobby-640x200.gif');
});

test('no hero GIF requested when the game is set to reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const gifs: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes(root) && req.url().endsWith('.gif')) gifs.push(req.url());
  });
  await openLobby(page, 'reduce');
  await expectHero(page, root + 'vi/horrorfic-lobby-1200x156.png');
  await chooseLanguage(page, 'zh-TW');
  await page.setViewportSize({ width: 375, height: 812 });
  await expectHero(page, root + 'zh-TW/horrorfic-lobby-640x200.png');
  await page.reload();
  await expectHero(page, root + 'zh-TW/horrorfic-lobby-640x200.png');
  expect(gifs).toEqual([]);
});

test('missing files use the matching still, then legacy artwork with a visible title', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/lobby-localized/vi/*.gif', (route) => route.abort());
  await page.route('**/lobby-localized/de/*', (route) => route.abort());
  await openLobby(page);
  await expectHero(page, root + 'vi/horrorfic-lobby-1200x156.png');
  await chooseLanguage(page, 'de');
  await expectHero(page, 'art/banners/horrorfic-skin.png');
  await expect(page.locator('.wcl-banner-title')).toHaveCSS('position', 'static');
  await chooseLanguage(page, 'zh-CN');
  await expectHero(page, root + 'zh-CN/horrorfic-lobby-1200x156.gif');
});
