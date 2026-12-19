import { expect, test, type Locator, type Page } from '@playwright/test';
import { DECKS, LOADOUTS, seedWith } from '../src/weird/cards.test-utils';
import { HORRORFIC, SKINS } from '../src/ui/skin';
import type { Theme } from '../src/ui/theme';
import { signInTestProfile } from './auth';

async function openMatch(page: Page, mode: 'weird' | 'weird-bot', options: { skin?: string; theme?: Theme } = {}) {
  await page.goto('/');
  await signInTestProfile(page);
  const game = {
    cardRules: 2, white: LOADOUTS.w, black: LOADOUTS.b, decks: DECKS, seed: seedWith(['stun', 'cool']), moves: [],
  };
  await page.evaluate(({ mode, game, skin, theme }) => {
    localStorage.setItem('wc-locale', 'vi');
    if (skin) localStorage.setItem('wc-skin', skin);
    if (theme) localStorage.setItem('wc-theme', theme);
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    if (mode === 'weird') localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ ...game, v: 3 }));
    else localStorage.setItem('co-vua:weird-may', JSON.stringify({ ...game, v: 1, human: 'w', level: 'easy' }));
  }, { mode, game, ...options });
  await page.goto('/' + mode);
  const hand = page.getByLabel('Bài trên tay');
  await expect(hand).toBeVisible();
  return hand;
}

async function coordinates(from: Locator, to: Locator) {
  const card = (await from.boundingBox())!;
  const square = (await to.boundingBox())!;
  return { x: card.x + card.width * .35, y: card.y + 16, toX: square.x + square.width / 2, toY: square.y + square.height / 2 };
}

test('Weird thẻ bài: hiện đủ khi vừa, xem chi tiết và chỉ kích hoạt khi thả vào vùng đối thủ', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const hand = await openMatch(page, 'weird');
  const card = hand.getByRole('button', { name: 'Choáng', exact: true });
  const opponent = page.locator('[data-sq="g8"]');
  const table = page.locator('.wcw-card-viewport');
  await expect(table).toHaveAttribute('data-full-cards', '');
  await expect(page.locator('.wcw-intel')).toBeVisible();
  await expect(page.locator('.wcw-record')).toBeVisible();
  await expect(page.locator('.wc-top')).toBeHidden();

  await card.hover();
  await hand.locator('.wcw-quick-info').and(hand.getByRole('button', { name: 'Xem chi tiết Choáng', exact: true })).click();
  const preview = page.getByRole('dialog', { name: 'Choáng' });
  await expect(preview.locator('p').filter({ hasText: /choáng 2 lượt/ })).toBeVisible();
  await preview.getByRole('button', { name: 'Đóng' }).click();
  await expect(opponent).not.toHaveClass(/\bcap\b/);

  const drag = async (to: Locator) => {
    const { x, y, toX, toY } = await coordinates(card, to);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(toX, toY, { steps: 12 });
    await expect(page.locator('.wcw-card-table')).toHaveAttribute('data-card-drag', 'w');
    await page.mouse.up();
  };
  await drag(page.locator('[data-sq="g4"]'));
  await expect(opponent).toBeVisible();
  await expect(opponent).not.toHaveClass(/\bcap\b/);
  await expect(page.getByText(/Trắng đánh Choáng/)).toHaveCount(0);

  await page.setViewportSize({ width: 1280, height: 700 });
  await expect(table).not.toHaveAttribute('data-full-cards');
  await drag(opponent);
  // Dropping directly on a valid target now casts; no second click is needed.
  await page.getByRole('button', { name: 'Tôi là Đen, sẵn sàng' }).click();
  await expect(opponent).toHaveAccessibleName(/choáng/);
  await expect(page.getByText(/Trắng đánh Choáng/)).toBeVisible();
});

for (const mode of ['weird-bot', 'weird'] as const) {
  test(`${mode} trên điện thoại kéo thẻ và chuyển bảng thời tiết bằng cảm ứng`, async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
    try {
      const hand = await openMatch(page, mode);
      const table = page.locator('.wcw-card-viewport');
      const bounds = await table.evaluate((element) => ({
        width: element.clientWidth,
        content: element.scrollWidth,
      }));
      expect(bounds.content).toBe(bounds.width);
      await expect(page.locator('.wcw-intel')).toBeVisible();
      await expect(page.locator('.wcw-record')).toBeHidden();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
      await page.locator('.wcw-switch button').last().tap();
      await expect(page.locator('.wcw-record')).toBeVisible();
      await expect(page.locator('.wcw-intel')).toBeHidden();
      const card = hand.getByRole('button', { name: 'Hạ Nhiệt', exact: true });
      const session = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
        session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await card.tap();
      const armed = hand.locator('.wcw-armed-bar');
      await armed.getByRole('button', { name: 'Xem chi tiết Hạ Nhiệt', exact: true }).tap();
      await expect(page.getByRole('dialog', { name: 'Hạ Nhiệt' })).toBeVisible();
      await page.getByRole('button', { name: 'Đóng' }).tap();
      if (await armed.isVisible()) await armed.getByRole('button', { name: 'Huỷ', exact: true }).tap();
      const drop = await coordinates(card, page.locator('[data-sq="e7"]'));
      await touch('touchStart', drop.x, drop.y);
      for (let step = 1; step <= 8; step++) {
        await touch('touchMove', drop.x + (drop.toX - drop.x) * step / 8, drop.y + (drop.toY - drop.y) * step / 8);
      }
      await touch('touchEnd', drop.toX, drop.toY);
      await expect(page.getByText('Đã đánh 1/10')).toBeVisible();
      await expect(hand.locator('.wc-card')).toHaveCount(2);
      const weatherTab = page.locator('.wcw-switch button').first();
      const tab = (await weatherTab.boundingBox())!;
      await touch('touchStart', tab.x + tab.width / 2, tab.y + tab.height / 2);
      await touch('touchEnd', tab.x + tab.width / 2, tab.y + tab.height / 2);
      await expect(page.locator('.wcw-weather')).toBeVisible();
      await expect(page.locator('.wcw-record')).toBeHidden();
    } finally {
      await page.close();
    }
  });
}

