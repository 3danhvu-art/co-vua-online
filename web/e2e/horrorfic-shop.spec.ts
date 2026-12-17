import { expect, test, type Locator, type Page } from '@playwright/test';
import { authOrigin, signInTestProfile } from './auth';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem('wc:tour:weird-match', '1');
  });
  await signInTestProfile(page);
  await page.route(`${authOrigin}/rest/v1/wallets?*`, (route) => route.fulfill({ json: { balance: 0 } }));
  await page.route(`${authOrigin}/rest/v1/skins?*`, (route) => route.fulfill({ json: [
    { id: 'default', base_theme: null, price_wp: null, source: 'default', rarity: 'common', active: true, sort: 0 },
  ] }));
  await page.route(`${authOrigin}/rest/v1/user_skins?*`, (route) => route.fulfill({ json: [] }));
  await page.route(`${authOrigin}/rest/v1/wpoint_ledger?*`, (route) => route.fulfill({ json: [] }));
  await page.route(`${authOrigin}/rest/v1/user_items?*`, (route) => route.fulfill({ json: [] }));
  const later = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
  await page.route(`${authOrigin}/rest/v1/rpc/get_shop`, (route) => route.fulfill({ json: {
    now: new Date().toISOString(), discount: 0.2, chests: [], singles: [], singlesEndAt: later(5), bundlesEndAt: later(50),
    bundles: [{
      slot: 0, skinId: 'horrorfic-chess', rarity: 'legendary', endsAt: later(50), fullPrice: 15000, price: 12000, missing: 4,
      parts: ['background', 'board', 'pieces', 'frame'].map((part) => ({ id: `horrorfic-chess:${part}`, part, price: 3750, owned: false })),
    }],
  } }));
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

async function expectVisibleIdlePulse(page: Page, idle: Locator) {
  async function shot(frame: number) {
    await idle.evaluate(async (element, position) => {
      const axes = element.getAnimations().filter((item) =>
        item instanceof CSSAnimation && /^wc-horror-strip-[xy]$/.test(item.animationName));
      if (axes.length !== 2) throw new Error('Horrorfic idle atlas is not animating on both axes');
      for (const animation of axes) {
        animation.pause();
        await animation.ready;
        // 20 columns × 6 rows, 40 ms per frame. Account for the staggered start of each piece.
        animation.currentTime = 4800 + animation.effect!.getTiming().delay + (position + 0.5) * 40;
      }
    }, frame);
    return (await idle.screenshot({ animations: 'allow', scale: 'css' })).toString('base64');
  }
  await expect(idle).toHaveAttribute('data-ready', 'true');
  const low = await shot(0);
  const peak = await shot(40);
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
  expect(fraction).toBeGreaterThan(0.01);
}

test('starts a Legendary trial with no Wpoint and restores the equipped skin', async ({ page }) => {
  await trial(page, []);
  await expect(page.locator('[data-square=e2] img[src$="/wz.png"]')).toHaveCount(1);
  await expect(page.locator('[data-square=d2] img[src$="/wp.png"]')).toHaveCount(1);
  await expect(page.locator('.wc-horror-frame')).toBeVisible();
  await expect.poll(() => page.locator('.wche-perimeter').evaluate((node: HTMLCanvasElement) =>
    node.getContext('2d')!.getImageData(0, 0, node.width, node.height).data.some((v, i) => i % 4 === 3 && v !== 0),
  )).toBe(true);
  await page.locator('[data-square="e2"]').click();
  await page.locator('[data-square="e4"]').click();
  await expect(page.locator('[data-square=e4] img[src$="/wz.png"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Dừng dùng thử' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'default');
});

async function equip(page: Page) {
  // The profile sync also runs after mount, so a local skin override alone would be racy.
  await page.route(`${authOrigin}/rest/v1/profiles?*`, (route) => route.fulfill({ json: [
    { display_name: 'Test Player', rating: 1200, equipped_skin: 'horrorfic-chess' },
  ] }));
  await page.evaluate(() => localStorage.setItem('wc-skin', 'horrorfic-chess'));
}

async function classic(page: Page, moves: string[], settings = {}) {
  await equip(page);
  await page.evaluate(({ list, prefs }) => {
    localStorage.setItem('wc-settings', JSON.stringify(prefs));
    localStorage.setItem('co-vua:van-chung-may', JSON.stringify(list));
  }, { list: moves, prefs: settings });
  await page.goto('/local');
  await expect(page.locator('.wcc-board-motion[data-horrorfic]')).toBeVisible();
}

async function weird(page: Page, notation: string[] = []) {
  await page.evaluate((sequence) => {
    const white = {
      c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'],
      e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'],
    };
    const black = {
      c7: ['boom'], g7: ['zombie'], e7: ['bash'], f7: ['break'],
      e8: ['quick'], d8: ['shield'], a8: ['castle'], b8: ['jump'],
    };
    const moves = sequence.map((move) => ({ from: move.slice(0, 2), to: move.slice(2) }));
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ v: 2, white, black, moves }));
  }, notation);
  // Keep the trial active through the normal menu navigation.
  await page.locator('a[href="/menu"]').first().click();
  await page.locator('a[href="/weird"]').first().click();
  await expect(page.locator('.wcb-frame[data-horrorfic]')).toBeVisible();
}

