import { expect, test } from '@playwright/test';
import { nameOf, newWeirdGame, replayWeird, type WeirdAction } from 'shared';
import { DECKS, LOADOUTS, seedWith } from '../src/weird/cards.test-utils';
import { authOrigin, signInTestProfile } from './auth';

test('Horrorfic board still opens and completes a pending Revive after the card rule update', async ({ page }) => {
  const seed = seedWith(['revive']);
  const hand = newWeirdGame(LOADOUTS, { seed, decks: DECKS }).cards!.w.hand.indexOf('revive');
  const moves: WeirdAction[] = [
    { from: 'e2', to: 'e4' }, { from: 'd7', to: 'd5' },
    { card: 'revive', hand, targets: ['e4'] }, { from: 'd2', to: 'd3' },
    { from: 'd5', to: 'e4' }, { from: 'd3', to: 'e4' },
  ];
  const squares = replayWeird(LOADOUTS, moves, seed, DECKS).state.cards!.pendingRevive?.squares.map(nameOf);
  expect(squares).toContain('d3');

  await page.goto('/');
  await signInTestProfile(page);
  await page.route(`${authOrigin}/rest/v1/profiles?*`, (route) => route.fulfill({ json: [
    { display_name: 'Test Player', rating: 1200, equipped_skin: 'horrorfic-chess' },
  ] }));
  await page.evaluate(({ white, black, moves, seed, decks }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc-skin', 'horrorfic-chess');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem('co-vua:weird-chung-may', JSON.stringify({ v: 3, cardRules: 3, white, black, moves, seed, decks }));
  }, { white: LOADOUTS.w, black: LOADOUTS.b, moves, seed, decks: DECKS });

  await page.goto('/weird');
  await expect(page.locator('.wcb-frame[data-horrorfic]')).toBeVisible();
  await expect(page.locator('[data-horrorfic-environment]')).toBeVisible();
  const target = page.locator('[data-sq="d3"]');
  await target.click();
  await expect.poll(() => page.evaluate(() => {
    const game = JSON.parse(localStorage.getItem('co-vua:weird-chung-may')!);
    return game.moves.at(-1);
  })).toEqual({ revive: 'd3' });
  await page.getByRole('button', { name: 'Tôi là Đen, sẵn sàng' }).click();
  await expect(target).toHaveAccessibleName(/Tốt trắng/);
  await expect(page.locator('.wcb-frame[data-horrorfic]')).toBeVisible();
});
