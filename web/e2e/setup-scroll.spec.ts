import { expect, test } from '@playwright/test';
import { signInTestProfile } from './auth';

test('Setup keeps the army beside the scrolling abilities and the deck summary in view', async ({ page }) => {
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate(() => localStorage.setItem('wc:tour:account:e2e-player', '1'));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/setup');
  const board = page.locator('.wcsu-board-card');
  const skills = page.locator('.wcsu-ability-list');
  await expect(board).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBe(720);
  const boardHeight = await board.evaluate(el => el.clientHeight);
  expect(await page.locator('.wcsu-armory-card').evaluate(el => el.clientHeight)).toBe(boardHeight);
  await skills.evaluate(el => { el.scrollTop = el.scrollHeight; });
  expect(await skills.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await expect(skills.locator('button').last()).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.locator('.wcsu-tab').last().click();
  const summary = page.locator('.wcsu-deck-rail');
  for (const size of [{ width: 1280, height: 720 }, { width: 360, height: 740 }]) {
    await page.setViewportSize(size);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.locator('.wcsu-tcard').last()).toBeInViewport();
    await expect(summary).toBeInViewport({ ratio: 0.99 });
    await expect(summary.locator('.wcsu-deck-rail-head')).toBeInViewport();
  }
});
