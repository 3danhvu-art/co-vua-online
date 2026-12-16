import { test, expect } from '@playwright/test';
import { canShowWeirdPublicScore, playAction, weirdHintSnapshot, weirdPublicSnapshot, weirdStatus, type WeirdAction } from 'shared';
import { start } from '../../shared/training/selfplay/phase51/games';
import { signInTestProfile } from './auth';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';

test('Đo nhịp khung hình và thời gian phản hồi các Worker Weird', async ({ browser, page }) => {
  test.skip(process.env.WEIRD_BENCH !== '1', 'Đo riêng trên CPU rảnh');
  test.setTimeout(120_000);
  const data = readFileSync(resolve(process.cwd(), '../shared/training/selfplay/phase55/games.jsonl.gz'));
  const games: { id: number; actions: WeirdAction[]; climate: string; current: string }[] =
    gunzipSync(data).toString().trim().split('\n').map(s => JSON.parse(s));
  await page.goto('/');
  await signInTestProfile(page);
  await page.evaluate(() => {
    localStorage.setItem('wc-locale', 'vi');
    localStorage.setItem('wc:tour:weird-match', '1');
    localStorage.setItem('wc:tour:account:e2e-player', '1');
  });
  for (const climate of ['ice', 'lava', 'disaster']) {
    const game = games.find(g => g.current === 'w' && g.climate === climate)!;
    const { info, state: initial } = start(game.id, 3);
    let state = initial;
    const moves: WeirdAction[] = [];
    for (const action of game.actions) {
      if (state.weather!.ply >= 12 && canShowWeirdPublicScore(state) && !state.cards?.turnCard && state.extra === null) break;
      const step = playAction(state, action);
      if (!step || step === 'forbidden') throw Error('Invalid replay');
      state = step.state;
      moves.push(action);
    }
    expect(weirdStatus(state).over).toBe(false);
    expect(canShowWeirdPublicScore(state)).toBe(true);
    const load = (color: 'w' | 'b') => Object.fromEntries(initial.board.flatMap(p =>
      p?.color === color && p.abilities.length ? [[p.id, p.abilities]] : []));
    await page.evaluate(save => localStorage.setItem('co-vua:weird-chung-may', JSON.stringify(save)),
      { v: 3, cardRules: 3, white: load('w'), black: load('b'), seed: info.seed, decks: initial.cards!.lists, moves });
    await page.goto('/weird');
    await expect(page.locator('.wcb-frame')).toBeVisible();
    await expect(page.getByRole('meter', { name: 'Đánh giá thế cờ' })).toBeVisible();
    // Cho lượt phân tích tự động và chuyển cảnh lúc tải trang kết thúc trước khi lấy mẫu.
    await page.waitForTimeout(2500);
    const tests = [
      { mode: 'idle', worker: '', request: null },
      { mode: 'meter', worker: 'public', request: { mode: 'public', state: weirdPublicSnapshot(state) } },
      { mode: 'bot', worker: 'bot', request: { id: 1, level: 'hard', snapshot: weirdHintSnapshot(state) } },
      { mode: 'review', worker: 'analysis', request: { mode: 'review', state, played: game.actions[moves.length], progress: true } },
    ];
    for (const item of tests) {
      const metrics = await page.evaluate(async ({ worker, request }) => {
        const ctor = worker && (await import('/src/weird/' + worker + '.worker.ts?worker')).default;
        const frames: number[] = [];
        let last = await new Promise<number>(resolve => requestAnimationFrame(resolve));
        let raf = 0;
        function frame(time: number) {
          frames.push(time - last);
          last = time;
          raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);
        const t0 = performance.now();
        let firstMs: number | null = null;
        let depth: number | null = null;
        try {
          if (!ctor) await new Promise(resolve => setTimeout(resolve, 1500));
          else await new Promise<void>((resolve, reject) => {
            const instance: Worker = new ctor();
            instance.onerror = e => { instance.terminate(); reject(Error(e.message)); };
            instance.onmessage = ({ data }) => {
              firstMs ??= Math.round(performance.now() - t0);
              if (data.preview || data.searching) return;
              instance.terminate();
              depth = data.depth ?? null;
              if (worker === 'bot' ? !data.actions?.length && !data.candidates?.length : !depth) reject(Error('Empty result'));
              else resolve();
            };
            instance.postMessage(request);
          });
          const ms = Math.round(performance.now() - t0);
          await new Promise(resolve => requestAnimationFrame(resolve));
          frames.sort((a,b) => a-b);
          const fps = 1000 * frames.length / frames.reduce((a,b) => a+b, 0);
          return { ms, firstMs, depth, fps: +fps.toFixed(1), frames: frames.length,
            p95FrameMs: +frames[Math.ceil(frames.length * .95) - 1].toFixed(1), over50ms: frames.filter(t => t > 50).length };
        } finally { cancelAnimationFrame(raf); }
      }, item);
      console.log(JSON.stringify({ browser: browser.version(), climate, id: game.id, ply: state.weather!.ply, mode: item.mode, ...metrics }));
    }
  }
});
