import { expect, test, type Page } from '@playwright/test';
import { DECK_PRESETS, newWeirdGame, playAction, PRESETS, presetFor, replayWeird, weirdFromFen, weirdHintSnapshot, weirdStatus,
  type CardCode, type WeirdAction } from 'shared';
import { signInTestProfile } from './auth';
import { withHand } from '../../shared/src/weird/cards/test-utils';
import type { WeirdAnalysisRequest, WeirdReviewUpdate } from '../src/weird/analysis.worker';

const white = presetFor('w', PRESETS[0]), black = presetFor('b', PRESETS[0]);
const loadouts = { w: white, b: black };
const decks = { w: DECK_PRESETS[1].deck, b: DECK_PRESETS[0].deck };

async function open(page: Page, seed: number, moves: WeirdAction[], cardRules = 3) {
  await page.goto('/');
  await signInTestProfile(page);
  const save = { v: 3, cardRules, white, black, decks, seed, moves };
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

async function runAnalysisWorker(page: Page, requests: WeirdAnalysisRequest[]) {
  await page.route('**/__weird_worker_test__', (route) => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>Weird worker test</title>',
  }));
  await page.goto('/__weird_worker_test__');
  return page.evaluate(async ({ workerUrl, requests }) => {
    const { default: WorkerCtor } = await import(workerUrl);
    const results = [];
    // The UI never starts Hint and Review together. Keep the timing comparable.
    for (const request of requests) {
      results.push(await new Promise<{ final: WeirdReviewUpdate; updates: WeirdReviewUpdate[]; ms: number }>((resolve, reject) => {
        const worker = new WorkerCtor() as Worker;
        const updates: WeirdReviewUpdate[] = [];
        const started = performance.now();
        worker.onmessage = ({ data }: MessageEvent<WeirdReviewUpdate>) => {
          if (data.searching) updates.push(data);
          else { worker.terminate(); resolve({ final: data, updates, ms: performance.now() - started }); }
        };
        worker.onerror = (error) => { worker.terminate(); reject(error.message); };
        worker.postMessage(request);
      }));
    }
    return results;
  }, { workerUrl: '/src/weird/analysis.worker.ts?worker', requests });
}

