import { expect, test, type Locator } from '@playwright/test';
import { authOrigin, signInTestProfile } from './auth';

const scenes = [
  { skin: 'horrorfic-chess', scene: '.wca-horror', pointer: '.wch-cursor', board: '.wc-horror-idle-v2' },
  { skin: 'sun-moon-goddess', scene: '.wca-sunmoon', pointer: '.wcs-cursor', board: '.wc-nguyet-idle' },
  { skin: 'minimalist', scene: '.wca-min', pointer: '.wcm-stage', board: undefined },
];

const animations = (scene: Locator) => scene.evaluate(node => {
  // Do not use wall-clock timings here; check only state and timeline continuity.
  const list = node.getAnimations({ subtree: true }).filter(animation => animation instanceof CSSAnimation);
  return { paused: list.filter(a => a.playState === 'paused').length, running: list.filter(a => a.playState === 'running').length };
});

for (const { skin, scene: cls, pointer, board } of scenes) {
  test(`Basic /${skin}: page pointer decor holds then resumes; board motion stays active`, async ({ page }) => {
    await page.goto('/');
    await signInTestProfile(page);
    await page.route(`${authOrigin}/rest/v1/profiles**`, route =>
      route.fulfill({ json: [{ display_name: 'Fixture', rating: 1200, equipped_skin: skin }] }));
    await page.evaluate(skin => {
      localStorage.setItem('wc-skin', skin);
      localStorage.setItem('wc-theme', 'dark');
      localStorage.setItem('wc-settings', JSON.stringify({ motion: 'full' }));
      localStorage.setItem('wc:tour:account:e2e-player', '1');
      localStorage.removeItem('co-vua:van-chung-may');
    }, skin);
    await page.goto('/local');
    await expect(page.locator('html')).toHaveAttribute('data-skin', skin);
    const scene = page.locator(cls);
    await expect.poll(async () => (await animations(scene)).running).toBeGreaterThan(0);
    const geometry = await page.locator('[data-square="e2"]').boundingBox();
    if (!geometry) throw new Error('Missing source');
    const x = Math.round(geometry.x + geometry.width / 2), y = Math.round(geometry.y + geometry.height / 2);
    const cursor = scene.locator(pointer);
    await page.mouse.move(x, y);
    if (skin !== 'minimalist') await expect(cursor).toHaveAttribute('data-on', '');
    await page.mouse.down();
    await page.mouse.move(x, y - 36);
    await expect(page.locator('body')).toHaveAttribute('data-basic-mouse-drag', '');
    if (skin === 'minimalist') {
      await expect.poll(async () => (await animations(scene)).running).toBe(0);
      expect((await animations(scene)).paused).toBeGreaterThan(0);
    } else {
      expect((await animations(scene)).running).toBeGreaterThan(0);
    }
    const before = await cursor.getAttribute('style');
    await page.mouse.move(x + 130, y - 62, { steps: 6 });
    await expect(cursor).toHaveAttribute('style', before ?? '');
    if (board) {
      const piece = page.locator(`.wcc-board-motion ${board}`).first();
      await expect(piece).toHaveCSS('animation-play-state', /running/);
    }
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(page.locator('body')).not.toHaveAttribute('data-basic-mouse-drag', '');
    await expect(page.locator('.wcc-pointer-ghost')).toHaveCount(0);
    await expect.poll(async () => (await animations(scene)).running).toBeGreaterThan(0);
    await page.mouse.move(x - 40, y - 80);
    await expect(cursor).not.toHaveAttribute('style', before ?? '');
  });
}