const skinThemes = Object.values(SKINS).flatMap(({ id, baseTheme }) =>
  (baseTheme ? [baseTheme] : ['light', 'dark'] as const).map((theme) => ({ id, theme })),
);
for (const { id, theme } of skinThemes) {
  test(`Weird ${id} ${theme} hiện trọn lá và cách bóng bàn cờ khỏi thanh năng lượng`, async ({ page }) => {
    await page.setViewportSize({ width: 1680, height: 820 });
    await openMatch(page, 'weird-bot', { skin: id, theme });
    await expect(page.locator('html')).toHaveAttribute('data-skin', id);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const area = page.locator('.wcw-card-viewport');
    const frame = page.locator('.wcw-card-surface .wcb-frame');
    const board = frame.locator('.wcb');
    const rack = page.locator('.wcw-card-bottom');
    for (const size of [{ width: 1680, height: 820 }, { width: 1536, height: 768 }, { width: 1920, height: 900 }]) {
      await page.setViewportSize(size);
      await expect(area).toHaveAttribute('data-full-cards', '');
      await expect.poll(() => rack.evaluate((element) => {
        const fan = element.querySelector('.wcw-card-fan')!;
        const cutline = Math.min(fan.getBoundingClientRect().bottom, window.innerHeight);
        const faces = [...fan.querySelectorAll('.wcw-card-face')];
        return {
          count: faces.length,
          clipped: faces.filter((face) => face.getBoundingClientRect().bottom > cutline + 1).length,
        };
      }), { message: `Toàn bộ lá bài nằm trong khung ${size.width} × ${size.height}` })
        .toEqual({ count: 3, clipped: 0 });
      const outer = (await frame.boundingBox())!;
      const shadow = await frame.evaluate((element) => getComputedStyle(element).boxShadow);
      const offset = Number(shadow.match(/(-?[\d.]+)px/)?.[1]);
      expect(offset).toBeGreaterThan(0);
      const rail = (await page.locator('.wcw-card-table .wc-energy').boundingBox())!;
      expect(rail.x - (outer.x + outer.width + offset)).toBeGreaterThanOrEqual(5.5);
      if (id === HORRORFIC) {
        const inner = (await board.boundingBox())!;
        expect(Math.abs(outer.height - (inner.height * 9) / 8)).toBeLessThan(1);
      }
    }
  });
}

test('Weird bot: Đi lại sau khi bỏ Phục Sinh lùi về trước nước bắt quân', async ({ page }) => {
  const seed = seedWith(['revive'], DECKS, 'b');
  const { newWeirdGame } = await import('shared');
  const hand = newWeirdGame(LOADOUTS, { seed, decks: DECKS }).cards!.b.hand.indexOf('revive');
  const opening = [
    { from: 'e2', to: 'e4' },
    { card: 'revive', hand, targets: ['d7'] },
    { from: 'd7', to: 'd5' },
    { from: 'e4', to: 'd5' },
  ];
  await page.goto('/');
  await signInTestProfile(page);
  const key = 'co-vua:weird-may';
  const state = {
    v: 1, cardRules: 2, level: 'medium', human: 'b', white: LOADOUTS.w, black: LOADOUTS.b, decks: DECKS, seed, moves: opening,
  };
  await page.evaluate(({ key, state }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem(key, JSON.stringify(state));
  }, { key, state });
  await page.goto('/weird-bot');
  const moves = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).moves, key);
  await page.locator('[data-sq="d8"]').click();
  await page.locator('[data-sq="d5"]').click();
  await page.getByRole('button', { name: 'Bỏ phục sinh', exact: true }).click();
  await expect.poll(async () => (await moves()).slice(0, opening.length + 2))
    .toEqual([...opening, { from: 'd8', to: 'd5' }, { revive: null }]);
  await page.getByRole('button', { name: 'Đi lại', exact: true }).click();
  await expect.poll(moves).toEqual(opening);
  await expect(page.getByRole('button', { name: 'Bỏ phục sinh', exact: true })).toHaveCount(0);
});
