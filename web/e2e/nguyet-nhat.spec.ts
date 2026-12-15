import { expect, test, type Locator, type Page } from '@playwright/test';
import { authOrigin, signInTestProfile } from './auth';

const skin = 'sun-moon-goddess';
const art = '/art/skins/sun-moon-goddess/fx/approved/';
const promotions = ['a4', 'h5', 'a5', 'h4', 'a6', 'h3', 'axb7', 'hxg2'];
const weirdPromotions = ['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2'];

type Options = { theme?: 'dark' | 'light'; motion?: 'full' | 'reduce'; moveEffects?: boolean; skin?: string };

async function boot(page: Page, path: '/local' | '/weird', moves: string[], settings: Options = {}) {
  await page.goto('/');
  await signInTestProfile(page);
  const active = settings.skin ?? skin;
  await page.route(`${authOrigin}/rest/v1/profiles?*`, (route) => route.fulfill({ json: [
    { display_name: 'Test Player', rating: 1200, equipped_skin: active },
  ] }));
  await page.evaluate(({ moves: sequence, path: route, active: chosenSkin, settings: config }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc-skin', chosenSkin);
    localStorage.setItem('wc-theme', config.theme ?? 'light');
    localStorage.setItem('wc-settings', JSON.stringify({ motion: config.motion ?? 'full', moveEffects: config.moveEffects ?? true }));
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem('wc:tour:weird-match', '1');
    const white = { c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'], e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'] };
    const black = { c7: ['boom'], g7: ['zombie'], e7: ['bash'], f7: ['break'], e8: ['quick'], d8: ['shield'], a8: ['castle'], b8: ['jump'] };
    const weird = { v: 2, white, black, moves: sequence.map((move) => ({ from: move.slice(0, 2), to: move.slice(2) })) };
    localStorage.setItem(route === '/local' ? 'co-vua:van-chung-may' : 'co-vua:weird-chung-may', JSON.stringify(route === '/local' ? sequence : weird));
  }, { moves, path, active, settings });
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-skin', active);
  await expect(cell(page, 'e1')).toBeVisible();
}

function cell(page: Page, square: string) {
  return page.locator(`[data-square="${square}"], .wcb [data-sq="${square}"]`);
}

async function play(page: Page, from: string, to: string) {
  await cell(page, from).click();
  await cell(page, to).click();
}

function idle(page: Page, square: string, sprite: string) {
  return cell(page, square).locator(`.wc-nguyet-idle[data-sprite="${sprite}"]`);
}

async function assertAssets(event: Locator, files: readonly string[]) {
  const current = await event.evaluate((el) => Array.from(el.querySelectorAll('*'), (node) => {
    const style = getComputedStyle(node);
    return [node.getAttribute('data-layer'), style.backgroundImage, style.getPropertyValue('--wcn-sheet'), node.getAttribute('src')].join(' ');
  }).join('\n'));
  for (const file of files) expect(current).toContain(`${art}${file}.png`);
}

async function assertIdleRaster(page: Page, square: string, sprite: string) {
  const effect = idle(page, square, sprite);
  await expect(effect).toBeVisible();
  await expect(effect).toHaveCSS('background-image', new RegExp(`idle-${sprite}-sheet\\.png`));

  async function sample(frame: number) {
    await effect.evaluate(async (node, index) => {
      const axes = node.getAnimations().filter((a): a is CSSAnimation => a instanceof CSSAnimation);
      if (axes.length !== 2) throw new Error('Expected both axes of the 20×6 idle atlas');
      await Promise.all(axes.map(async (animation) => {
        animation.pause();
        await animation.ready;
        animation.currentTime = 4800 + animation.effect!.getTiming().delay + (index + 0.5) * 40;
      }));
    }, frame);
    return (await effect.screenshot({ animations: 'allow', scale: 'css' })).toString('base64');
  }

  const low = await sample(0);
  const peak = await sample(48);
  const changed = await page.evaluate(async ([before, after]) => {
    async function rgba(data: string) {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    }
    const [a, b] = await Promise.all([rgba(before), rgba(after)]);
    let n = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) >= 24) n++;
    }
    return n / (a.length / 4);
  }, [low, peak]);
  expect(changed).toBeGreaterThan(0.006);
  await effect.evaluate((el) => el.getAnimations().forEach((a) => a.play()));
}

