import { expect, test, type Locator, type Page } from '@playwright/test';
import { cardTargets, newWeirdGame, type CardCode, type WeirdAction } from 'shared';
import { DECKS, LOADOUTS, seedWith } from '../src/weird/cards.test-utils';
import { signInTestProfile } from './auth';

const key = 'co-vua:weird-chung-may';
const handOf = (page: Page) => page.getByLabel('Bài trên tay');
const square = (page: Page, sq: string) => page.getByRole('gridcell').and(page.locator(`[data-sq="${sq}"]`));
const card = (page: Page, name: string) => handOf(page).getByRole('button', { name, exact: true }).first();

type Evidence = {
  animations: { classes: string; duration: number; frames: string }[];
  cues: { kind: 'flight' | 'ping' | 'return'; key: string }[];
  shots: string[];
};
async function observe(page: Page) {
  await page.addInitScript(() => {
    const report: Evidence = { animations: [], cues: [], shots: [] };
    Object.defineProperty(window, '__approvedCardQA', { value: report });
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.matches('.wcw-card-slot, .wcw-card-flipper, .wcw-card-motion, .wcw-back-slot, .wcw-return-flyer')) {
        report.animations.push({
          classes: this.getAttribute('class') ?? '',
          duration: typeof options === 'number' ? options : Number(options?.duration ?? 0),
          frames: JSON.stringify(frames),
        });
      }
      return animate.call(this, frames, options);
    };
    const cueSelector = '.wcw-cast-trail[data-card-cast-id], .wcw-cast-ping, .wcw-return-flyer';
    const mounted = new WeakSet<Element>();
    const shotsSeen = new WeakMap<Element, string>();
    const record = (el: Element) => {
      if (el.matches(cueSelector) && !mounted.has(el)) {
        mounted.add(el);
        report.cues.push({
          kind: el.classList.contains('wcw-cast-ping') ? 'ping' : el.classList.contains('wcw-return-flyer') ? 'return' : 'flight',
          key: el.getAttribute('data-card-cast-id') ?? '',
        });
      }
      if (el.matches('.wcb-vfx')) {
        const names = el.getAttribute('data-card-shots') ?? '';
        if (names && shotsSeen.get(el) !== names) report.shots.push(names);
        shotsSeen.set(el, names);
      }
    };
    new MutationObserver((entries) => {
      for (const entry of entries) {
        if (entry.type === 'attributes' && entry.target instanceof Element) record(entry.target);
        for (const node of entry.addedNodes) {
          if (!(node instanceof Element)) continue;
          record(node);
          node.querySelectorAll(`${cueSelector}, .wcb-vfx[data-card-shots]`).forEach(record);
        }
      }
    }).observe(document, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['data-card-shots', 'data-card-cast-id'],
    });
  });
}
const evidence = (page: Page) => page.evaluate(() => (window as unknown as { __approvedCardQA: Evidence }).__approvedCardQA);
async function clearEvidence(page: Page) {
  await page.evaluate(() => {
    const log = (window as unknown as { __approvedCardQA: Evidence }).__approvedCardQA;
    log.animations.length = 0;
    log.cues.length = 0;
    log.shots.length = 0;
  });
}
const played = (page: Page) => page.evaluate((saveKey) => JSON.parse(localStorage.getItem(saveKey)!).moves as WeirdAction[], key);

async function open(page: Page, wanted: readonly CardCode[], options: {
  seed?: number; motion?: 'full' | 'reduce'; moveEffects?: boolean; moves?: WeirdAction[]; bot?: boolean;
} = {}) {
  await observe(page);
  await page.goto('/');
  await signInTestProfile(page);
  const seed = options.seed ?? seedWith(wanted);
  const game = {
    v: options.bot ? 1 : 3, cardRules: 3, white: LOADOUTS.w, black: LOADOUTS.b, decks: DECKS,
    seed, moves: options.moves ?? [], ...(options.bot && { human: 'w', level: 'easy' }),
  };
  await page.evaluate(({ saveKey, game, motion, moveEffects }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem('wc-settings', JSON.stringify({ motion, moveEffects }));
    localStorage.setItem(saveKey, JSON.stringify(game));
  }, { saveKey: options.bot ? 'co-vua:weird-may' : key, game, motion: options.motion ?? 'full', moveEffects: options.moveEffects ?? true });
  await page.goto(options.bot ? '/weird-bot' : '/weird');
  await expect(handOf(page)).toBeVisible();
  return newWeirdGame(LOADOUTS, { seed, decks: DECKS, cardRules: 3 });
}

