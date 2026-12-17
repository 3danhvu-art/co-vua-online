import { expect, test, type Page } from '@playwright/test';
import type { CardInput, WeirdAction } from 'shared';
import { DECKS, LOADOUTS } from '../src/weird/cards.test-utils';
import { signInTestProfile } from './auth';

const saveKey = 'co-vua:weird-chung-may';
const recruit = { card: 'reinforce', hand: 0, targets: ['d3'], piece: 'q' } as const satisfies CardInput;
const moves = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).moves as WeirdAction[], saveKey);
const square = (page: Page, name: string) => page.getByRole('gridcell').and(page.locator(`[data-sq="${name}"]`));
const record = (page: Page) => page.getByLabel('Các nước đã đi', { exact: true });
const shot = (page: Page) => page.locator('.wcb-vfx[data-card-shots]');

type Recorded = { slash: boolean; trail: boolean; landing: string[] };
async function observe(page: Page) {
  await page.addInitScript(() => {
    const state = {} as Record<string, Recorded>;
    Object.defineProperty(window, '__ghostRecordQA', { value: state });
    const read = () => {
      for (const square of document.querySelectorAll('.wcb [data-sq]')) {
        const name = square.getAttribute('data-sq')!;
        const item = state[name] ??= { slash: false, trail: false, landing: [] };
        if (square.querySelector('.wcb-piece:not(.ghost).slide')) item.slash = true;
        const effects = (square.getAttribute('data-fx') ?? '').trim();
        if (effects && !item.landing.includes(effects)) item.landing.push(effects);
      }
      if (document.querySelector('.wcb > .wc-min-trail:not([hidden])')) {
        for (const square of document.querySelectorAll('.wcb .last[data-sq]')) {
          const name = square.getAttribute('data-sq')!;
          const item = state[name] ??= { slash: false, trail: false, landing: [] };
          item.trail = true;
        }
      }
    };
    const observer = new MutationObserver(read);
    observer.observe(document, { childList: true, subtree: true, attributes: true,
      attributeFilter: ['class', 'hidden', 'data-fx'] });
  });
}
const getLanding = (page: Page, name: string) => page.evaluate((sq) =>
  (window as unknown as { __ghostRecordQA: Record<string, Recorded> }).__ghostRecordQA[sq] ?? null, name);

async function open(page: Page, actions: readonly WeirdAction[], skin = 'default', moveEffects = true, mode: 'weird' | 'weird-bot' = 'weird', motion: 'full' | 'reduce' = 'full') {
  await observe(page);
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate(({ game, key, skin, moveEffects, motion }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc-skin', skin);
    localStorage.setItem('wc-settings', JSON.stringify({ motion, moveEffects }));
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem(key, JSON.stringify(game));
  }, {
    game: { v: mode === 'weird-bot' ? 1 : 3, cardRules: 3, white: LOADOUTS.w, black: LOADOUTS.b, decks: DECKS,
      seed: 1, moves: actions, ...(mode === 'weird-bot' && { human: 'b', level: 'easy' }) },
    key: mode === 'weird-bot' ? 'co-vua:weird-may' : saveKey, skin, moveEffects, motion,
  });
  await page.goto(`/${mode}`);
  await expect(page.getByRole('gridcell')).toHaveCount(64);
}
async function ready(page: Page, side: 'Trắng' | 'Đen') {
  const button = page.getByRole('button', { name: `Tôi là ${side}, sẵn sàng`, exact: true });
  await expect(button).toBeVisible();
  await expect(page.getByRole('gridcell')).toHaveCount(0);
  // Discard the outgoing player's frames. Observe only what the next viewer sees.
  await page.evaluate(() => {
    const record = (window as unknown as { __ghostRecordQA: Record<string, Recorded> }).__ghostRecordQA;
    for (const k of Object.keys(record)) delete record[k];
  });
  await button.click();
  await expect(page.getByRole('gridcell')).toHaveCount(64);
}
async function chooseMove(page: Page, from: string, to: string, input: 'click' | 'touch' | 'mouse' = 'click') {
  if (input === 'click') {
    await square(page, from).click();
    await square(page, to).click();
    return;
  }
  const origin = (await square(page, from).boundingBox())!;
  const end = (await square(page, to).boundingBox())!;
  const x = origin.x + origin.width / 2, y = origin.y + origin.height / 2;
  const dx = end.x + end.width / 2 - x, dy = end.y + end.height / 2 - y;
  if (input === 'mouse') {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 10 });
    await expect(page.locator('body')).toHaveAttribute('data-weird-piece-drag', '');
    await expect(page.locator('img.wcb-ghost')).toHaveCount(1);
    await page.mouse.up();
    return;
  }
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 10; i++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{ x: x + dx * i / 10, y: y + dy * i / 10 }],
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await session.detach();
  }
}