async function assertEvent(page: Page, square: string, event: 'move' | 'capture' | 'promote', attacker: string, target?: string) {
  const hit = cell(page, square).locator(`.wc-nguyet-event[data-event="${event}"][data-sprite="${attacker}"]`);
  await expect(hit).toBeVisible();
  await expect(page.locator('.wc-nguyet-event')).toHaveCount(1);
  await expect(hit).toHaveCSS('pointer-events', 'none');
  if (target) {
    await expect(hit).toHaveAttribute('data-target', target);
    await assertAssets(hit, [`promote-${target}-under`, `promote-${target}-body`, `promote-${target}-over`]);
  } else if (event === 'capture') {
    await assertAssets(hit, [`capture-${attacker}-under`, `capture-${attacker}-over`]);
  } else {
    await assertAssets(hit, [`quiet-${attacker}-rider`, `quiet-${attacker}-arrival`]);
  }
  // Old theme-specific and generic one-shots must not run beneath this one.
  const duplicate = cell(page, square).locator('.wc-fx:is([data-fx="move"],[data-fx="capture"],[data-fx="promote"]):visible');
  await expect(duplicate).toHaveCount(0);
  return hit;
}

test('Basic: idle is visibly animated, and day/night plus board flip do not change faction layers', async ({ page }) => {
  await boot(page, '/local', []);
  await assertIdleRaster(page, 'd1', 'wq');
  await assertIdleRaster(page, 'd8', 'bq');
  const initial = await cell(page, 'e1').boundingBox();
  await page.getByRole('button', { name: 'Chuyển sang giao diện tối' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const decor = await page.locator('html').evaluate((el) => getComputedStyle(el).getPropertyValue('--page-decor'));
  expect(decor).toContain('bg-scene-night.png');
  await expect(idle(page, 'e1', 'wk')).toBeVisible();
  await expect(idle(page, 'e8', 'bk')).toBeVisible();
  await page.getByRole('button', { name: 'Xoay bàn' }).click();
  await expect(page.locator('.wcc-board-motion')).toHaveAttribute('data-orientation', 'black');
  expect((await cell(page, 'e1').boundingBox())!.y).toBeLessThan(initial!.y);
  await expect(idle(page, 'e1', 'wk')).toBeVisible();
  await expect(idle(page, 'e8', 'bk')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await play(page, 'e2', 'e4');
  await assertEvent(page, 'e4', 'move', 'wp');
  await expect(cell(page, 'e2').locator('.wc-nguyet-origin[data-sprite=wp]')).toBeVisible();
  await play(page, 'd7', 'd5');
  await assertEvent(page, 'd5', 'move', 'bp');
  await play(page, 'e4', 'd5');
  await assertEvent(page, 'd5', 'capture', 'wp');
  await play(page, 'd8', 'd5');
  await assertEvent(page, 'd5', 'capture', 'bq');
  await expect(page.locator('.wc-nguyet-event, .wc-nguyet-origin')).toHaveCount(0);
  await expect(idle(page, 'd5', 'bq')).toBeVisible();
});

test('Weird at 360 px: dark pawn capture is dark art in a light UI and still permits input', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await boot(page, '/weird', []);
  await assertIdleRaster(page, 'g1', 'wn');
  await assertIdleRaster(page, 'b8', 'bn');
  await play(page, 'd2', 'd4');
  await assertEvent(page, 'd4', 'move', 'wp');
  await play(page, 'e7', 'e5');
  await assertEvent(page, 'e5', 'move', 'bp');
  await play(page, 'a2', 'a3');
  await play(page, 'e5', 'd4');
  await assertEvent(page, 'd4', 'capture', 'bp');
  await expect(page.locator('.wc-nguyet-event, .wc-nguyet-origin')).toHaveCount(0);
  await expect(idle(page, 'd4', 'bp')).toBeVisible();
});

test('Basic: pawn capture-promotions choose the actual Queen and black Bishop v2 layers', async ({ page }) => {
  await boot(page, '/local', promotions);
  await play(page, 'b7', 'a8');
  await page.getByRole('button', { name: 'Hậu', exact: true }).click();
  await assertEvent(page, 'a8', 'promote', 'wp', 'wq');
  await expect(cell(page, 'a8').locator('.wc-nguyet-event')).toHaveCount(0);
  await expect(idle(page, 'a8', 'wq')).toBeVisible();
  await play(page, 'g2', 'h1');
  await page.getByRole('button', { name: 'Tượng', exact: true }).click();
  await assertEvent(page, 'h1', 'promote', 'bp', 'bb');
  await expect(cell(page, 'h1').locator('.wc-nguyet-event')).toHaveCount(0);
  await expect(idle(page, 'h1', 'bb')).toBeVisible();
});

for (const [path, moves, option, target] of [
  ['/local', promotions, 'Mã', 'wn'],
  ['/local', promotions, 'Tượng', 'wb'],
  ['/weird', weirdPromotions, 'Xe', 'wr'],
] as const) {
  test(`${path}: legal promotion uses the ${option} atlas and finishes after its full delayed timeline`, async ({ page }) => {
    await boot(page, path, moves);
    await play(page, 'b7', 'a8');
    // Measure the real DOM lifetime from mount, independent of the time taken by Playwright's click.
    const timeline = page.evaluate(() => new Promise<{ duration: number; nearEnd: boolean }>((resolve, reject) => {
      const sel = '.wc-nguyet-event[data-event=promote]';
      let start: number | undefined;
      let nearEnd = false;
      const deadline = performance.now() + 5000;
      function sample(now: number) {
        const active = document.querySelector(sel);
        if (now > deadline) return reject(new Error('No completed promotion effect'));
        if (active) {
          start ??= now;
          if (now - start >= 1230) {
            const body = active.querySelector('[data-layer="body"]');
            const boardPiece = active.parentElement?.querySelector('.wc-nguyet-piece');
            if (body && boardPiece) {
              const reveal = getComputedStyle(body);
              nearEnd ||= reveal.visibility === 'visible' && reveal.backgroundPositionY === '100%' &&
                getComputedStyle(boardPiece).visibility === 'hidden';
            }
          }
        } else if (start !== undefined) {
          resolve({ duration: now - start, nearEnd });
          return;
        }
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }));
    await page.getByRole('button', { name: option, exact: true }).click();
    await assertEvent(page, 'a8', 'promote', 'wp', target);
    const lifetime = await timeline;
    expect(lifetime.nearEnd).toBe(true);
    expect(lifetime.duration).toBeGreaterThanOrEqual(1260);
    await expect(idle(page, 'a8', target)).toBeVisible();
  });
}

test('Basic and Weird: reduced motion and VFX off preserve the native capture sprite', async ({ page }) => {
  await boot(page, '/local', ['e4', 'd5'], { motion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
  await expect(cell(page, 'e4').locator('img[src$="/wp.png"]')).toBeVisible();
  await expect(page.locator('.wc-nguyet-idle:visible')).toHaveCount(0);
  await play(page, 'e4', 'd5');
  await expect(cell(page, 'd5').locator('img[src$="/wp.png"]')).toBeVisible();
  await expect(page.locator('.wc-nguyet-event, .wc-nguyet-origin, .wc-fx[data-fx=capture]:visible')).toHaveCount(0);

  await page.setViewportSize({ width: 360, height: 740 });
  await boot(page, '/weird', ['d2d4', 'e7e5', 'a2a3'], { moveEffects: false });
  await expect(page.locator('html')).toHaveAttribute('data-move-effects', 'off');
  await expect(cell(page, 'e5').locator('img[src$="/bp.png"]')).toBeVisible();
  await expect(page.locator('.wc-nguyet-idle:visible')).toHaveCount(0);
  await play(page, 'e5', 'd4');
  await expect(cell(page, 'd4').locator('img[src$="/bp.png"]')).toBeVisible();
  await expect(page.locator('.wc-nguyet-event, .wc-nguyet-origin, .wc-fx[data-fx=capture]:visible')).toHaveCount(0);
});

test('Horrorfic still plays its distinct capture and reaches the original held outcome', async ({ page }) => {
  await boot(page, '/local', ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6'], { skin: 'horrorfic-chess' });
  await play(page, 'h5', 'f7');
  await expect(cell(page, 'f7').locator('.wc-horror-piece-event[data-event=capture][data-sprite=wq]')).toBeVisible();
  await expect(page.locator('.wc-nguyet-event, .wc-nguyet-idle')).toHaveCount(0);
  const result = page.locator('.wc-horror-outcome[data-outcome=win]');
  await expect(result).toHaveAttribute('data-phase', 'opening');
  await expect(result).toHaveAttribute('data-phase', 'hold');
  await expect(result.locator('.wc-horror-result-idle')).toBeVisible();
});