const cell = (page: Page, square: string) =>
  page.locator(`[data-square="${square}"], .wcb [data-sq="${square}"]`);

async function play(page: Page, from: string, to: string) {
  await cell(page, from).click();
  await cell(page, to).click();
}

async function expectShot(page: Page, to: string, kind: 'move' | 'capture' | 'promote', sprite: string, target?: string) {
  const shot = cell(page, to).locator(`.wc-horror-piece-event[data-event="${kind}"][data-sprite="${sprite}"]`);
  await expect(shot).toBeVisible();
  await expect(page.locator('.wc-horror-piece-event')).toHaveCount(1);
  await expect(shot).toHaveCSS('pointer-events', 'none');
  if (target) await expect(shot).toHaveAttribute('data-target', target);
  const file = target ? `promote-${target}-body-${sprite[1]}` : kind === 'move' ? `move-${sprite}-rider` : `capture-${sprite}`;
  const strips = shot.locator('.wc-horror-strip');
  await expect.poll(() => strips.evaluateAll((items) =>
    items.map((item) => getComputedStyle(item).backgroundImage).join(' ')),
  ).toContain(`/fx/approved/${file}.png`);
}

test('plays Basic idle atlases and chooses the actual attacker for consecutive captures on d5', async ({ page }) => {
  await trial(page, []);
  for (const [square, sprite] of [['g1', 'wn'], ['c1', 'wb'], ['b8', 'bn'], ['f8', 'bb']]) {
    const idle = cell(page, square).locator(`.wc-horror-idle-v2[data-sprite="${sprite}"]`);
    await expect(idle).toBeVisible();
    await expect(idle).toHaveCSS('background-image', new RegExp(`idle-${sprite}-sheet\\.png`));
    await expectVisibleIdlePulse(page, idle);
  }
  await play(page, 'e2', 'e4');
  await expectShot(page, 'e4', 'move', 'wz');
  await play(page, 'd7', 'd5');
  await expectShot(page, 'd5', 'move', 'bp');
  await play(page, 'e4', 'd5');
  await expectShot(page, 'd5', 'capture', 'wz');
  await play(page, 'd8', 'd5');
  await expectShot(page, 'd5', 'capture', 'bq');
  await expect(page.locator('.wc-horror-piece-event')).toHaveCount(0);
  await expect(cell(page, 'd5').locator('.wc-horror-idle-v2[data-sprite=bq]')).toBeVisible();
});

test('uses one Horrorfic effect per Weird move and keeps the zombie face across files at 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await trial(page, []);
  await weird(page);
  await expect(page.locator('.wche-perimeter')).toHaveCount(0);
  await expectVisibleIdlePulse(page, cell(page, 'b1').locator('.wc-horror-idle-v2'));
  await expectVisibleIdlePulse(page, cell(page, 'c8').locator('.wc-horror-idle-v2'));
  await play(page, 'e2', 'e4');
  await expectShot(page, 'e4', 'move', 'wz');
  await play(page, 'd7', 'd5');
  await play(page, 'e4', 'd5');
  await expectShot(page, 'd5', 'capture', 'wz');
  await expect(page.locator('.wc-horror-piece-event')).toHaveCount(0);
  await expect(cell(page, 'd5').locator('.wc-horror-idle-v2[data-sprite=wz]')).toBeVisible();
});

