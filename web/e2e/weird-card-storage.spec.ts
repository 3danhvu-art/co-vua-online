import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { deckErrors, type Deck } from 'shared';
import { LOADOUTS, DECKS } from '../src/weird/cards.test-utils';
import { signInTestProfile } from './auth';

const legacy = Object.entries({ cool: 2, shorten: 2, weaken: 2, cleanse: 2, breakTile: 2, shiftTile: 1,
  stun: 2, expose: 2, supply: 2, reinforce: 2, ghost: 1 }).flatMap(([code, count]) => Array(count).fill(code));
const compatibleCodes = [...legacy.filter((code) => code !== 'supply' && code !== 'ghost'), 'cool', 'stun', 'reinforce'];
const archive = (key: string) => key + ':archive:v1';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function open(page: Page, route: string, key: string, raw: string) {
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate(({ key, raw }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:weird-ability', '1');
    localStorage.setItem('wc:tour:weird-deck', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem(key, raw);
  }, { key, raw });
  await page.goto(route);
}

async function read(page: Page, key: string) {
  return page.evaluate((storageKey) => localStorage.getItem(storageKey), key);
}

async function checkDownload(page: Page, key: string, raw: string) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 10_000 }),
    button(page, 'Tải bản sao dữ liệu cũ').click(),
  ]);
  expect(JSON.parse(await readFile(await download.path(), 'utf8'))).toEqual({ version: 1, sourceKey: key, records: [raw] });
}

for (const [route, key, fields, oldDeck] of [
  ['/weird', 'co-vua:weird-chung-may', { v: 3 }, legacy],
  ['/weird-bot', 'co-vua:weird-may', { v: 1, human: 'w', level: 'easy' }, compatibleCodes],
] as const) test(`${route}: bảo toàn ván cũ, xuất bản sao và tạo ván mới theo v3`, async ({ page }) => {
  // The second old record has a legal 20-card deck in both versions. It must still not be replayed under new rules.
  if (route === '/weird-bot') expect(deckErrors(oldDeck as Deck)).toEqual([]);
  const old = JSON.stringify({ ...fields, white: LOADOUTS.w, black: LOADOUTS.b, seed: 7,
    decks: { w: oldDeck, b: oldDeck }, moves: [{ from: 'e2', to: 'e4' }] }, null, 2);
  await open(page, route, key, old);
  await expect(button(page, 'Tải bản sao dữ liệu cũ')).toBeVisible();
  await expect(page.getByLabel('Bài trên tay')).toHaveCount(0);
  expect(await read(page, key)).toBe(old);
  expect(await read(page, archive(key))).toBeNull();
  await checkDownload(page, key, old);

  await button(page, 'Tiếp: chọn bộ bài').click();
  if (route === '/weird') {
    await button(page, 'Xong, che lại').click();
    await button(page, 'Đen sẵn sàng').click();
    await button(page, 'Tiếp: chọn bộ bài').click();
    await button(page, 'Xong, che lại').click();
    await button(page, 'Bắt đầu ván').click();
  } else await button(page, 'Bắt đầu').click();

  await expect.poll(async () => JSON.parse((await read(page, key))!)).toMatchObject({ cardRules: 3 });
  expect(JSON.parse((await read(page, archive(key)))!)).toEqual([old]);
  await page.reload();
  await expect(page.getByLabel('Bài trên tay')).toBeVisible();
  page.on('dialog', (dialog) => dialog.accept());
  await button(page, 'Ván mới').click();
  await checkDownload(page, key, old);
  expect(await read(page, key)).toBeNull();
});

test('/weird: ván không bài đời cũ vẫn mở đúng, không tạo bản sao thừa', async ({ page }) => {
  const key = 'co-vua:weird-chung-may';
  const old = JSON.stringify({ v: 2, white: LOADOUTS.w, black: LOADOUTS.b, moves: [{ from: 'e2', to: 'e4' }] }, null, 2);
  await open(page, '/weird', key, old);
  await expect(page.getByRole('gridcell', { name: /^e4.*Tốt trắng/ })).toBeVisible();
  expect(await read(page, key)).toBe(old);
  expect(await read(page, archive(key))).toBeNull();
  await expect(button(page, 'Tải bản sao dữ liệu cũ')).toHaveCount(0);
});

test('/setup: xuất bộ bài v1 nguyên bản dù đã lưu bộ mới', async ({ page }) => {
  const key = 'weird.deck.v1';
  const old = JSON.stringify(legacy, null, 2);
  await open(page, '/setup', key, old);
  await page.getByRole('tab', { name: /Bộ thẻ bài/ }).click();
  await expect(page.getByText(/Đang dùng bộ mẫu/)).toBeVisible();
  await checkDownload(page, key, old);
  expect(await read(page, key)).toBe(old);
  await button(page, 'Lưu cài đặt').click();
  await expect.poll(async () => JSON.parse((await read(page, key))!)).toEqual(DECKS.w);
  await expect(page.getByText(/Đang dùng bộ mẫu/)).toHaveCount(0);
  expect(JSON.parse((await read(page, archive(key)))!)).toEqual([old]);
  await checkDownload(page, key, old);
});
