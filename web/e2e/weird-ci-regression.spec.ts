import { expect, test, type Page } from '@playwright/test';
import { parseSquare, replayWeird, weirdStatus, type Candidate, type WeirdHintSnapshot } from 'shared';
import { ghostLockV3Fixtures } from '../../shared/src/weird/fixtures/ghost-anti-lock-v3';
import type { GameRecord } from '../src/weird/gameView';
import { signInTestProfile } from './auth';
import { weirdSavedGames } from './fixtures/weird-saved-games';

const square = (page: Page, name: string) => page.locator(`.wcb [data-sq="${name}"]`);
const onBoard = (name: string) => parseSquare(name)!;
const replay = (save: GameRecord) =>
  replayWeird({ w: save.white, b: save.black }, save.moves, save.seed, save.decks, save.cardRules);

async function open(page: Page, save: GameRecord, mode: 'local' | 'bot', human: 'w' | 'b' = 'w') {
  const key = mode === 'bot' ? 'co-vua:weird-may' : 'co-vua:weird-chung-may';
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate(({ key, record }) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem(key, JSON.stringify(record));
  }, { key, record: { ...save, v: mode === 'bot' ? 1 : 3, human, level: 'easy' } });
  await page.goto(mode === 'bot' ? '/weird-bot' : '/weird');
  await expect(page.locator('.wcb')).toBeVisible();
  return () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!) as GameRecord, key);
}

type Probe = {
  snapshots: WeirdHintSnapshot[];
  replies: { candidates: Candidate[] }[];
  analysisWorkers: number;
};

async function observeWorkers(page: Page) {
  await page.addInitScript(() => {
    const probe: Probe = { snapshots: [], replies: [], analysisWorkers: 0 };
    Object.assign(window, { weirdCiProbe: probe });
    const Native = window.Worker;
    window.Worker = class extends Native {
      private readonly bot: boolean;
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        const path = String(url);
        this.bot = path.includes('bot.worker');
        if (path.includes('analysis.worker')) probe.analysisWorkers++;
        if (this.bot) this.addEventListener('message', ({ data }) => probe.replies.push(data));
      }
      postMessage(data: { snapshot?: WeirdHintSnapshot }, ...rest: unknown[]) {
        if (this.bot && data.snapshot) probe.snapshots.push(data.snapshot);
        Reflect.apply(super.postMessage, this, [data, ...rest]);
      }
    };
  });
  return () => page.evaluate(() => (window as unknown as { weirdCiProbe: Probe }).weirdCiProbe);
}