test('promotes both pawn faces to the chosen pieces without a second capture effect', async ({ page }) => {
  await classic(page, ['a4', 'h5', 'a5', 'h4', 'a6', 'h3', 'axb7', 'hxg2']);
  await play(page, 'b7', 'a8');
  await page.getByRole('button', { name: 'Mã', exact: true }).click();
  await expectShot(page, 'a8', 'promote', 'wp', 'wn');
  await play(page, 'g2', 'h1');
  await page.getByRole('button', { name: 'Hậu', exact: true }).click();
  await expectShot(page, 'h1', 'promote', 'bz', 'bq');
  await expect(page.locator('.wc-horror-piece-event')).toHaveCount(0);
  await expect(cell(page, 'a8').locator('.wc-horror-idle-v2[data-sprite=wn]')).toBeVisible();
  await expect(cell(page, 'h1').locator('.wc-horror-idle-v2[data-sprite=bq]')).toBeVisible();
});

test('Weird promotes with the selected rook art rather than a default queen', async ({ page }) => {
  await trial(page, []);
  await weird(page, ['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2']);
  await play(page, 'b7', 'a8');
  await page.getByRole('button', { name: 'Xe', exact: true }).click();
  await expectShot(page, 'a8', 'promote', 'wp', 'wr');
  await expect(page.locator('.wc-horror-piece-event')).toHaveCount(0);
  await expect(cell(page, 'a8').locator('.wc-horror-idle-v2[data-sprite=wr]')).toBeVisible();
});

test('a live mate transitions to held art, preserves the winner after flipping and resets on a new game', async ({ page }) => {
  await classic(page, ['f3', 'e5', 'g4']);
  const result = page.locator('.wc-horror-outcome');
  await expect(result).toHaveCount(0);
  await play(page, 'd8', 'h4');
  await expect(result).toHaveAttribute('data-phase', 'opening');
  await expect(result).toHaveAttribute('data-outcome', 'lose');
  await expect(result).toHaveAttribute('data-square-anchor', 'e1');
  await expect(result).toHaveAttribute('data-winner', 'b');
  await expect(result).toHaveAttribute('data-phase', 'hold');
  await expect(result.locator('.wc-horror-result-idle')).toBeVisible();
  await expect(result).toHaveAttribute('data-king-replaced', 'true');
  await expect(cell(page, 'e1').locator('img[src$="/wk.png"]')).toBeHidden();
  await expect(cell(page, 'e8').locator('img[src$="/bk.png"]')).toBeVisible();
  await expect(result).toHaveCSS('pointer-events', 'none');
  await expect(page.locator('.wche-scene-accent')).toBeVisible();
  await page.getByRole('button', { name: 'Xoay bàn' }).click();
  await expect(result).toHaveAttribute('data-outcome', 'win');
  await expect(result).toHaveAttribute('data-square-anchor', 'e8');
  await expect(result).toHaveAttribute('data-winner', 'b');
  await expect(result).toHaveAttribute('data-phase', 'hold');
  await expect(result).toHaveAttribute('data-king-replaced', 'true');
  await expect(cell(page, 'e8').locator('img[src$="/bk.png"]')).toBeHidden();
  await expect(cell(page, 'e1').locator('img[src$="/wk.png"]')).toBeVisible();
  await page.getByRole('button', { name: 'Ván mới' }).click();
  await expect(result).toHaveCount(0);
  await expect(page.locator('.wche-scene-accent')).toHaveCount(0);
  await expect(cell(page, 'e1').locator('.wc-horror-idle-v2[data-sprite=wk]')).toBeVisible();
});

