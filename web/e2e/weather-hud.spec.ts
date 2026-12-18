import { expect, test, type Page } from '@playwright/test';
import { type MoveInput } from 'shared';
import { signInTestProfile } from './auth';
import { weatherHudFixture } from './weather-hud-fixture';

const fixture = weatherHudFixture();
const key = 'co-vua:weird-chung-may';
const tile = (page: Page, skill: string) => page.locator(`[data-weather-skill="${skill}"]`);
const cue = (page: Page) => page.locator('[data-weather-cue]');
const sq = (page: Page, square: string) => page.getByRole('gridcell').and(page.locator(`[data-sq="${square}"]`));

export async function openWeatherHud(page: Page, at: number, reduce = false) {
  await page.setViewportSize({ width: 360, height: 880 });
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate(({ rec, key, reduce }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc-local-facing', 'true');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem('wc-settings', JSON.stringify({ motion: reduce ? 'reduce' : 'full', moveEffects: true }));
    localStorage.setItem(key, JSON.stringify(rec));
  }, { key, rec: { ...fixture.save, moves: fixture.save.moves.slice(0, at) }, reduce });
  await page.goto('/weird');
  await expect(page.getByRole('grid')).toBeVisible();
}

export async function moveWeatherHud(page: Page, action: MoveInput) {
  await sq(page, action.from).click();
  await sq(page, action.to).click();
}

test('weather panel and non-blocking rim run from actual forecast, hit, timer and expiry at phone size', async ({ page }) => {
  await openWeatherHud(page, fixture.carpet);
  await expect(tile(page, 'carpet')).toHaveAttribute('data-forecast-stage', 'imminent');
  await expect(tile(page, 'carpet')).toContainText('Sắp xảy ra');
  await expect(cue(page)).toHaveCount(0);
  await moveWeatherHud(page, fixture.save.moves[fixture.carpet]);
  const cast = cue(page);
  await expect(cast).toHaveCount(1);
  await expect(cast).toContainText('Vừa kích hoạt');
  await expect(cast).toContainText('Thảm Lửa');
  await expect(tile(page, 'carpet')).toContainText('Đang tác động');
  const board = await page.getByRole('grid').boundingBox();
  const rim = await cast.boundingBox();
  expect(rim!.y + rim!.height).toBeLessThanOrEqual(board!.y + .1);
  const banner = await page.locator('.wcw-banner').boundingBox();
  expect(rim!.y).toBeGreaterThanOrEqual(banner!.y + banner!.height - .1);
  expect(await cast.evaluate(node => getComputedStyle(node).pointerEvents)).toBe('none');
  await page.reload();
  await expect(cue(page)).toHaveCount(0);
  await expect(tile(page, 'carpet')).toHaveAttribute('data-weather-state', 'active');

  await openWeatherHud(page, fixture.expiry);
  await moveWeatherHud(page, fixture.save.moves[fixture.expiry]);
  await expect(tile(page, 'carpet')).toHaveAttribute('data-weather-state', 'expired');
  await expect(tile(page, 'carpet')).toContainText('Hết hiệu lực');
  await expect(cue(page)).toHaveCount(0);
});

test('instant Đá Lửa does not linger, and Reduce retains a static readable cue', async ({ page }) => {
  await openWeatherHud(page, fixture.rock, true);
  await moveWeatherHud(page, fixture.save.moves[fixture.rock]);
  await expect(cue(page)).toContainText('Đá Lửa');
  expect(await cue(page).evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  await expect(tile(page, 'rock')).not.toContainText('Đang tác động');
  await page.reload();
  await expect(cue(page)).toHaveCount(0);
});

test('optional evidence renders real mobile board and HUD frames for review', async ({ page }) => {
  const out = process.env.WEATHER_HUD_CAPTURE;
  test.skip(!out, 'Only needed when creating the review GIF');
  test.setTimeout(120_000);
  const { mkdir, writeFile } = await import('node:fs/promises');
  await mkdir(out!, { recursive: true });
  const capture = async (tag: string, n = 1) => {
    await page.setViewportSize({ width: 360, height: 1120 });
    await page.locator('.wcw-intel').evaluate(el => {
      // Include the full panel in a composition instead of clipping its scroll area.
      (el as HTMLElement).style.maxHeight = 'none';
      (el as HTMLElement).style.overflow = 'visible';
    });
    const board = page.locator('.wcb-frame').first();
    const hud = page.locator('.wcw-weather').first();
    await expect(hud).toBeVisible();
    const boardRect = (await board.boundingBox())!;
    const panelRect = (await hud.boundingBox())!;
    const scroll = await page.evaluate(() => ({ x: scrollX, y: scrollY }));
    const boxes = {
      board: { ...boardRect, x: boardRect.x + scroll.x, y: boardRect.y + scroll.y },
      panel: { ...panelRect, x: panelRect.x + scroll.x, y: panelRect.y + scroll.y },
      viewport: page.viewportSize(),
    };
    await writeFile(`${out}/${tag}.json`, JSON.stringify(boxes));
    for (let i = 0; i < n; i++) {
      if (n > 1) {
        await page.clock.runFor(40);
        await page.evaluate(t => document.querySelector('.wcw-weather-cue-strip')?.getAnimations().forEach(a => {
          a.pause(); a.currentTime = t;
        }), i * 40);
      }
      await page.screenshot({ fullPage: true, path: `${out}/${tag}-${i}.png`, caret: 'hide' });
    }
  };
  await openWeatherHud(page, fixture.carpet - 3);
  await expect(tile(page, 'carpet')).toContainText('sau 4 nước');
  await capture('forecast4');
  await openWeatherHud(page, fixture.carpet);
  await capture('forecast1');
  await page.clock.install();
  await moveWeatherHud(page, fixture.save.moves[fixture.carpet]);
  await expect(cue(page)).toContainText('Thảm Lửa');
  const at = await page.evaluate(() => new Date(Date.now()+100).toISOString());
  await page.clock.pauseAt(at);
  await capture('activate', 7);
  await page.clock.resume();
  await openWeatherHud(page, fixture.carpet + 1);
  await capture('active');
  await openWeatherHud(page, fixture.rock);
  await moveWeatherHud(page, fixture.save.moves[fixture.rock]);
  await expect(cue(page)).toContainText('Đá Lửa');
  const atRock = await page.evaluate(() => new Date(Date.now()+100).toISOString());
  await page.clock.pauseAt(atRock);
  await capture('instant', 7);
  await page.clock.resume();
  await openWeatherHud(page, fixture.expiry);
  await moveWeatherHud(page, fixture.save.moves[fixture.expiry]);
  await expect(tile(page, 'carpet')).toHaveAttribute('data-weather-state', 'expired');
  await capture('expiry');
});