test.describe('Weird saved-game and turn regressions', { tag: '@pr-smoke' }, () => {
  for (const { save, expected } of weirdSavedGames) {
    test(`v${save.cardRules} pinned replay opens the correct board and Review action`, async ({ page }) => {
      const game = replay(save);
      expect(game.played).toHaveLength(expected.actions);
      const cast = game.played[0].state;
      const fake = game.played[1].state;
      expect(cast.turn).toBe('w');
      expect(cast.cards?.ghost?.turns).toBe(expected.castWait);
      expect(cast.board[onBoard('c3')]).toMatchObject({ type: 'n', color: 'w', wait: expected.castWait, masked: true });
      expect(fake.turn).toBe('b');
      expect(fake.cards?.ghost).toMatchObject({
        turns: expected.firstGhostWait, at: { [expected.firstGhostId]: onBoard(expected.firstGhostSquare) },
      });
      expect(fake.board[onBoard(expected.firstGhostReal)]?.id).toBe(expected.firstGhostId);
      expect(fake.board[onBoard(expected.firstGhostSquare)]).toBeNull();
      expect(game.state.turn).toBe('w');
      expect(game.state.cards?.ghost).toBeNull();
      expect(game.state.board[onBoard(expected.alternateAdvance)]).toMatchObject({ type: 'p', color: 'b' });
      expect(game.state.board[onBoard('h4')]).toMatchObject({ type: 'q', color: 'b' });
      expect(weirdStatus(game.state)).toEqual({ over: true, winner: 'b', reason: 'checkmate' });

      const read = await open(page, save, save.cardRules === 2 ? 'local' : 'bot');
      await expect(square(page, 'h4')).toHaveAttribute('aria-label', /Hậu đen/);
      await page.getByRole('button', { name: 'Xem lại ván', exact: true }).click();
      await expect(page.locator('[data-card-comparison]')).toContainText(/giữ thẻ/i);
      await expect(page.locator('[data-review-search="finished"]')).toBeVisible({ timeout: 12_000 });
      await page.getByRole('button', { name: 'Nước sau', exact: true }).click();
      const playedGhost = page.getByText(`Đã chơi: Nước giả: ${expected.firstGhostReal} → ${expected.firstGhostSquare}`, { exact: true });
      await expect(playedGhost).toBeVisible();
      const analysis = page.getByRole('status').filter({ has: playedGhost });
      await expect(analysis.locator('[data-review-search="finished"]')).toBeVisible({ timeout: 12_000 });
      await expect(analysis.locator('[data-card-comparison], [data-kind]')).toHaveCount(0);
      await expect(analysis.getByText(/không gắn nhãn/)).toBeVisible();
      expect(await read()).toMatchObject({ cardRules: save.cardRules, moves: save.moves });
    });
  }

  for (const mode of ['local', 'bot'] as const) {
    for (const fixture of ghostLockV3Fixtures) {
      const { seed, expectedTurn, waiting, privateRecruit, required, ...record } = fixture;
      const save = { seed, white: record.white, black: record.black, decks: record.decks, moves: record.moves, cardRules: record.cardRules };
      test(`seed ${seed} resumes without losing its turn in ${mode}`, async ({ page }) => {
        const isPass = seed === 2938;
        const readWorker = mode === 'bot' ? await observeWorkers(page) : null;
        const read = await open(page, save, mode, expectedTurn === 'w' ? 'b' : 'w');

        if (mode === 'local' && isPass) {
          await page.getByRole('button', { name: /Bỏ lượt/ }).click();
        } else if (mode === 'local') {
          await square(page, 'a6').click();
          await expect(square(page, 'a7')).toHaveClass(/\btgt\b/);
          await square(page, 'a7').click();
        }

        await expect.poll(async () => (await read()).moves.length, { timeout: 12_000 }).toBe(save.moves.length + 1);
        const saved = await read();
        const last = saved.moves.at(-1)!;
        expect(saved.cardRules).toBe(3);
        expect(saved.moves.slice(0, -1)).toEqual(save.moves);
        expect(last).toMatchObject({ from: required.from });
        if (mode === 'local' || isPass) expect(last).toMatchObject({ to: required.to });
        else expect(['a7', 'b7', 'b5']).toContain('to' in last ? last.to : null);
        const after = replay(saved).state;
        expect(after.turn).toBe(expectedTurn === 'w' ? 'b' : 'w');
        expect(after.cards?.ghost?.turns).toBe(waiting);

        if (readWorker) {
          await expect.poll(async () => (await readWorker()).replies.length).toBeGreaterThan(0);
          const probe = await readWorker();
          const first = probe.snapshots[0];
          const trueBoard = replay(save).state.board;
          expect(probe.analysisWorkers).toBe(0);
          expect(first).not.toHaveProperty('seen');
          expect(first.weather).not.toHaveProperty('rng');
          expect(first.cards?.ghost).toMatchObject({ turns: Infinity, at: {}, pieceId: '' });
          expect(first.board[trueBoard.findIndex((p) => p?.id === privateRecruit)]).toMatchObject({ type: 'p', wait: 1 });
          const decoy = isPass ? { id: 'd8', fake: 'a2' } : { id: 'f1', fake: 'h5' };
          expect(first.board[trueBoard.findIndex((p) => p?.id === decoy.id)]).toBeNull();
          expect(first.board[onBoard(decoy.fake)]?.id).toBe(decoy.id);
          if (isPass) {
            expect(probe.replies[0].candidates.map((item) => item.move)).toEqual([
              expect.objectContaining({ from: 'c1', to: 'd1' }),
            ]);
          }
        }

        await page.reload();
        await expect(page.locator('.wcb')).toBeVisible();
        expect(await read()).toMatchObject({ cardRules: 3, moves: saved.moves });
      });
    }
  }
});