async function drag(page: Page, from: Locator, to: Locator, touch: boolean) {
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  const sx = a.x + a.width * .35;
  const sy = a.y + 16;
  const dx = b.x + b.width / 2;
  // The mobile aiming reticle sits above the player's finger.
  const dy = b.y + b.height / 2 + (touch ? 46 : 0);
  if (!touch) {
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(dx, dy, { steps: 14 });
    await expect(page.locator('.wcw-card-table')).toHaveAttribute('data-card-drag', 'w');
    await page.mouse.up();
    return;
  }
  const session = await page.context().newCDPSession(page);
  try {
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await send('touchStart', sx, sy);
    for (let i = 1; i <= 10; i++) await send('touchMove', sx + (dx - sx) * i / 10, sy + (dy - sy) * i / 10);
    await expect(page.locator('.wcw-card-table')).toHaveAttribute('data-card-drag', 'w');
    await send('touchEnd', dx, dy);
  } finally {
    await session.detach();
  }
}
const accepted = async (page: Page, code: CardCode, targets?: string[]) => {
  await expect.poll(async () => (await played(page)).length).toBe(1);
  expect((await played(page))[0]).toMatchObject(targets ? { card: code, targets } : { card: code });
};
const singleFlight = async (page: Page, name: RegExp) => {
  await expect.poll(async () => (await evidence(page)).cues.filter((c) => c.kind === 'flight').length).toBe(1);
  await expect.poll(async () => (await evidence(page)).shots.join(' ')).toMatch(name);
  const { cues } = await evidence(page);
  expect(cues.filter((c) => c.kind === 'flight')).toHaveLength(1);
  expect(cues.filter((c) => c.kind === 'ping')).toHaveLength(0);
};

test('Weird: giữ/chọn lá, xem chi tiết, rút + lật 3D và xếp tay rồi dùng một nhịp đã xác nhận', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // First slot consumed to force an observable FLIP on the untouched slots.
  const seed = Array.from({ length: 50 }, (_, index) => index + 1).find((n) =>
    newWeirdGame(LOADOUTS, { seed: n, decks: DECKS, cardRules: 3 }).cards?.w.hand[0] === 'cool');
  expect(seed).toBeDefined();
  await open(page, ['cool'], { seed });
  await expect.poll(async () => (await evidence(page)).animations.some((a) =>
    a.duration === 340 && a.classes.includes('wcw-card-motion'))).toBe(true);
  await expect.poll(async () => (await evidence(page)).animations.some((a) =>
    a.duration === 340 && a.classes.includes('wcw-card-flipper') && a.frames.includes('rotateY(180deg)'))).toBe(true);
  const before = await handOf(page).locator('.wcw-card-slot').evaluateAll((els) => els.map((el) => el.getAttribute('data-uid')));
  const cool = card(page, 'Hạ Nhiệt');
  await cool.hover();
  // A held pointer by itself is not a cast. Leave the pointer down while playback
  // is active, then release and separately open the inspector.
  const held = (await cool.boundingBox())!;
  await page.mouse.move(held.x + held.width * .45, held.y + 16);
  await page.mouse.down();
  await expect.poll(() => played(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await cool.click({ button: 'right' });
  const dialog = page.getByRole('dialog', { name: 'Hạ Nhiệt' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Đóng' }).click();
  await cool.click();
  await expect(cool).toHaveAttribute('aria-pressed', 'true');
  await expect(square(page, 'e7')).toHaveClass(/\bcap\b/);
  expect(await played(page)).toEqual([]);
  expect((await evidence(page)).cues.filter((c) => c.kind === 'flight' || c.kind === 'ping')).toEqual([]);
  await clearEvidence(page);

  await square(page, 'e7').click();
  await accepted(page, 'cool', ['e7']);
  await singleFlight(page, /card\.cool\.chill/);
  await expect(square(page, 'e7')).toHaveAccessibleName(/Băng Lạnh/i);
  await expect.poll(() => handOf(page).locator('.wcw-card-slot').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-uid')))).toEqual(before.slice(1));
  await expect.poll(async () => (await evidence(page)).animations.some((a) =>
    a.duration === 248 && a.classes.includes('wcw-card-slot') && a.frames.includes('translate'))).toBe(true);

  // Reopening the saved active game preserves the applied counter but must not launch.
  await page.reload();
  await expect(square(page, 'e7')).toHaveAccessibleName(/Băng Lạnh/i);
  expect((await evidence(page)).cues).toEqual([]);
  await page.getByRole('button', { name: 'Đi lại', exact: true }).click();
  await expect.poll(() => played(page)).toEqual([]);
  await expect(square(page, 'e7')).not.toHaveAccessibleName(/Băng Lạnh/i);
  expect((await evidence(page)).cues).toEqual([]);
});

for (const touch of [false, true]) {
  test(`Weird ${touch ? '360px cảm ứng' : 'desktop chuột'}: kéo sai trả lá; kéo đúng tạo một kết quả`, async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, ...(touch
      ? { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 700 } }) });
    try {
      await open(page, ['cool']);
      const cool = card(page, 'Hạ Nhiệt');
      await drag(page, cool, square(page, 'g4'), touch);
      await expect.poll(async () => (await evidence(page)).cues.filter((c) => c.kind === 'return').length).toBe(1);
      expect(await played(page)).toEqual([]);
      expect((await evidence(page)).cues.filter((c) => c.kind !== 'return')).toEqual([]);
      await expect(page.locator('.wcw-return-flyer')).toHaveCount(0);
      await clearEvidence(page);
      await drag(page, cool, square(page, 'e7'), touch);
      await accepted(page, 'cool', ['e7']);
      await singleFlight(page, /card\.cool\.chill/);
      await expect(square(page, 'e7')).toHaveAccessibleName(/Băng Lạnh/i);
      if (touch) expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    } finally {
      await page.close();
    }
  });
}

