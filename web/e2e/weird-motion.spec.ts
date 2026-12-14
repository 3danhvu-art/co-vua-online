import { expect, test } from '@playwright/test';
import { signInTestProfile } from './auth';
import { analyseWeird, newWeirdGame, PRESETS, presetFor, WEIRD_ANALYSIS_LIMITS } from 'shared';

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

  const meter = page.getByRole('meter', { name: 'Đánh giá thế cờ' });
  // Điểm ở 768 nút chỉ là tạm thời. Kỹ năng chưa lộ không được đổi kết quả cuối.
  const opening = analyseWeird(newWeirdGame({ w: {}, b: {} }), { mode: 'public', ...WEIRD_ANALYSIS_LIMITS.public });
  const share = Math.round(50 + 47 * Math.tanh(opening.score / 350));
  await expect(meter).toHaveAttribute('aria-busy', 'false');
  await expect(meter).toHaveAttribute('aria-valuenow', String(share));
  await expect(meter).toHaveAttribute('data-orientation', 'white');
  await page.getByRole('button', { name: 'Giải thích điểm' }).click();
  const details = page.getByRole('dialog', { name: 'Giải thích điểm' });
  await expect(details.getByText('Thế cờ hiện tại')).toBeVisible();
  await expect(details.getByText(/Chưa có kỹ năng/)).toBeVisible();
  await expect(details.getByText(/Shield|Break/)).toHaveCount(0);
  await page.keyboard.press('Escape');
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
  await expect(meter).toHaveAttribute('aria-valuenow', /^\d+$/);
  // Chỉ so sánh điểm cuối với điểm cuối khi xoay bàn.
  await expect(meter).toHaveAttribute('aria-busy', 'false');
  const whiteShare = await meter.getAttribute('aria-valuenow');
  await page.getByRole('button', { name: 'Xoay bàn' }).click();
  await expect(meter).toHaveAttribute('data-orientation', 'black');
  await expect(meter).toHaveAttribute('aria-busy', 'false');
  await expect(meter).toHaveAttribute('aria-valuenow', whiteShare!);
});

test('Engine Point hiện kết quả cuối và phân tích lại từng thế Weird', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(({ white, black }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({
      v: 2, white, black,
      moves: [
        { from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' },
        { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' },
      ],
    }));
  }, { white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]) });
  await signInTestProfile(page);
  await page.goto('/weird');

  const meter = page.getByRole('meter', { name: 'Đánh giá thế cờ' });
  await expect(meter).toBeVisible();
  await expect(meter).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByText('0–1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Xem lại ván' }).click();
  await expect(meter).toHaveAttribute('aria-valuenow', /^\d+$/);
  await expect(page.getByText('0–1', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Giải thích điểm' }).click();
  const details = page.getByRole('dialog', { name: 'Giải thích điểm' });
  await expect(details.getByText('Thế cờ hiện tại')).toBeInViewport();
  await details.locator('summary').filter({ hasText: 'Trắng · d1 · Shield' }).click();
  await expect(details.locator('details[open]').getByText(/Khi chặn được nước ăn/)).toBeVisible();
  await expect(details.locator('summary')).toHaveCount(16);
  expect(await details.evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth)).toBe(true);
  await details.getByRole('button', { name: 'Đóng' }).click();
  const grade = page.locator('.wcw-move-grade');
  await expect(grade).toContainText('f2 → f3');
  const next = page.getByRole('button', { name: 'Nước sau' });
  await next.click();
  await next.click();
  await expect(grade).toContainText('g2 → g4');
  await expect(grade).toHaveAttribute('data-grade', 'blunder');
  await expect(grade).toContainText('d8 → h4');
  await next.click();
  await expect(grade).toContainText('d8 → h4');
  await expect(grade).toHaveAttribute('data-grade', 'best');
  await expect(grade).toContainText('−∞');
  await next.click();
  await expect(grade).toHaveCount(0);
  await expect(meter).toHaveAttribute('aria-valuenow', '0');
});

test('Engine Point hoạt động khi đấu bot từ phía Đen', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(({ white, black }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('co-vua:weird-may', JSON.stringify({
      v: 1, level: 'easy', human: 'b', seed: 1, white, black, moves: [],
    }));
  }, { white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]) });
  await signInTestProfile(page);
  await page.goto('/weird-bot');

  const meter = page.getByRole('meter', { name: 'Đánh giá thế cờ' });
  await expect(meter).toHaveAttribute('data-orientation', 'black');
  await expect(page.getByRole('status').filter({ hasText: 'Lượt Đen' })).toBeVisible();
  await expect(meter).toHaveAttribute('aria-valuenow', /^\d+$/);
});

test('Giải thích trong gợi ý chỉ hiện kỹ năng người đi khi chưa có kỹ năng lộ', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(({ white, black }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ v: 2, white, black, moves: [] }));
  }, { white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[2]) });
  await signInTestProfile(page);
  await page.goto('/weird');
  await page.getByRole('button', { name: 'Gợi ý', exact: true }).click();
  await page.getByRole('button', { name: 'Lợi và hại của kỹ năng' }).click();
  const dialog = page.getByRole('dialog', { name: 'Lợi và hại của kỹ năng' });
  await expect(dialog.locator('summary')).toHaveCount(8);
  await expect(dialog.locator('summary').filter({ hasText: 'Đen' })).toHaveCount(0);
  await expect(dialog.locator('summary').filter({ hasText: 'Trắng · d1 · Shield' })).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('Engine Point giải thích cảnh báo Sụp Đổ trên ô h7 trước khi đợt bắt đầu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(({ white, black }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    const moves = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3', 'f8c5']
      .map((move) => ({ from: move.slice(0, 2), to: move.slice(2) }));
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ v: 3, seed: 2, white, black, moves }));
  }, { white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]) });
  await signInTestProfile(page);
  await page.goto('/weird');
  await page.getByRole('button', { name: 'Giải thích điểm' }).click();
  const dialog = page.getByRole('dialog', { name: 'Giải thích điểm' });
  await dialog.locator('summary').filter({ hasText: /Sụp Đổ.*8 nước.*h7/ }).click();
  await expect(dialog.getByText(/Đen · h7.*rơi hố sau 8 nước.*Có đường rời ô/)).toBeVisible();
  await expect(dialog.getByText(/Vua rơi là thua/)).toBeVisible();
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
});

test('Xem lại ván đấu máy chấm nước cờ và khóa đi lại cả sau khi tải lại', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(({ white, black }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('co-vua:weird-may', JSON.stringify({
      v: 1, level: 'easy', human: 'b', seed: 1, white, black,
      moves: [
        { from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' },
        { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' },
      ],
    }));
  }, { white: presetFor('w', PRESETS[0]), black: presetFor('b', PRESETS[0]) });
  await signInTestProfile(page);
  await page.goto('/weird-bot');
  const undo = page.getByRole('button', { name: 'Đi lại' });
  await expect(undo).toBeEnabled();
  await page.getByRole('button', { name: 'Xem lại ván' }).click();
  await expect(page.locator('.wcw-move-grade')).toContainText('f2 → f3');
  await expect(undo).toBeDisabled();
  await page.reload();
  await expect(undo).toBeDisabled();
  await expect(page.locator('.wcw-move-grade')).toHaveCount(0);
});
