import { expect, test, type Locator, type Page } from '@playwright/test';
import { authOrigin, signInTestProfile } from './auth';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('wc-locale', 'vi'));
  await signInTestProfile(page);
  await page.route(`${authOrigin}/rest/v1/wallets?*`, (route) => route.fulfill({ json: { balance: 0 } }));
  await page.route(`${authOrigin}/rest/v1/skins?*`, (route) => route.fulfill({ json: [
    { id: 'default', base_theme: null, price_wp: null, source: 'default', rarity: 'common', active: true, sort: 0 },
  ] }));
  await page.route(`${authOrigin}/rest/v1/user_skins?*`, (route) => route.fulfill({ json: [] }));
  await page.route(`${authOrigin}/rest/v1/wpoint_ledger?*`, (route) => route.fulfill({ json: [] }));
});

async function trial(page: Page, moves: readonly string[]) {
  await page.evaluate((list) => localStorage.setItem('co-vua:van-chung-may', JSON.stringify(list)), moves);
  await page.goto('/shop');
  const skin = page.getByRole('article', { name: 'Horrorfic Chess' });
  await expect(skin.getByText('Huyền thoại')).toBeVisible();
  await expect(skin.locator('img')).toHaveJSProperty('complete', true);
  expect(await skin.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(180);
  await skin.getByRole('link', { name: 'Chơi thử' }).click();
  await expect(page).toHaveURL(/\/local$/);
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'horrorfic-chess');
}

async function expectVisibleIdlePulse(page: Page, idle: Locator, side: 'w' | 'b') {
  async function shot(frame: number) {
    await idle.evaluate(async (element, position) => {
      const animation = element.getAnimations().find((item) =>
        item instanceof CSSAnimation && item.animationName === 'wc-horror-idle');
      if (!animation?.effect) throw new Error('Horrorfic idle animation is missing');
      animation.pause();
      await animation.ready;
      const { delay, duration } = animation.effect.getTiming();
      const cycle = Number(duration);
      animation.currentTime = cycle + delay + (position + 0.5) * cycle / 12;
    }, frame);
    return (await idle.screenshot({ animations: 'allow', scale: 'css' })).toString('base64');
  }
  const low = await shot(side === 'w' ? 0 : 9);
  const peak = await shot(side === 'w' ? 6 : 3);
  const fraction = await page.evaluate(async ([before, after]) => {
    async function pixels(data: string) {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    }
    const [a, b] = await Promise.all([pixels(before), pixels(after)]);
    let changed = 0;
    for (let i = 0; i < a.length; i += 4) {
      const delta = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
      if (delta >= 30) changed++;
    }
    return changed / (a.length / 4);
  }, [low, peak]);
  // A fetched image or a running CSS animation alone doesn't guarantee visible motion.
  expect(fraction).toBeGreaterThan(0.02);
}

test('starts a Legendary trial with no Wpoint and restores the equipped skin', async ({ page }) => {
  await trial(page, []);
  await expect(page.locator('[data-square=e2] img[src$="/wz.png"]')).toHaveCount(1);
  await expect(page.locator('[data-square=d2] img[src$="/wp.png"]')).toHaveCount(1);
  await expect(page.locator('.wc-horror-frame')).toBeVisible();
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.locator('[data-square=e4] img[src$="/wz.png"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Dừng dùng thử' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'default');
});

test('plays Horrorfic landing and capture sprites and shows the knight and bishop idle art', async ({ page }) => {
  await trial(page, []);
  await page.addStyleTag({ content: '.wc-horror-engraving { animation: none !important; }' });
  for (const [square, sprite] of [['g1', 'wn'], ['c1', 'wb'], ['b8', 'bn'], ['f8', 'bb']]) {
    const idle = page.locator(`[data-square="${square}"] .wc-horror-idle-effect[data-sprite="${sprite}"]`);
    await expect(idle).toBeVisible();
    await expect(idle).toHaveCSS('background-image', new RegExp(`idle-${sprite}-strip\\.png`));
    await expectVisibleIdlePulse(page, idle, sprite.startsWith('w') ? 'w' : 'b');
  }
  async function play(from: string, to: string, kind: 'move' | 'capture', side: 'w' | 'b') {
    await page.locator(`[data-square="${from}"]`).click();
    await page.locator(`[data-square="${to}"]`).click();
    const effect = page.locator(`[data-square="${to}"] .wc-fx[data-fx="${kind}"][data-side="${side}"]`);
    await expect(effect).toHaveCount(1);
    await expect(effect).toHaveCSS('background-image', new RegExp(`fx/${kind}-${side}\\.png`));
    await expect(effect).toHaveCSS('animation-iteration-count', '1');
  }
  await play('e2', 'e4', 'move', 'w');
  await play('d7', 'd5', 'move', 'b');
  await play('e4', 'd5', 'capture', 'w');
  await play('d8', 'd5', 'capture', 'b');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('[data-square=g1] .wc-horror-idle-effect')).toBeHidden();
  await expect(page.locator('[data-square=g1] img[src$="/wn.png"]')).toBeVisible();
  await page.locator('[data-square="g1"]').click();
  await page.locator('[data-square="f3"]').click();
  await expect(page.locator('[data-square=f3] .wc-fx[data-fx=move][data-side=w]')).toBeHidden();
});

