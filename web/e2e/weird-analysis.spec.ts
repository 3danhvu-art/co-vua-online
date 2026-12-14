import { expect, test, type Page } from '@playwright/test';
import { DECK_PRESETS, newWeirdGame, playAction, PRESETS, presetFor, replayWeird, weirdStatus,
  type CardCode, type WeirdAction } from 'shared';
import { signInTestProfile } from './auth';

const white = presetFor('w', PRESETS[0]), black = presetFor('b', PRESETS[0]);
const loadouts = { w: white, b: black };
const decks = { w: DECK_PRESETS[1].deck, b: DECK_PRESETS[0].deck };

async function open(page: Page, seed: number, moves: WeirdAction[]) {
  await page.goto('/');
  await signInTestProfile(page);
  const save = { v: 3, white, black, decks, seed, moves };
  await page.evaluate((data) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify(data));
  }, save);
  await page.goto('/weird');
}

function handIndex(seed: number, card: CardCode) {
  return newWeirdGame(loadouts, { seed, decks }).cards!.w.hand.indexOf(card);
}

test('Weird Review không gợi ý đi quân thật ngay sau khi đánh Lượt Ma', async ({ page }) => {
  const seed = 2;
  const moves: WeirdAction[] = [
    { card: 'ghost', hand: handIndex(seed, 'ghost') }, { ghost: null },
    { from: 'a7', to: 'a6' }, { ghost: null }, { from: 'a6', to: 'a5' }, { ghost: null },
    { from: 'a5', to: 'a4' }, { from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' },
    { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' },
  ];
  const finished = replayWeird(loadouts, moves, seed, decks);
  expect(weirdStatus(finished.state)).toMatchObject({ over: true, reason: 'checkmate' });
  await open(page, seed, moves);
  await page.getByRole('button', { name: 'Xem lại ván', exact: true }).click();
  await page.getByRole('button', { name: 'Nước sau', exact: true }).click();
  await expect(page.getByText('1 / 11', { exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Chưa thể phân tích tiếp qua Lượt Ma.' })).toBeVisible();
  await expect(page.locator('.wcw-analysis-line')).toHaveCount(0);
  await expect(page.getByText(/Weird · d\d/)).toHaveCount(0);
});

test('Weird Hint không chấm điểm khi Sương Mù che đối thủ', async ({ page }) => {
  const seed = Array.from({ length: 100 }, (_, n) => n + 1).find((n) => handIndex(n, 'fog') >= 0)!;
  expect(seed).toBeDefined();
  const moves: WeirdAction[] = [{ card: 'fog', hand: handIndex(seed, 'fog') }];
  const started = newWeirdGame(loadouts, { seed, decks });
  const p = playAction(started, moves[0]);
  expect(p && p !== 'forbidden' && p.state.cards?.fog?.color).toBe('w');
  await open(page, seed, moves);
  await page.getByRole('button', { name: 'Gợi ý', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Chưa đủ thông tin để phân tích trong Sương Mù.' })).toBeVisible();
  await expect(page.getByText(/Weird · d\d/)).toHaveCount(0);
});
