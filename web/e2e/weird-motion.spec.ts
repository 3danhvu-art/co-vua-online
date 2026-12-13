import { expect, test } from '@playwright/test';
import { signInTestProfile } from './auth';

test('Weird trượt quân đúng một lần cho mỗi nước và không rung khi ăn', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('animationstart', (event) => {
      if (!event.animationName.startsWith('wcb-')) return;
      const root = document.documentElement;
      root.dataset.boardAnimations = [root.dataset.boardAnimations, event.animationName].filter(Boolean).join(' ');
    });
  });
  await page.goto('/');
  await page.evaluate(() => {
    const white = {
      c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'],
      e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'],
    };
    const black = {
      c7: ['boom'], g7: ['zombie'], e7: ['bash'], f7: ['break'],
      e8: ['quick'], d8: ['shield'], a8: ['castle'], b8: ['jump'],
    };
    localStorage.setItem('wc-settings', JSON.stringify({ motion: 'full', shake: true }));
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ v: 2, white, black, moves: [] }));
  });
  await signInTestProfile(page);
  await page.goto('/weird');

  const square = (sq: string) => page.locator(`[data-sq="${sq}"]`);
  const animations = () => page.locator('html').getAttribute('data-board-animations');
  const move = async (from: string, to: string) => {
    await square(from).click();
    await square(to).click();
  };
  await move('e2', 'e4');
  await expect.poll(animations).toBe('wcb-slide');
  await move('d7', 'd5');
  await expect.poll(animations).toBe('wcb-slide wcb-slide');

  const grid = page.getByRole('grid', { name: 'Bàn cờ Weird' });
  await grid.evaluate((el) => { el.setAttribute('data-grid-before-capture', 'true'); });
  await move('e4', 'd5');
  await expect(square('d5')).toHaveAttribute('data-fx', 'capture');
  await square('h7').click();
  await expect(square('d5').locator('.slide')).toHaveCount(0, { timeout: 2500 });
  expect(await animations()).toBe('wcb-slide wcb-slide wcb-slide');
  await expect(grid).toHaveAttribute('data-grid-before-capture', 'true');

  await page.reload();
  await expect(square('d5')).toHaveAccessibleName(/Tốt trắng/);
  await expect(square('d5')).not.toHaveAttribute('data-fx', 'capture');
  await expect(grid.locator('.slide, .wcb-burst, .wcb-sq.hit')).toHaveCount(0);
  expect(await animations()).toBeNull();
  await page.getByRole('button', { name: 'Đi lại' }).click();
  await expect(square('d5')).toHaveAccessibleName(/Tốt đen/);
  await expect(grid.locator('.slide')).toHaveCount(0);
  await move('e4', 'd5');
  await expect.poll(animations).toBe('wcb-slide');
});