test('Weird: Lộ Diện cần đủ hai ô và chỉ xác nhận lá một lần', async ({ page }) => {
  const initial = await open(page, ['expose']);
  const pair = ['e7', 'b8'];
  expect(cardTargets(initial, 'expose')).toContainEqual(pair);
  await card(page, 'Lộ Diện').click();
  await square(page, pair[0]).click();
  await expect(square(page, pair[0])).toHaveClass(/card-picked/);
  expect(await played(page)).toEqual([]);
  expect((await evidence(page)).cues.filter((c) => c.kind === 'flight' || c.kind === 'ping')).toEqual([]);
  await square(page, pair[1]).click();
  await accepted(page, 'expose', pair);
  await singleFlight(page, /card\.expose/);
  await expect(square(page, pair[0]).locator('.wc-badge').first()).toBeVisible();
  await expect(square(page, pair[1]).locator('.wc-badge').first()).toBeVisible();
});

test('Weird: Choáng và Sương Mù xác nhận một lần, không lặp vệt tay qua màn chuyền máy', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, ['fog', 'stun']);
  await card(page, 'Choáng').click();
  await square(page, 'g8').click();
  await accepted(page, 'stun', ['g8']);
  const readyBlack = page.getByRole('button', { name: 'Tôi là Đen, sẵn sàng' });
  await expect(readyBlack).toBeVisible();
  await expect(page.getByRole('gridcell')).toHaveCount(0);
  await singleFlight(page, /card\.stun/);
  await readyBlack.click();
  await expect(page.locator('.wcb-vfx[data-card-shots]')).toHaveCount(0);
  expect((await evidence(page)).shots.filter(name => name.includes('card.stun'))).toHaveLength(1);
  await expect(square(page, 'g8')).toHaveAccessibleName(/choáng/i);

  await square(page, 'a7').click();
  await square(page, 'a6').click();
  await page.getByRole('button', { name: 'Tôi là Trắng, sẵn sàng' }).click();
  await clearEvidence(page);
  await card(page, 'Sương Mù').click();
  expect((await played(page))).toHaveLength(2);
  await handOf(page).getByRole('button', { name: /Dùng lá/ }).click();
  await expect.poll(async () => (await played(page)).length).toBe(3);
  expect((await played(page))[2]).toMatchObject({ card: 'fog' });
  await expect(readyBlack).toBeVisible();
  await readyBlack.click();
  await expect.poll(async () => (await evidence(page)).cues.filter((c) => c.kind === 'flight').length).toBe(1);
  expect((await evidence(page)).cues.filter((c) => c.kind === 'ping')).toHaveLength(0);
  await expect(square(page, 'e1').locator('.wcb-piece')).toHaveCount(0);
  await expect(square(page, 'e1').locator('.wcb-fog')).toBeVisible();
});