test('threefold repetition holds a single draw and reopening the board skips the opening', async ({ page }) => {
  await classic(page, ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1']);
  await play(page, 'f6', 'g8');
  const draw = page.locator('.wc-horror-outcome[data-outcome=draw]');
  await expect(draw).toHaveAttribute('data-phase', 'opening');
  await expect(draw).toHaveAttribute('data-phase', 'hold');
  await expect(page.locator('.wc-horror-outcome-under[data-outcome=draw] .wc-horror-result-idle')).toBeVisible();
  await page.reload();
  await expect(draw).toBeVisible();
  expect(await draw.getAttribute('data-phase')).toBe('hold');
  await expect(page.locator('.wc-horror-piece-event')).toHaveCount(0);
});

test('reduced motion shows a still result, while effects off leaves the final position unobstructed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await classic(page, ['f3', 'e5', 'g4'], { motion: 'reduce' });
  await expect(cell(page, 'g1').locator('.wc-horror-idle-v2')).toBeHidden();
  await expect(cell(page, 'g1').locator('img[src$="/wn.png"]')).toBeVisible();
  await play(page, 'd8', 'h4');
  const result = page.locator('.wc-horror-outcome');
  await expect(result).toBeVisible();
  expect(await result.getAttribute('data-phase')).toBe('hold');
  await expect(result.locator('.wc-horror-terminal').first()).toBeVisible();
  await expect(result.locator('.wc-horror-result-idle')).toHaveCount(0);
  await expect(page.locator('.wche-scene-accent, .wche-floor, .wche-perimeter')).toHaveCount(0);
  await expect(page.locator('.wc-horror-piece-event')).toHaveCount(0);
  await classic(page, ['f3', 'e5', 'g4'], { moveEffects: false });
  await play(page, 'd8', 'h4');
  await expect(page.locator('.wcc-status[data-tone=over]')).toBeVisible();
  await expect(result).toHaveCount(0);
  await expect(page.locator('.wc-horror-piece-event')).toHaveCount(0);
  await expect(cell(page, 'h4').locator('img[src$="/bq.png"]')).toBeVisible();
  await expect(cell(page, 'e1').locator('img[src$="/wk.png"]')).toBeVisible();
});

test('Weird keeps the live result on the losing king and does not replay it on reload', async ({ page }) => {
  await trial(page, []);
  await weird(page, ['f2f3', 'e7e5', 'g2g4']);
  await play(page, 'd8', 'h4');
  const result = page.locator('.wc-horror-outcome[data-outcome=lose]');
  await expect(result).toHaveAttribute('data-phase', 'opening');
  await expect(result).toHaveAttribute('data-square-anchor', 'e1');
  await expect(result).toHaveAttribute('data-winner', 'b');
  await expect(result).toHaveAttribute('data-phase', 'hold');
  await expect(result.locator('.wc-horror-result-idle')).toBeVisible();
  await expect(result).toHaveAttribute('data-king-replaced', 'true');
  await expect(cell(page, 'e1').locator('img[src$="/wk.png"]')).toBeHidden();
  await expect(cell(page, 'e8').locator('img[src$="/bk.png"]')).toBeVisible();
  await equip(page);
  await page.reload();
  await expect(result).toBeVisible();
  expect(await result.getAttribute('data-phase')).toBe('hold');
  await expect(page.locator('.wc-horror-piece-event')).toHaveCount(0);
});

test('Basic review restores real pieces in older positions and returns to the hold without replay', async ({ page }) => {
  await classic(page, ['f3', 'e5', 'g4', 'Qh4#']);
  const result = page.locator('.wc-horror-outcome');
  await expect(result).toHaveAttribute('data-phase', 'hold');
  await page.getByRole('button', { name: 'Phân tích ván', exact: true }).click();
  await page.getByRole('button', { name: 'Xem lại', exact: true }).click();
  await expect(cell(page, 'e1').locator('img[src$="/wk.png"]')).toBeVisible();
  await expect(page.locator('.wc-horror-result-marker[data-winner=b]')).toBeVisible();
  await expect(result).toHaveCount(0);
  await page.getByRole('button', { name: 'Đến cuối' }).click();
  await expect(result).toBeVisible();
  expect(await result.getAttribute('data-phase')).toBe('hold');
  await expect(page.locator('.wc-horror-piece-event, .wc-horror-result-idle')).toHaveCount(0);
  await page.getByRole('button', { name: '← Về ván cờ' }).click();
  await expect(result.locator('.wc-horror-result-idle')).toBeVisible();
  await expect(result).toHaveAttribute('data-phase', 'hold');
});