test('uses one Horrorfic effect for each ordinary Weird move or capture', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await trial(page, []);
  await page.evaluate(() => {
    const white = {
      c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'],
      e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'],
    };
    const black = Object.fromEntries(Object.entries(white).map(([square, skills]) => [
      square[0] + (square[1] === '1' ? '8' : '7'), skills,
    ]));
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ v: 2, white, black, moves: [] }));
  });
  await page.locator('a[href="/menu"]').first().click();
  await page.locator('a[href="/weird"]').first().click();
  await expect(page).toHaveURL(/\/weird$/);
  const board = page.locator('.wcb');
  await page.addStyleTag({ content: '.wc-horror-engraving { animation: none !important; }' });
  await expectVisibleIdlePulse(page, board.locator('[data-sq=b1] .wc-horror-idle-effect'), 'w');
  await expectVisibleIdlePulse(page, board.locator('[data-sq=c8] .wc-horror-idle-effect'), 'b');
  await board.locator('[data-sq=e2]').click();
  await board.locator('[data-sq=e4]').click();
  const move = board.locator('[data-sq=e4] .wc-fx[data-fx=move][data-side=w]');
  await expect(move).toHaveCount(1);
  await expect(move).toHaveCSS('background-image', /fx\/move-w\.png/);
  await board.locator('[data-sq=d7]').click();
  await board.locator('[data-sq=d5]').click();
  await board.locator('[data-sq=e4]').click();
  await board.locator('[data-sq=d5]').click();
  const capture = board.locator('[data-sq=d5] .wc-fx[data-fx=capture][data-side=w]');
  await expect(capture).toHaveCount(1);
  await expect(capture).toHaveCSS('background-image', /fx\/capture-w\.png/);
  await expect(capture).toHaveCount(0);
});

const promotionGame = ['a4', 'h5', 'a5', 'h4', 'a6', 'h3', 'axb7', 'hxg2'];

test('plays both sides of the approved promotion ritual after a legal move', async ({ page }) => {
  await trial(page, promotionGame);
  await page.locator('[data-square="b7"]').click();
  await page.locator('[data-square="a8"]').click();
  await page.getByRole('button', { name: 'Mã' }).click();
  const white = page.locator('[data-square=a8] .wc-fx[data-fx=promote][data-side=w]');
  await expect(white).toHaveCount(2);
  await expect(white.first()).toHaveCSS('background-image', /promote-w-under\.png/);
  await page.locator('[data-square="g2"]').click();
  await page.locator('[data-square="h1"]').click();
  await page.getByRole('button', { name: 'Mã' }).click();
  const black = page.locator('[data-square=h1] .wc-fx[data-fx=promote][data-side=b]');
  await expect(black).toHaveCount(2);
  await expect(black.last()).toHaveCSS('background-image', /promote-b-over\.png/);
  await expect(black).toHaveCount(0);
});

test('displays the actual winner when the board is flipped and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trial(page, ['f3', 'e5', 'g4', 'Qh4#']);
  const engraving = page.locator('.wc-horror-engraving');
  await expect(engraving).toHaveAttribute('data-winner', 'b');
  await expect(engraving).toHaveCSS('background-image', /win-black\.png/);
  await expect(engraving).toHaveCSS('background-position', '100% 100%');
  await page.getByRole('button', { name: 'Xoay bàn' }).click();
  await expect(page.locator('.wc-horror-art')).toHaveAttribute('data-facing', 'b');
  await expect(engraving).toHaveAttribute('data-winner', 'b');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(engraving).toHaveCSS('animation-iteration-count', '4, 1');
  await expect(engraving).toHaveCSS('background-position', '100% 100%');
});
