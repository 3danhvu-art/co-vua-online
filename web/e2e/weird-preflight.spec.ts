import { expect, test } from '@playwright/test';
import { DECK_PRESETS, PRESETS, presetFor, replayWeird, type BotLevel, type WeirdAction } from 'shared';
import { signInTestProfile } from './auth';

type Stats = {
  request: { at: number; keys: string[]; hasPrivateBoardHistory: boolean; hasWeatherRng: boolean } | null;
  saved: { at: number; moves: WeirdAction[] } | null;
  reviewWorkers: number;
};

for (const level of ['easy', 'medium', 'hard'] as const satisfies readonly BotLevel[]) {
  test(`Weird Bot ${level}: Worker thật đi hợp lệ, không khởi chạy Review khi đang đấu`, async ({ page }) => {
    const white = presetFor('w', PRESETS[0]);
    const black = presetFor('b', PRESETS[2]);
    const seed = 7;
    const decks = { w: DECK_PRESETS[0].deck, b: DECK_PRESETS[1].deck };
    const saved = { v: 1, cardRules: 3, level, human: 'b', white, black, seed, decks, moves: [] };
    await page.addInitScript(() => {
      const stats: Stats = { request: null, saved: null, reviewWorkers: 0 };
      Object.assign(window, { releasePreflightStats: stats });
      const NativeWorker = window.Worker;
      window.Worker = class extends NativeWorker {
        private readonly bot: boolean;
        constructor(url: string | URL, options?: WorkerOptions) {
          super(url, options);
          this.bot = String(url).includes('/weird/bot.worker');
          if (String(url).includes('/weird/analysis.worker')) stats.reviewWorkers++;
        }
        postMessage(data: { snapshot?: Record<string, unknown> }) {
          if (this.bot && data.snapshot && !stats.request) {
            const snapshot = data.snapshot;
            stats.request = {
              at: performance.now(), keys: Object.keys(snapshot).sort(),
              hasPrivateBoardHistory: 'seen' in snapshot,
              hasWeatherRng: !!snapshot.weather && Object.hasOwn(snapshot.weather as object, 'rng'),
            };
          }
          super.postMessage(data);
        }
      };
      const nativeSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        nativeSet.call(this, key, value);
        if (key === 'co-vua:weird-may' && stats.request && !stats.saved) {
          const data = JSON.parse(value) as { moves?: WeirdAction[] };
          if (data.moves?.length) stats.saved = { at: performance.now(), moves: data.moves };
        }
      };
    });
    await page.goto('/');
    await signInTestProfile(page);
    await page.evaluate((value) => {
      localStorage.setItem('wc-locale', 'vi');
      localStorage.setItem('wc:tour:weird-match', '1');
      localStorage.setItem('wc:tour:account:e2e-player', '1');
      localStorage.setItem('co-vua:weird-may', JSON.stringify(value));
    }, saved);
    await page.goto('/weird-bot');
    const read = () => page.evaluate(() => (window as unknown as { releasePreflightStats: Stats }).releasePreflightStats);
    await expect.poll(async () => (await read()).saved !== null, { timeout: 12_000 }).toBe(true);
    const observed = await read();
    expect(observed.reviewWorkers).toBe(0);
    expect(observed.request).toMatchObject({ hasPrivateBoardHistory: false, hasWeatherRng: false,
      keys: ['board','cards','castling','ep','extra','fullmove','halfmove','turn','weather'] });
    expect(observed.saved).not.toBeNull();
    const elapsed = observed.saved!.at - observed.request!.at;
    expect(elapsed).toBeGreaterThanOrEqual(490); // Startup is measured by the hook before postMessage.
    expect(elapsed).toBeLessThan(8_500); // Allow rendering and scheduler jitter on the runner.
    const replay = replayWeird({ w: white, b: black }, observed.saved!.moves, seed, decks, 3);
    expect(replay.played).toHaveLength(observed.saved!.moves.length);
    console.log(JSON.stringify({ preflight: 'bot-ui', level, elapsed: Math.round(elapsed), actions: observed.saved!.moves,
      reviewWorkers: observed.reviewWorkers }));
  });
}