for (const { skin, touch } of [{ skin: 'default', touch: false }, { skin: 'minimalist', touch: true }]) {
  // Keep the desktop parity case in PR smoke; touch remains in the full suite.
  test(`Trợ Quân: ${skin} bên kia thấy nước giả giống nước thật, kể cả hoạt ảnh`, { tag: touch ? [] : '@pr-smoke' }, async ({ browser, baseURL }) => {
    const config = { baseURL, ...(touch
      ? { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1440, height: 900 } }) };
    const real = await browser.newPage(config);
    const decoy = await browser.newPage(config);
    try {
      for (const page of [real, decoy]) {
        await open(page, page === real ? [] : [recruit], skin);
        await chooseMove(page, 'e2', 'e4', touch ? 'touch' : 'click');
        await ready(page, 'Đen');
        await expect(square(page, 'e2')).toHaveClass(/\blast\b/);
        await expect(square(page, 'e4')).toHaveClass(/\blast\b/);
        await expect(square(page, 'e2').locator('.wcb-piece')).toHaveCount(0);
        await expect(square(page, 'e4')).toHaveAccessibleName(/Tốt trắng/);
        await expect(square(page, 'e4').locator('.wcb-piece.ghost, .wcb-tag')).toHaveCount(0);
        await expect(record(page)).toContainText('e2-e4');
        await expect(record(page)).not.toContainText('Nước giả');
        await expect.poll(async () => !!(await getLanding(page, 'e4'))?.[touch ? 'trail' : 'slash']).toBe(true);
      }
      expect((await moves(real)).at(-1)).toEqual({ from: 'e2', to: 'e4' });
      expect((await moves(decoy)).at(-1)).toEqual({ ghost: { from: 'e2', to: 'e4' } });
      expect(await getLanding(decoy, 'e4')).toEqual(await getLanding(real, 'e4'));
      expect((await decoy.locator('.wcb-vfx').getAttribute('data-card-shots')) ?? '').not.toMatch(/ghostMove/);
    } finally {
      await real.close();
      await decoy.close();
    }
  });
}

