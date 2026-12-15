import { expect, test, type Page } from '@playwright/test';
import { authOrigin, signInTestProfile } from './auth';

const BOT = 'co-vua:van-voi-may';
const LOCAL = 'co-vua:van-chung-may';
const WEIRD = 'co-vua:weird-chung-may';
const idle = '.wc-mn-idle-item';
const trail = 'canvas.wc-min-trail';
const approvedIdle = '/art/skins/minimalist/fx/approved-idle/';
const enemies: Record<string, string> = {
  e2: 'wp', b1: 'wn', c1: 'wb', a1: 'wr', d1: 'wq', e1: 'wk',
  e7: 'bp', b8: 'bn', c8: 'bb', a8: 'br', d8: 'bq', e8: 'bk',
};

type Options = { moves?: string[]; you?: 'w' | 'b'; fen?: string; motion?: 'reduce' | 'full'; moveEffects?: boolean };

async function boot(page: Page, path: '/bot' | '/local' | '/weird', options: Options = {}) {
  await page.goto('/');
  await signInTestProfile(page);
  await page.route(`${authOrigin}/rest/v1/profiles?*`, r => r.fulfill({ json: [
    { display_name: 'Fixture', rating: 1200, equipped_skin: 'minimalist' },
  ] }));
  await page.evaluate(({ path, options, botKey, localKey, weirdKey }) => {
    localStorage.setItem('wc-skin', 'minimalist');
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc-theme', 'dark');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc-settings', JSON.stringify({ motion: options.motion ?? 'full', moveEffects: options.moveEffects ?? true }));
    const moves = options.moves ?? [];
    const white = { c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'], e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'] };
    const black = { c7: ['boom'], g7: ['zombie'], e7: ['bash'], f7: ['break'], e8: ['quick'], d8: ['shield'], a8: ['castle'], b8: ['jump'] };
    const weird = { v: 2, white, black, moves: moves.map((m) => ({ from: m.slice(0, 2), to: m.slice(2) })) };
    const bot = { level: 'elo400', you: options.you ?? 'w', moves, fen: options.fen };
    const [key, value] = path === '/bot' ? [botKey, bot] : path === '/local' ? [localKey, moves] : [weirdKey, weird];
    localStorage.setItem(key, JSON.stringify(value));
  }, { path, options, botKey: BOT, localKey: LOCAL, weirdKey: WEIRD });
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'minimalist');
  if (path === '/bot') await expect(page.locator('.wcc-status')).toHaveText('Đến lượt bạn', { timeout: 35_000 });
  await expect(square(page, 'e1')).toBeVisible();
  // #81 deliberately reads exactly 64 reserved cell markers to map pointer geometry.
  if (path !== '/weird') await expect(page.locator('.wcc-board-motion [data-square]')).toHaveCount(64);
}

function square(page: Page, sq: string) {
  return page.locator(`.wcc-board-motion [data-square="${sq}"], .wcb [data-sq="${sq}"]`);
}

function pieceIdle(page: Page, sq: string, piece: string) {
  return page.locator(`${idle}[data-idle-square="${sq}"][data-sprite="${piece}"]`);
}

async function center(page: Page, sq: string) {
  const b = await square(page, sq).boundingBox();
  if (!b) throw new Error(`missing square ${sq}`);
  return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
}

async function flushPointer(page: Page, sq: string) {
  const to = await center(page, sq);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', buttons: 0, clickCount: 1, ...to });
  await cdp.detach();
}

function trackAssetErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', entry => {
    if (entry.type() === 'error' && !entry.location().url.startsWith(authOrigin) &&
      /minimalist|canvas|ImageData|Texture/i.test(entry.text() + entry.location().url)) {
      errors.push(entry.text());
    }
  });
  page.on('response', r => {
    if (/\/art\/skins\/minimalist\/(?:pieces|fx)\//.test(r.url()) && r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  return errors;
}

test('Basic /bot: approved idle loads for all twelve pieces; both rook circuits keep their matte and faction palette', async ({ page }) => {
  const errors = trackAssetErrors(page);
  await boot(page, '/bot');
  for (const [sq, piece] of Object.entries(enemies)) {
    const fx = pieceIdle(page, sq, piece);
    await expect(fx).toBeVisible();
    await expect(fx).toHaveAttribute('data-ready', 'true');
    await expect(fx).toHaveCSS('background-image', new RegExp(`minimalist/fx/approved-idle/idle-${piece}-sheet\.png`));
    await expect(fx).toHaveCSS('animation-play-state', /running/);
    await expect(square(page, sq).locator(`img[src$="/${piece}.png"]`)).toBeHidden();
  }
  const rooks = await page.evaluate(async ({ sprites, dir }) => {
    async function data(src: string) {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      return ctx;
    }
    return Promise.all(sprites.map(async code => {
      const item = document.querySelector<HTMLElement>(`.wc-mn-idle-item[data-sprite="${code}"]`)!;
      const url = getComputedStyle(item).backgroundImage.match(/url\("?(.*?)"?\)/)?.[1];
      if (!url?.endsWith(`${dir}idle-${code}-sheet.png`)) throw new Error('Wrong rook atlas');
      const atlas = await data(url);
      if (atlas.canvas.width !== 1440 || atlas.canvas.height !== 768) throw new Error('Wrong atlas dimensions');
      // Frame zero is the original game PNG resampled to the authored 96-pixel grid.
      const base = atlas.getImageData(0, 0, 96, 96).data;
      let matteViolations = 0; let floorViolations = 0; let signal = 0; let opposite = 0;
      for (let i = 0; i < 120; i++) {
        const frame = atlas.getImageData((i % 15) * 96, Math.floor(i / 15) * 96, 96, 96).data;
        let right = 0, wrong = 0;
        for (let j = 0; j < frame.length; j += 4) {
          if (frame[j + 3] !== base[j + 3]) matteViolations++;
          const [r, g, b] = [frame[j], frame[j + 1], frame[j + 2]];
          const delta = Math.max(Math.abs(r - base[j]), Math.abs(g - base[j + 1]), Math.abs(b - base[j + 2]));
          if (Math.floor(j / 4 / 96) >= 70 && delta > 0) floorViolations++;
          if (delta <= 16) continue;
          const gold = r >= 187 && g >= 131 && r - b >= 35 && g - b >= 22;
          const blue = b >= 156 && g >= 151 && b - r >= 32 && g - r >= 17;
          if (code[0] === 'w' ? gold : blue) right++;
          if (code[0] === 'w' ? blue : gold) wrong++;
        }
        signal = Math.max(signal, right);
        opposite = Math.max(opposite, wrong);
      }
      return { code, signal, opposite, matteViolations, floorViolations };
    }));
  }, { sprites: ['wr', 'br'], dir: approvedIdle });
  for (const [sq, code] of [['a1', 'wr'], ['a8', 'br']]) {
    const item = pieceIdle(page, sq, code);
    const initial = await item.screenshot({ animations: 'allow', scale: 'css' });
    await expect.poll(async () => !(await item.screenshot({ animations: 'allow', scale: 'css' })).equals(initial),
      { intervals: [150, 220, 330, 420, 600], timeout: 5600 }).toBe(true);
  }
  for (const row of rooks) {
    expect(row.signal).toBeGreaterThan(15);
    expect(row.opposite).toBe(0);
    expect(row.matteViolations).toBe(0);
    expect(row.floorViolations).toBe(0);
  }
  expect(errors).toEqual([]);
});

test('Basic /bot 360px: flipped Black rook makes a six-square move and leaves a painted trailing wake', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  const errors = trackAssetErrors(page);
  await boot(page, '/bot', { fen: '4k2r/4p3/8/8/8/8/P7/4K3 b - - 0 1', you: 'b' });
  await expect(page.locator('.wcc-board-motion')).toHaveAttribute('data-orientation', 'black');
  await expect(pieceIdle(page, 'h8', 'br')).toBeVisible();
  await expect(pieceIdle(page, 'e1', 'wk')).toBeVisible();
  await square(page, 'h8').click();
  const proof = await catchWake(page);
  await square(page, 'h2').click();
  const result = await proof();
  expect(result.maxAlphaPixels).toBeGreaterThan(28);
  expect(result.frames).toBeGreaterThan(2);
  expect(result.at).toContain('moving:br:h8:h2');
  expect(result.at).toContain('settle:br:h8:h2');
  expect(result.at).not.toContain('moving:wr:h8:h2');
  await expect.poll(() => page.evaluate(k => JSON.parse(localStorage.getItem(k)!).moves[0], BOT)).toBe('Rh2');
  await expect(pieceIdle(page, 'h2', 'br')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Basic /bot: a one-square mouse drop pauses heavy ambience, renders a short trail, then clears', async ({ page }) => {
  await boot(page, '/bot');
  const errors = trackAssetErrors(page);
  const from = await center(page, 'e2');
  const to = await center(page, 'e3');
  const scene = page.locator('.wca-min');
  const state = () => scene.evaluate(el => el.getAnimations({ subtree: true }).map(v => v.playState));
  await expect.poll(async () => (await state()).filter(s => s === 'running').length).toBeGreaterThan(0);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y);
  await expect(page.locator('body')).toHaveAttribute('data-basic-mouse-drag', '');
  await expect(page.locator('.wcc-pointer-ghost')).toHaveCount(1);
  await expect(square(page, 'e3')).toHaveAttribute('data-mouse-over', '');
  await expect.poll(async () => (await state()).filter(s => s === 'running').length).toBe(0);
  const proof = await catchWake(page);
  await flushPointer(page, 'e3');
  const result = await proof();
  expect(result.maxAlphaPixels).toBeGreaterThan(15);
  expect(result.at).toContain('settle:wp:e2:e3');
  expect(result.at).not.toContain('moving:wp:e2:e3');
  await expect(page.locator('.wcc-pointer-ghost, body[data-basic-mouse-drag]')).toHaveCount(0);
  await expect.poll(async () => (await state()).filter(s => s === 'running').length).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(k => JSON.parse(localStorage.getItem(k)!).moves[0], BOT)).toBe('e3');
  await expect(pieceIdle(page, 'e3', 'wp')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Weird at 360px: a cancelled drag has no move or trail; a real quiet drop has exactly one wake', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const errors = trackAssetErrors(page);
  await boot(page, '/weird');
  await expect(pieceIdle(page, 'e2', 'wp')).toBeVisible();
  const from = await center(page, 'e2');
  const to = await center(page, 'e4');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y);
  await expect(page.locator('body')).toHaveAttribute('data-weird-piece-drag', '');
  await expect(page.locator('.wcb-ghost')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(page.locator('.wcb-ghost, body[data-weird-piece-drag]')).toHaveCount(0);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).moves, WEIRD)).toEqual([]);

  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const proof = await catchWake(page);
  await flushPointer(page, 'e4');
  const result = await proof();
  expect(result.maxAlphaPixels).toBeGreaterThan(15);
  expect(result.maxCanvases).toBe(1);
  expect(result.at).toContain('settle:wp:e2:e4');
  expect(result.at).not.toContain('moving:wp:e2:e4');
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).moves[0], WEIRD)).toEqual({ from: 'e2', to: 'e4' });
  await expect(pieceIdle(page, 'e4', 'wp')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Basic human capture retains the approved capture art and does not start a body trail', async ({ page }) => {
  await boot(page, '/local', { moves: ['e4', 'd5'] });
  await square(page, 'e4').click();
  const proof = await catchWake(page);
  await square(page, 'd5').click();
  const capture = square(page, 'd5').locator('.wc-fx[data-fx=capture][data-skin=minimalist]');
  await expect(capture).toBeVisible();
  await expect(capture).toHaveCSS('background-image', /capture-slash\.png/);
  expect((await proof()).maxAlphaPixels).toBe(0);
  await expect(pieceIdle(page, 'd5', 'wp')).toBeVisible();
});

