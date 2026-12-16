import { expect, test, type Page } from '@playwright/test';
import { ghostMoves, newWeirdGame, replayWeird, weirdStatus, type CardRulesVersion, type WeirdAction } from 'shared';
import { DECKS, LOADOUTS, seedWith } from '../src/weird/cards.test-utils';
import { signInTestProfile } from './auth';

const seed = seedWith(['reinforce']);
const hand = newWeirdGame(LOADOUTS, { seed, decks: DECKS }).cards!.w.hand.indexOf('reinforce');
const recruit = { card: 'reinforce', hand, piece: 'n', targets: ['c3'] } as const;
const pass = { ghost: null } as const;
const keyFor = (bot: boolean) => bot ? 'co-vua:weird-may' : 'co-vua:weird-chung-may';
const cell = (page: Page, sq: string) => page.locator(`.wcb [data-sq="${sq}"]`);

async function open(page: Page, moves: readonly WeirdAction[], cardRules: CardRulesVersion, bot = false, chosenSeed = seed) {
  await page.goto('/');
  await signInTestProfile(page);
  const key = keyFor(bot);
  await page.evaluate(({ key, save }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem(key, JSON.stringify(save));
  }, { key, save: { v: bot ? 1 : 3, human: 'w', level: 'easy', white: LOADOUTS.w, black: LOADOUTS.b,
    decks: DECKS, seed: chosenSeed, moves, cardRules } });
  await page.goto(bot ? '/weird-bot' : '/weird');
}

async function read(page: Page, bot = false) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)!) as { moves: WeirdAction[]; cardRules: CardRulesVersion }, keyFor(bot));
}

for (const bot of [false, true]) {
  test(`${bot ? 'Bot' : 'Chung máy'}: ván v2 còn lượt giả thứ ba không mất và nút Bỏ nước giả không bị tab che`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 820 });
    const moves = [recruit, pass, { from: 'a7', to: 'a6' }, pass, { from: 'a6', to: 'a5' }] as const;
    const { state } = replayWeird(LOADOUTS, moves, seed, DECKS, 2);
    expect(state.cards?.ghost?.turns).toBe(1);
    await open(page, moves, 2, bot);
    const skip = page.getByRole('button', { name: 'Bỏ nước giả', exact: true });
    await expect(skip).toBeVisible();
    await page.getByRole('button', { name: /Các nước đã đi.*Nhật ký trận/ }).click();
    await expect(page.locator('.wcw-intel')).toBeHidden();
    await expect(skip).toBeVisible();
    await expect(skip).toBeEnabled();
    await skip.click();
    await expect.poll(async () => (await read(page, bot)).moves[moves.length]).toEqual(pass);
    expect((await read(page, bot)).cardRules).toBe(2);
  });
}

test('Lượt Ma v3: Vua an toàn đi giả từ bàn thật, sang góc đối thủ chỉ hiện bóng Vua mới', { tag: '@pr-smoke' }, async ({ page }) => {
  const moves = [{ from: 'e2', to: 'e3' }, { from: 'a7', to: 'a6' }, recruit] as const;
  const { state } = replayWeird(LOADOUTS, moves, seed, DECKS, 3);
  expect(state.cards?.ghost?.turns).toBe(2);
  expect(ghostMoves(state)).toContainEqual({ from: 'e1', to: 'e2' });
  await open(page, moves, 3);
  await cell(page, 'e1').click();
  await expect(cell(page, 'e2')).toHaveClass(/\btgt\b/);
  await cell(page, 'e2').click();
  await expect.poll(async () => (await read(page)).moves.at(-1)).toEqual({ ghost: { from: 'e1', to: 'e2' } });
  await page.getByRole('button', { name: 'Tôi là Đen, sẵn sàng' }).click();
  await expect(cell(page, 'e2')).toHaveAttribute('aria-label', /Vua trắng/);
  await expect(cell(page, 'e1')).not.toHaveAttribute('aria-label', /Vua trắng/);
  const replay = replayWeird(LOADOUTS, (await read(page)).moves, seed, DECKS, 3);
  expect(replay.state.board[4]?.type).toBe('k');
  expect(replay.state.board[12]).toBeNull();
});

test('Vua bị chiếu thật: không có nút bỏ lượt giả, giải chiếu thật rồi lượt giả tiếp tục', { tag: '@pr-smoke' }, async ({ page }) => {
  const moves = [
    { from: 'e2', to: 'e3' }, { from: 'e7', to: 'e5' }, { from: 'f2', to: 'f3' }, { from: 'a7', to: 'a6' },
    recruit, { ghost: { from: 'e1', to: 'e2' } }, { from: 'd8', to: 'h4' },
  ] as const;
  const checked = replayWeird(LOADOUTS, moves, seed, DECKS, 3).state;
  expect(weirdStatus(checked)).toMatchObject({ over: false, check: true });
  expect(checked.cards?.ghost).toMatchObject({ paused: true, turns: 1 });
  await open(page, moves, 3);
  await expect(page.locator('.wcw-phase-action')).toContainText('Hãy giải chiếu bằng nước thật');
  await expect(page.getByRole('button', { name: 'Bỏ nước giả', exact: true })).toHaveCount(0);
  await cell(page, 'g2').click();
  await cell(page, 'g3').click();
  await expect.poll(async () => (await read(page)).moves.at(-1)).toMatchObject({ from: 'g2', to: 'g3' });
  await page.getByRole('button', { name: 'Tôi là Đen, sẵn sàng' }).click();
  await cell(page, 'h4').click();
  await cell(page, 'h5').click();
  await page.getByRole('button', { name: 'Tôi là Trắng, sẵn sàng' }).click();
  await expect(page.getByRole('button', { name: 'Bỏ nước giả', exact: true })).toBeVisible();
  const resumed = replayWeird(LOADOUTS, (await read(page)).moves, seed, DECKS, 3).state;
  expect(resumed.cards?.ghost?.paused).toBeUndefined();
  expect(resumed.cards?.ghost?.turns).toBe(1);
});

test('Review v3: nhánh đánh Trợ Quân và nước giả được phát lại, không hiện nhãn nước đi', async ({ page }) => {
  // Seed 2 leaves no check-blocking card in hand after this Fool's mate.
  const mateSeed = 2;
  const mateHand = newWeirdGame(LOADOUTS, { seed: mateSeed, decks: DECKS }).cards!.w.hand.indexOf('reinforce');
  const moves = [{ ...recruit, hand: mateHand }, { ghost: { from: 'c3', to: 'c4' } }, { from: 'a7', to: 'a6' }, pass,
    { from: 'a6', to: 'a5' }, { from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' },
    { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' }] as const;
  expect(weirdStatus(replayWeird(LOADOUTS, moves, mateSeed, DECKS, 3).state)).toMatchObject({ over: true, reason: 'checkmate' });
  await open(page, moves, 3, true, mateSeed);
  await page.getByRole('button', { name: 'Xem lại ván', exact: true }).click();
  await expect(page.locator('[data-card-comparison]')).toBeVisible();
  await expect(page.locator('[data-review-search="finished"]')).toBeVisible({ timeout: 12_000 });
  await expect(page.locator('.wcw-analysis-line [data-kind]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Nước sau', exact: true }).click();
  await expect(page.getByText('Đã chơi: Nước giả: c3 → c4', { exact: true })).toBeVisible();
  await expect(page.locator('[data-card-comparison]')).toHaveCount(0);
  await expect(page.getByText(/không gắn nhãn/)).toBeVisible();
});