test('Trợ Quân: chỉ phe chủ thấy Hậu, dấu chờ và vệt nước giả; đối thủ chỉ thấy Tốt', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, [recruit]);
  await expect(square(page, 'd3')).toHaveAccessibleName(/Hậu trắng.*Trợ Quân chờ 5/);
  // Inspect the browser's real owner-only interval before releasing the exact
  // scheduled handoff. CI load can outlast the original 440ms window.
  await observePrivateHold(page, true);
  await chooseMove(page, 'd3', 'd4');
  // Expected owner-only one-shot; the saved action is already durable before handoff.
  await expect.poll(async () => (await moves(page)).length).toBe(2);
  await expect(shot(page)).toHaveAttribute('data-card-shots', /card\.ghostMove/);
  await page.evaluate(() => {
    const qa=window as Window & { __releaseGhostHandoff?:()=>void };
    if(!qa.__releaseGhostHandoff)throw new Error('No native 440ms ghost handoff was scheduled');
    qa.__releaseGhostHandoff();
  });
  await ready(page, 'Đen');
  await expect(square(page, 'd3').locator('.wcb-piece')).toHaveCount(0);
  await expect(square(page, 'd4')).toHaveAccessibleName(/Tốt trắng/);
  await expect(square(page, 'd4')).not.toHaveAccessibleName(/Hậu|Trợ Quân chờ|đứng yên|bóng/i);
  await expect(square(page, 'd4').locator('.wcb-tag, .wcb-piece.ghost')).toHaveCount(0);
  await expect(record(page)).toContainText('d3-d4');
  await expect(record(page)).not.toContainText('Nước giả');
  await square(page, 'd4').click();
  await expect(page.getByText(/Shield: đứng yên/i)).toHaveCount(0);

  await chooseMove(page, 'a7', 'a6');
  await ready(page, 'Trắng');
  await expect(square(page, 'd3')).toHaveAccessibleName(/Hậu trắng.*Trợ Quân chờ 4/);
  await expect(square(page, 'd4').locator('.wcb-piece.ghost')).toHaveCount(1);
  await chooseMove(page, 'd4', 'd5', 'mouse');
  await expect.poll(async () => (await moves(page)).at(-1)).toEqual({ ghost: { from: 'd4', to: 'd5' } });
  await ready(page, 'Đen');
  await expect(square(page, 'd4').locator('.wcb-piece')).toHaveCount(0);
  await expect(square(page, 'd5')).toHaveAccessibleName(/Tốt trắng/);
  await expect(record(page)).toContainText('d4-d5');
  await expect(record(page)).not.toContainText('Nước giả');
});

async function observePrivateHold(page: Page, extend: boolean) {
  await page.evaluate((extend) => {
    const schedule = window.setTimeout.bind(window);
    window.setTimeout = ((handler: TimerHandler, delay?: number, ...args: unknown[]) => {
      if (delay === 440) {
        document.documentElement.dataset.qaGhostHold = 'requested';
        if (extend && typeof handler==='function') {
          const qa=window as Window & { __releaseGhostHandoff?:()=>void };
          const release=() => {
            delete qa.__releaseGhostHandoff;
            window.setTimeout=schedule;
            window.clearTimeout(id);
            handler(...args);
          };
          const id=schedule(release,30_000);
          qa.__releaseGhostHandoff=release;
          return id;
        }
      }
      return schedule(handler, delay, ...args);
    }) as typeof window.setTimeout;
  }, extend);
}

for (const [motion, moveEffects] of [['full', false], ['reduce', true]] as const) {
  test(`Trợ Quân: ${motion === 'reduce' ? 'giảm chuyển động' : 'tắt VFX'} không trì hoãn chuyền máy hay lộ góc nhìn`, async ({ page }) => {
    await open(page, [recruit], 'minimalist', moveEffects, 'weird', motion);
    await observePrivateHold(page, false);
    await chooseMove(page, 'd3', 'd4');
    await ready(page, 'Đen');
    await expect(page.locator('html')).not.toHaveAttribute('data-qa-ghost-hold', 'requested');
    await expect(square(page, 'd4')).toHaveAccessibleName(/Tốt trắng/);
    await expect(square(page, 'd4').locator('.wcb-tag, .wcb-piece.ghost')).toHaveCount(0);
    await expect(record(page)).not.toContainText('Nước giả');
    await expect(page.locator('.wc-min-trail')).toHaveCount(0);
    await expect(shot(page)).toHaveCount(0);
  });
}