test('Weird Review v2 phát dần nước giả Trợ Quân và giữ kết quả khi tua lại', async ({ page }) => {
  const seed = Array.from({ length: 100 }, (_, n) => n + 1).find((n) => handIndex(n, 'reinforce') >= 0)!;
  expect(seed).toBeDefined();
  const moves: WeirdAction[] = [
    { card: 'reinforce', hand: handIndex(seed, 'reinforce'), targets: ['c3'], piece: 'n' }, { ghost: { from: 'b1', to: 'a3' } },
    { from: 'a7', to: 'a6' }, { ghost: null }, { from: 'a6', to: 'a5' }, { ghost: null },
    { from: 'a5', to: 'a4' }, { from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' },
    { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' },
  ];
  const replay = replayWeird(loadouts, moves, seed, decks, 2);
  expect(weirdStatus(replay.state)).toMatchObject({ over: true, reason: 'checkmate' });
  await page.addInitScript(() => {
    const native = window.Worker;
    const counts = { created: 0, stopped: 0, selected: 0 };
    Object.assign(window, { weirdReviewWorkers: counts });
    window.Worker = class extends native {
      private readonly review: boolean;
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        this.review = String(url).includes('/weird/analysis.worker');
        if (this.review) counts.created++;
      }
      postMessage(data: WeirdAnalysisRequest) {
        if (this.review && data.mode === 'review' && data.played && 'ghost' in data.played
          && data.played.ghost?.from === 'b1' && data.played.ghost?.to === 'a3') counts.selected++;
        super.postMessage(data);
      }
      terminate() {
        if (this.review) counts.stopped++;
        super.terminate();
      }
    };
  });
  const count = () => page.evaluate(() => (window as unknown as {
    weirdReviewWorkers: { created: number; stopped: number; selected: number };
  }).weirdReviewWorkers);
  await open(page, seed, moves, 2);
  await page.getByRole('button', { name: 'Xem lại ván', exact: true }).click();
  await page.getByRole('button', { name: 'Nước sau', exact: true }).click();
  await expect(page.getByText('1 / 11', { exact: true })).toBeVisible();
  const line = page.locator('.wcw-analysis-line li');
  await expect(line.first()).toHaveText(/^(Nước giả: [a-h][1-8] → [a-h][1-8]|Bỏ nước giả)$/);
  await expect(page.getByText('Đã chơi: Nước giả: b1 → a3', { exact: true })).toBeVisible();
  await expect(page.getByText(/không gắn nhãn/)).toBeVisible();
  const running = page.locator('[data-review-search="running"]');
  const finished = page.locator('[data-review-search="finished"]');
  await expect(running).toContainText(/Weird · d\d+\/16/);
  await expect(running).toContainText('Đang tìm sâu hơn');
  await expect(finished).toBeVisible({ timeout: 14_000 });
  const savedDepth = await finished.innerText();
  const savedLine = await line.allTextContents();
  const completed = await count();
  expect(completed.created).toBeGreaterThanOrEqual(1);
  await page.getByRole('button', { name: 'Nước sau', exact: true }).click();
  await expect(page.getByText('2 / 11', { exact: true })).toBeVisible();
  await expect(running).toBeVisible();
  const moved = await count();
  expect(moved.created).toBe(completed.created + 1);
  await page.getByRole('button', { name: 'Nước trước', exact: true }).click();
  await expect(finished).toHaveText(savedDepth);
  expect(await line.allTextContents()).toEqual(savedLine);
  await expect.poll(async () => (await count()).stopped).toBeGreaterThan(moved.stopped);
  // Close and reopen in the same replay. The completed step is still served from memory.
  await page.getByRole('button', { name: '← Về ván cờ', exact: true }).click();
  await page.getByRole('button', { name: 'Xem lại ván', exact: true }).click();
  await page.getByRole('button', { name: 'Nước sau', exact: true }).click();
  await expect(finished).toHaveText(savedDepth);
  expect(await line.allTextContents()).toEqual(savedLine);
  expect((await count()).selected).toBe(1);
});

test('Weird Hint không chấm điểm khi Sương Mù che đối thủ', async ({ page }) => {
  const seed = Array.from({ length: 100 }, (_, n) => n + 1).find((n) => handIndex(n, 'fog') >= 0)!;
  expect(seed).toBeDefined();
  const moves: WeirdAction[] = [{ card: 'fog', hand: handIndex(seed, 'fog') }];
  // Sáu nước sau khi đánh lá, v2 đã tan sương nhưng v3 vẫn còn 2 lượt Trắng.
  for (const file of ['a', 'b', 'c']) {
    moves.push({ from: file + '7', to: file + '6' }, { from: file + '2', to: file + '3' });
  }
  expect(replayWeird(loadouts, moves, seed, decks).state.cards?.fog?.left).toBe(2);
  const started = newWeirdGame(loadouts, { seed, decks });
  const p = playAction(started, moves[0]);
  expect(p && p !== 'forbidden' && p.state.cards?.fog?.color).toBe('w');
  await open(page, seed, moves);
  await page.getByRole('button', { name: 'Gợi ý', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Chưa đủ thông tin để phân tích trong Sương Mù.' })).toBeVisible();
  await expect(page.getByText(/Weird · d\d/)).toHaveCount(0);
});


test('Worker Weird Review tìm được lá Trợ Quân khi không có nước bàn', async ({ page }) => {
  const state = withHand(weirdFromFen('8/3p4/8/8/8/6q1/5k2/7K w - - 0 1'), 'w', ['revive', 'reinforce']);
  const [{ final: review, updates, ms }, { final: hint, updates: hintUpdates }] = await runAnalysisWorker(page, [
    { mode: 'review', state, progress: true },
    { mode: 'hint', state: weirdHintSnapshot(state) },
  ]);
  console.log(JSON.stringify({ preflight: 'weird-review-reinforce', ms: Math.round(ms), depth: review.depth, nodes: review.nodes }));
  expect(updates.length).toBeGreaterThan(1);
  expect(updates.map(({depth}) => depth)).toEqual(updates.map((_, i) => i + 1));
  expect(updates.every(({kind}) => kind === null)).toBe(true);
  expect(updates.at(-1)?.depth).toBe(review.depth);
  expect(review.depth).toBeLessThanOrEqual(16);
  expect(hintUpdates).toEqual([]);
  expect(review).toMatchObject({ best: null, line: [], specialActions: true, kind: null });
  expect(review.actionLine?.[0]).toMatchObject({ card: 'reinforce', hand: 1 });
  let next = state;
  for (const action of review.actionLine ?? []) {
    const result = playAction(next, action);
    if (!result || result === 'forbidden') throw new Error('Worker returned an unplayable action');
    next = result.state;
  }
  expect(hint).toMatchObject({ best: null, score: null, depth: 0, limitedBy: 'card' });
  expect(hint.actionLine).toBeUndefined();
});

test('Worker Weird trình duyệt không chạy Deep và chỉ chấm điểm khi vòng d16 kết thúc', async ({ page }) => {
  // Any quiet move reaches the 50-move draw here, so the final depth caps are testable
  // without relying on the machine's search speed for a branching endgame.
  const state = weirdFromFen('7k/8/8/8/8/8/R7/K7 w - - 99 1');
  const played = { from: 'a2', to: 'a3' };
  const routine = newWeirdGame(loadouts, { seed: 1, decks });
  const [hint, review, routineReview] = await runAnalysisWorker(page, [
    { mode: 'hint', state: weirdHintSnapshot(state) },
    { mode: 'review', state, progress: true, played },
    { mode: 'review', state: routine, progress: true, played: { from: 'e2', to: 'e4' } },
  ]);
  expect(hint.final).toMatchObject({ depth: 15, kind: null });
  expect(review.final).toMatchObject({ depth: 16, kind: 'best', score: 0, playedScore: 0 });
  expect(review.updates).toHaveLength(16);
  expect(review.updates.every(({ kind }) => kind === null)).toBe(true);
  const result = routineReview.final;
  expect(result.depth).toBeGreaterThan(0);
  expect(result.depth).toBeLessThanOrEqual(16);
  expect(result.nodes).toBeLessThanOrEqual(120_000);
  if (result.depth < 16) expect(result.kind).toBeNull();
  expect(routineReview.ms).toBeLessThan(6500); // Worker startup/scheduling allowed above 4s engine budget.
  let next = routine;
  for (const move of result.actionLine ?? result.line) {
    const step = playAction(next, move);
    if (!step || step === 'forbidden') throw new Error('Worker returned an unplayable action');
    next = step.state;
  }
  console.log(JSON.stringify({ preflight: 'weird-browser-light', sparseHint: hint.final.depth,
    sparseReview: review.final.depth, routineReview: { depth: result.depth, nodes: result.nodes, ms: Math.round(routineReview.ms) } }));
});

test('Weird Bot: chỉ so sánh thẻ với giữ thẻ trong Xem lại, tách nước đi tiếp trong cùng lượt', async ({ page }) => {
  const seed = 13;
  const moves: WeirdAction[] = [
    { card: 'cool', hand: handIndex(seed, 'cool'), targets: ['a2'] },
    { from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' }, { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' },
  ];
  const replay = replayWeird(loadouts, moves, seed, decks);
  expect(weirdStatus(replay.state)).toMatchObject({ over: true, reason: 'checkmate' });
  await page.goto('/');
  await signInTestProfile(page);
  const save = { v: 1, cardRules: 3, level: 'medium', human: 'b', white, black, decks, seed, moves };
  await page.evaluate((data) => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
    localStorage.setItem('co-vua:weird-may', JSON.stringify(data));
  }, save);
  await page.goto('/weird-bot');
  const comparison = page.locator('[data-card-comparison]');
  const review = page.getByRole('button', { name: 'Xem lại ván', exact: true });
  await expect(review).toBeVisible();
  await expect(comparison).toHaveCount(0);
  await review.click();
  await expect(comparison).toContainText(/Ước tính cho Trắng.*đánh thẻ .*giữ thẻ \([a-h][1-8] → [a-h][1-8]/);
  await expect(page.locator('[data-review-search="finished"]')).toBeVisible({ timeout: 14_000 });
  const saved = await comparison.innerText();
  await expect(page.getByRole('status').filter({ hasText: 'Ước tính cho Trắng' }).locator('[data-kind]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Nước sau', exact: true }).click();
  await expect(page.getByText(/Đã chơi: f2 → f3/)).toBeVisible();
  await expect(comparison).toHaveCount(0);
  await page.getByRole('button', { name: 'Nước trước', exact: true }).click();
  await expect(comparison).toHaveText(saved);
});

test('Engine Point của ván thẻ phân biệt biến thắng công khai và kết quả thật', async ({ page }) => {
  await open(page, 17, [{ from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' }, { from: 'g2', to: 'g4' }]);
  const meter = page.getByRole('meter', { name: 'Đánh giá thế cờ' });
  await expect(meter).toHaveAttribute('aria-busy', 'false');
  await expect(meter).toHaveAttribute('aria-valuenow', '3');
  await expect(meter).toHaveAttribute('aria-valuetext', /≈ −∞ · Độ sâu [1-3]/);
  await page.getByRole('button', { name: 'Giải thích điểm' }).click();
  await expect(page.getByRole('dialog')).toContainText('Thẻ bài hoặc kỹ năng chưa lộ');
  await page.keyboard.press('Escape');
  await page.locator('[data-sq="d8"]').click();
  await page.locator('[data-sq="h4"]').click();
  await expect(meter).toHaveAttribute('aria-valuenow', '0');
  await expect(page.locator('.wcw-engine-header strong')).toHaveText('0–1');
});

test('Review xác minh thí Hậu và không chê nước cùng điểm với nước đứng đầu', async ({ page }) => {
  const played = { from: 'c4', to: 'g8' };
  const [offer, capture] = await runAnalysisWorker(page, ['5r1k', '5rnk'].map(rank => ({
    state: weirdFromFen(rank + '/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1'),
    mode: 'review' as const, played, progress: true,
  })));
  for (const { updates, final } of [offer, capture]) {
    expect(updates.every(r => r.kind === null && !r.estimate)).toBe(true);
    expect(final.depth).toBeGreaterThanOrEqual(3);
    expect(final.best).toMatchObject(played);
    expect(final.playedScore).toBe(final.score);
    expect(final.review?.score).toBe(final.score);
  }
  expect(offer.final.kind).toBe('brilliant');
  expect(offer.final.review?.motif).toBe('sacrifice');
  expect(capture.final.kind ?? capture.final.estimate).toBe('best');
  expect(capture.final.review?.motif).toBeUndefined();
});
