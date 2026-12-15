import { expect, test } from '@playwright/test';
import { signInTestProfile } from './auth';

for (const touch of [false, true]) {
  test(`Kéo biểu tượng kỹ năng sạch bằng ${touch ? 'cảm ứng' : 'chuột'}`, async ({ browser, baseURL }) => {
    const page = await browser.newPage({
      baseURL, hasTouch: touch, isMobile: touch,
      viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    });
    try {
      await page.goto('/');
      await signInTestProfile(page);
      await page.evaluate(() => {
        localStorage.setItem('wc-locale', 'vi');
        localStorage.setItem('wc:tour:weird-ability', '1');
      });
      await page.goto('/weird-bot');
      const icon = page.getByRole('button', { name: 'Shield', exact: true }).locator('.wcw-skill-grip');
      await icon.scrollIntoViewIfNeeded();
      const target = page.locator('[data-loadout-square=a2]');
      const source = (await icon.boundingBox())!;
      const square = (await target.boundingBox())!;
      const from = { x: source.x + source.width / 2, y: source.y + source.height / 2 };
      const to = { x: square.x + square.width / 2, y: square.y + square.height / 2 };
      const session = await page.context().newCDPSession(page);
      const sendTouch = (type: 'touchStart' | 'touchMove' | 'touchEnd', point: typeof from) =>
        session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [point] });

      if (touch) {
        await sendTouch('touchStart', from);
        for (let step = 1; step <= 8; step++) {
          await sendTouch('touchMove', { x: from.x + (to.x - from.x) * step / 8, y: from.y + (to.y - from.y) * step / 8 });
        }
      } else {
        await page.mouse.move(from.x, from.y);
        await page.mouse.down();
        await page.mouse.move(to.x, to.y, { steps: 8 });
      }

      const ghost = page.locator('.wcw-skill-ghost');
      await expect(ghost.locator('img')).toHaveCount(1);
      await expect(ghost).toHaveCSS('user-select', 'none');
      await expect(ghost).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('');
      if (touch) await sendTouch('touchEnd', to);
      else await page.mouse.up();

      await expect(ghost).toHaveCount(0);
      await expect(target).toHaveAccessibleName(/Shield/);
      await expect(page.locator('[data-loadout-square=d1]')).not.toHaveAccessibleName(/Shield/);
      await expect(page.getByText('Đã lắp 8/8')).toBeVisible();
    } finally {
      await page.close();
    }
  });
}