test('Trợ Quân: lưu nước giả ngay cả khi phần VFX riêng của chủ chưa xong', async ({ page }) => {
  await open(page, [recruit]);
  await observePrivateHold(page, true);
  await chooseMove(page, 'd3', 'd4');
  await expect(page.locator('html')).toHaveAttribute('data-qa-ghost-hold', 'requested');
  await expect.poll(async () => (await moves(page)).at(-1)).toEqual({ ghost: { from: 'd3', to: 'd4' } });
  await expect(square(page, 'd3')).toHaveAccessibleName(/Hậu trắng/);
  await expect(shot(page)).toHaveAttribute('data-card-shots', /card\.ghostMove/);
  await expect(page.getByRole('button', { name: 'Tôi là Đen, sẵn sàng', exact: true })).toHaveCount(0);
  await page.reload();
  await expect(square(page, 'd4')).toHaveAccessibleName(/Tốt trắng/);
  await expect(square(page, 'd3').locator('.wcb-piece')).toHaveCount(0);
  await expect(shot(page)).toHaveCount(0);
  expect((await moves(page)).at(-1)).toEqual({ ghost: { from: 'd3', to: 'd4' } });
});

test('Trợ Quân: ăn hụt bóng tan; ăn thật cùng ô thì vẫn ghi ăn quân', async ({ browser, baseURL }) => {
  const cases = [
    { fake: true, actions: [recruit, { ghost: { from: 'a2', to: 'a4' } }, { from: 'b7', to: 'b5' }, { ghost: null }] },
    { fake: false, actions: [{ from: 'a2', to: 'a4' }, { from: 'b7', to: 'b5' }, { from: 'h2', to: 'h3' }] },
  ] satisfies { fake: boolean; actions: readonly WeirdAction[] }[];
  for (const { fake, actions } of cases) {
    const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 } });
    try {
      await open(page, actions);
      await expect(square(page, 'a4')).toHaveAccessibleName(/Tốt trắng/);
      await chooseMove(page, 'b5', 'a4');
      await ready(page, 'Trắng');
      await expect(square(page, 'a4')).toHaveAccessibleName(/Tốt đen/);
      if (fake) {
        await expect(square(page, 'a2')).toHaveAccessibleName(/Tốt trắng/);
        await expect(shot(page)).toHaveAttribute('data-card-shots', /card\.ghostHit/);
      } else {
        await expect(square(page, 'a2').locator('.wcb-piece')).toHaveCount(0);
        await expect(record(page)).toContainText('b5xa4');
        expect((await page.locator('.wcb-vfx').getAttribute('data-card-shots')) ?? '').not.toMatch(/ghostHit/);
      }
    } finally {
      await page.close();
    }
  }
});

test('Trợ Quân: bot đánh lá và đi giả cùng một phản hồi vẫn phát hoạt ảnh thường cho người chơi', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const actions = [recruit, { ghost: { from: 'e2', to: 'e4' } }] as const;
  await page.addInitScript((batch) => {
    const NativeWorker = window.Worker;
    window.Worker = new Proxy(NativeWorker, {
      construct(target, args) {
        if (!String(args[0]).includes('bot.worker')) return Reflect.construct(target, args);
        return {
          onmessage: null as ((event: MessageEvent) => void) | null,
          onerror: null,
          postMessage(request: { id: number }) {
            queueMicrotask(() => this.onmessage?.(new MessageEvent('message', {
              data: { id: request.id, actions: batch, candidates: [] },
            })));
          },
          terminate() { /* The deterministic test worker owns no external resources. */ },
        };
      },
    });
  }, actions);
  await open(page, [], 'minimalist', true, 'weird-bot');
  await expect.poll(() => page.evaluate(
    () => JSON.parse(localStorage.getItem('co-vua:weird-may')!).moves,
  )).toEqual(actions);
  await expect(square(page, 'e4')).toHaveClass(/\blast\b/);
  await expect(square(page, 'e4')).toHaveAccessibleName(/Tốt trắng/);
  await expect.poll(async () => (await getLanding(page, 'e4'))?.trail).toBe(true);
  await expect(record(page)).toContainText('e2-e4');
  await expect(record(page)).not.toContainText('Nước giả');
});