test('Effects off or reduced motion preserves legal input and the untouched static sprites', async ({ page }) => {
  for (const [path, options] of [['/local', { motion: 'reduce' }], ['/weird', { moveEffects: false }]] as const) {
    await boot(page, path, options);
    await expect(page.locator(`${idle}:visible`)).toHaveCount(0);
    await expect(square(page, 'e2').locator('img[src$="/wp.png"]')).toBeVisible();
    await square(page, 'e2').click();
    const proof = await catchWake(page);
    await square(page, 'e4').click();
    expect((await proof()).maxAlphaPixels).toBe(0);
    await expect(square(page, 'e4').locator('img[src$="/wp.png"]')).toBeVisible();
  }
});

type Wake = { frames: number; maxAlphaPixels: number; maxCanvases: number; at: string[] };
async function catchWake(page: Page): Promise<() => Promise<Wake>> {
  await page.evaluate((selector) => {
    const state = { frames: 0, maxAlphaPixels: 0, maxCanvases: 0, at: [] as string[], done: false };
    const root = window as Window & { __miniWake?: typeof state };
    root.__miniWake = state;
    const start = performance.now();
    function frame(now: number) {
      const nodes = document.querySelectorAll<HTMLCanvasElement>(`${selector}[data-phase]`);
      state.maxCanvases = Math.max(state.maxCanvases, nodes.length);
      for (const canvas of nodes) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx || canvas.width <= 0 || canvas.height <= 0) continue;
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let n = 0;
        for (let k = 3; k < data.length; k += 4) if (data[k] >= 20) n++;
        state.maxAlphaPixels = Math.max(state.maxAlphaPixels, n);
        if (n > 0) {
          state.frames++;
          const { phase, sprite, from, to } = canvas.dataset;
          const route = [phase, sprite, from, to].join(':');
          if (!state.at.includes(route)) state.at.push(route);
        }
      }
      if (now - start < 850) requestAnimationFrame(frame);
      else state.done = true;
    }
    requestAnimationFrame(frame);
  }, trail);
  return async () => {
    await page.waitForFunction(() => (window as Window & { __miniWake?: { done: boolean } }).__miniWake?.done);
    return page.evaluate(() => (window as Window & { __miniWake?: Wake }).__miniWake!);
  };
}
