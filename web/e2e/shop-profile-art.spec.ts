import { expect, test, type Locator, type Page } from '@playwright/test';
import { authOrigin, signInTestProfile } from './auth';

const legendary = [
  { id: 'horrorfic', skinId: 'horrorfic-chess', label: 'Horrorfic Chess' },
  { id: 'sunmoon', skinId: 'sun-moon-goddess', label: 'Nhật Nguyệt Thần Điện' },
  { id: 'minimal', skinId: 'minimalist', label: 'Tối Giản (Minimalist)' },
] as const;

async function openShop(page: Page, mode: 'full' | 'reduce') {
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate((motion) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc-settings', JSON.stringify({ motion }));
    localStorage.setItem('wc:tour:account:e2e-player', '1');
  }, mode);
  await page.route(`${authOrigin}/rest/v1/wallets?*`, (route) => route.fulfill({ json: { balance: 0 } }));
  await page.route(`${authOrigin}/rest/v1/skins?*`, (route) => route.fulfill({ json: [] }));
  for (const table of ['user_skins', 'wpoint_ledger']) {
    await page.route(`${authOrigin}/rest/v1/${table}?*`, (route) => route.fulfill({ json: [] }));
  }
  await page.route(`${authOrigin}/rest/v1/user_items?*`, (route) => route.fulfill({ json: legendary.flatMap(({ id }) => [
    { item_id: `avatar:${id}-king` }, { item_id: `frame:${id}` },
  ]) }));
  const writes: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.origin === authOrigin && /\/rpc\/(buy_shop_item|buy_bundle|open_chest|set_profile_look)$/.test(url.pathname)) writes.push(url.pathname);
  });
  const later = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
  await page.route(`${authOrigin}/rest/v1/rpc/get_shop`, (route) => route.fulfill({ json: {
    now: new Date().toISOString(),
    discount: 0.2,
    chests: [],
    bundles: [],
    singlesEndAt: later(5),
    bundlesEndAt: later(50),
    singles: legendary.flatMap(({ id, skinId }, index) => [
      { slot: index * 2, id: `avatar:${id}-king`, kind: 'avatar', skinId, part: null, value: `${id}-king`, rarity: 'legendary', price: 3500, placeholder: false, owned: false },
      { slot: index * 2 + 1, id: `frame:${id}`, kind: 'avatar_frame', skinId, part: null, value: id, rarity: 'legendary', price: 3000, placeholder: true, owned: false },
    ]),
  } }));
  await page.goto('/shop');
  return writes;
}

async function decoded(img: Locator, src: string) {
  await expect(img).toHaveAttribute('src', src);
  await expect.poll(() => img.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBe(192);
}

test('Legendary avatars and frames play on the Shop shelf without hover', async ({ page }) => {
  const writes = await openShop(page, 'full');
  const layers: Locator[] = [];
  // Hide the frame product's underlay only while sampling each frame, so avatar
  // motion cannot accidentally be counted as independent frame motion.
  await page.addStyleTag({ content: '.wcsv-item .wc-frame[data-art-frame] .wc-avatar { visibility: hidden; }' });
  for (const { id, label } of legendary) {
    const avatar = page.getByRole('article', { name: `Avatar ${label}`, exact: true }).locator('img.wc-avatar');
    const frameCard = page.getByRole('article', { name: `Khung avatar ${label}`, exact: true });
    const frame = frameCard.locator('.wc-avatar-art-frame');
    const base = `/art/shop/profile/${id}`;
    await decoded(avatar, `${base}/avatar-motion.webp`);
    await decoded(frame, `${base}/frame-motion.webp`);
    await expect(frameCard.getByText('Hình tạm')).toHaveCount(0);
    layers.push(avatar, frame);
  }
  const first = await Promise.all(layers.map((img) => img.screenshot({ animations: 'allow', scale: 'css' })));
  const moved = new Set<number>();
  await expect.poll(async () => {
    for (const [i, img] of layers.entries()) {
      if (!moved.has(i) && !(await img.screenshot({ animations: 'allow', scale: 'css' })).equals(first[i]!)) moved.add(i);
    }
    return moved.size;
  }, { timeout: 8500, intervals: [220, 380, 550] }).toBe(layers.length);
  await page.getByRole('tab', { name: 'Tủ đồ' }).click();
  for (const { id, label } of legendary) {
    const lockerFrame = page.locator('.wcsv-locker-opt').filter({ hasText: `Khung avatar ${label}` });
    await decoded(lockerFrame.locator('.wc-avatar-art-frame'), `/art/shop/profile/${id}/frame-motion.webp`);
    await decoded(lockerFrame.locator('.wc-avatar'), `/art/shop/profile/${id}/avatar-motion.webp`);
  }
  expect(writes).toEqual([]);
});

test('a narrow Shop with app reduced motion downloads no Legendary loops', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  const motionFiles: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/art/shop/profile/') && req.url().endsWith('-motion.webp')) motionFiles.push(req.url());
  });
  const writes = await openShop(page, 'reduce');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
  for (const { id, label } of legendary) {
    const avatar = page.getByRole('article', { name: `Avatar ${label}`, exact: true }).locator('img.wc-avatar');
    const frame = page.getByRole('article', { name: `Khung avatar ${label}`, exact: true }).locator('.wc-avatar-art-frame');
    await decoded(avatar, `/art/shop/profile/${id}/avatar.webp`);
    await decoded(frame, `/art/shop/profile/${id}/frame.png`);
  }
  expect(motionFiles).toEqual([]);
  expect(writes).toEqual([]);
});