for (const options of [
  { motion: 'reduce' as const, moveEffects: true },
  { motion: 'full' as const, moveEffects: false },
]) {
  test(`Weird: Sương Mù che theo đúng góc nhìn khi ${options.motion === 'reduce' ? 'giảm chuyển động' : 'tắt VFX'}`, async ({ page }) => {
    await open(page, ['fog'], options);
    await expect(page.locator('html')).toHaveAttribute('data-motion', options.motion);
    await expect(page.locator('html')).toHaveAttribute('data-move-effects', options.moveEffects ? 'on' : 'off');
    expect((await evidence(page)).animations.filter((a) => a.classes.includes('wcw-card-flipper'))).toHaveLength(0);
    await expect(square(page, 'e1').locator('.wcb-piece')).toHaveCount(1);
    await card(page, 'Sương Mù').click();
    expect(await played(page)).toEqual([]);
    await handOf(page).getByRole('button', { name: /Dùng lá/ }).click();
    await accepted(page, 'fog');
    await expect(page.getByRole('button', { name: 'Tôi là Đen, sẵn sàng' })).toBeVisible();
    await expect(page.getByRole('gridcell')).toHaveCount(0);
    await page.getByRole('button', { name: 'Tôi là Đen, sẵn sàng' }).click();
    // The concealed king's sprite, ability badge and accessible identity are absent.
    await expect(square(page, 'e1').locator('.wcb-piece, .wc-badge')).toHaveCount(0);
    await expect(square(page, 'e1')).not.toHaveAccessibleName(/Vua Trắng/i);
    const mask = square(page, 'e1').locator('.wcb-fog');
    await expect(mask).toBeVisible();
    await expect.poll(() => mask.evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0);
    await expect(square(page, 'e8').locator('.wcb-piece')).toHaveCount(1);
    expect((await evidence(page)).cues.filter((c) => c.kind === 'flight' || c.kind === 'ping')).toEqual([]);
  });
}

test('Weird Bot: ăn Xe rút đúng hai lá, lật từng lá mới và không phóng hiệu ứng dùng bài', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const moves: WeirdAction[] = [
    { from: 'e2', to: 'e4' }, { from: 'a7', to: 'a5' },
    { from: 'd1', to: 'h5' }, { from: 'a5', to: 'a4' },
    { from: 'h5', to: 'h7' }, { from: 'a4', to: 'a3' },
  ];
  await open(page, ['cool'], { bot: true, moves });
  const slots = handOf(page).locator('.wcw-card-slot');
  await expect(slots).toHaveCount(3);
  const before = await slots.evaluateAll((els) => els.map((el) => el.getAttribute('data-uid')));
  expect((await evidence(page)).animations.filter((a) => a.classes.includes('wcw-card-flipper'))).toHaveLength(0);
  await square(page, 'h7').click();
  await square(page, 'h8').click();
  await expect(slots).toHaveCount(5);
  let result = await evidence(page);
  await expect.poll(async () => {
    result = await evidence(page);
    return result.animations.filter((a) => a.classes.includes('wcw-card-flipper') &&
      a.duration === 340 && a.frames.includes('rotateY(180deg)')).length;
  }).toBe(2);
  expect(result.cues.filter((x) => x.kind === 'flight' || x.kind === 'ping')).toHaveLength(0);
  const after = await slots.evaluateAll((els) => els.map((el) => el.getAttribute('data-uid')));
  expect(after.slice(0, 3)).toEqual(before);
  expect(new Set(after).size).toBe(5);
});

test('Weird: đã lưu lá tính nước trong lúc còn hoạt ảnh tay, reload không làm mất nước', { tag: '@pr-smoke' }, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, ['stun']);
  await card(page, 'Choáng').click();
  // Freeze the game's clock, not a guessed timeout: no wall-clock race between save and handoff.
  const frozen = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: frozen });
  await page.clock.pauseAt(new Date(frozen.getTime() + 1_000));
  await square(page, 'g8').click();
  const launch = page.locator('.wcw-cast-trail[data-card-cast-id="1"]');
  await expect(launch).toHaveCount(1);
  const arrival = Number(await launch.getAttribute('data-card-impact-ms'));
  expect(arrival).toBeGreaterThan(0);
  await accepted(page, 'stun', ['g8']);
  await page.clock.runFor(arrival - 1);
  expect((await evidence(page)).shots).toEqual([]);
  await expect(square(page, 'g8')).not.toHaveAccessibleName(/choáng/i);
  await expect(page.getByRole('button', { name: 'Tôi là Đen, sẵn sàng' })).toHaveCount(0);
  await page.reload();
  await page.clock.resume();
  await expect(square(page, 'g8')).toHaveAccessibleName(/choáng/i);
  expect((await played(page))).toHaveLength(1);
  expect((await evidence(page)).cues.filter((c) => c.kind === 'flight')).toHaveLength(0);
  expect((await evidence(page)).shots).toEqual([]);
});
