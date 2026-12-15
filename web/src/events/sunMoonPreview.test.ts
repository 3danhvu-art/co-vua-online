import { describe, expect, it } from 'vitest';
import {
  createPreview, nextOdds, previewReducer, PREVIEW_WPOINT_PRIZE,
  type PreviewAction, type PreviewState, type Banner,
} from './sunMoonPreview';

function session(initial: PreviewState = createPreview()) {
  let state = initial;
  return {
    get state() { return state; },
    act(action: PreviewAction) { state = previewReducer(state, action); return state; },
    draw(banner: Banner, roll: number) {
      return this.act({ type: 'draw', banner, roll }).lastDraw;
    },
    claim() { this.act({ type: 'login', day: state.day }); },
  };
}

describe('local Sun/Moon preview (no account, clock, persistence or real balance)', () => {
  it('claims seven milestones in order on distinct simulated days, with no make-up claims', () => {
    const s = session();
    for (let i = 1; i <= 7; i++) {
      const day = 2 * i - 1;
      s.claim();
      const claimed = s.state;
      expect(claimed.day).toBe(day);
      expect(s.act({ type: 'login', day })).toBe(claimed);
      s.act({ type: 'advance' });
      const skipped = s.state;
      expect(s.act({ type: 'login', day })).toBe(skipped);
      if (i < 7) s.act({ type: 'advance' });
    }
    const end = s.state;
    expect(end).toMatchObject({
      day: 14, loginDays: [1, 3, 5, 7, 9, 11, 13],
      marks: { sun: 300, moon: 300 }, stars: { sun: 7, moon: 7 }, wpoint: 4001,
    });
    expect(s.act({ type: 'login', day: 14 })).toBe(end);
    expect(s.act({ type: 'advance' })).toBe(end);
  });

  it('rewards each puzzle once in its own currency; exchanges only matching marks', () => {
    const s = session();
    for (const number of [0, 1.5, 21, NaN]) {
      const before = s.state;
      expect(s.act({ type: 'solve', banner: 'sun', number })).toBe(before);
    }
    for (const banner of ['sun', 'moon'] as const) {
      for (let number = 1; number <= 20; number++) {
        const action = { type: 'solve', banner, number } as const;
        const earned = s.act(action);
        expect(s.act(action)).toBe(earned);
      }
      expect(s.state.marks[banner]).toBe(600);
      if (banner === 'sun') {
        const before = s.state;
        expect(s.act({ type: 'exchange', banner: 'moon', source: 'marks' })).toBe(before);
      }
    }
    expect(s.state.solved).toHaveLength(40);
    s.act({ type: 'exchange', banner: 'moon', source: 'marks' });
    expect(s.state.marks).toEqual({ sun: 600, moon: 450 });
    expect(s.state.stars).toEqual({ sun: 0, moon: 1 });
  });

  it('applies both shop caps globally across banners and days, without consuming nonexistent funds', () => {
    const s = session();
    const start = s.state;
    expect(s.act({ type: 'exchange', banner: 'sun', source: 'wpoint' })).toBe(start);
    s.act({ type: 'exchange', banner: 'moon', source: 'free' });
    for (let i = 1; i <= 6; i++) {
      s.claim();
      s.act({ type: 'advance' });
    }
    for (let i = 0; i < 10; i++) {
      s.act({ type: 'exchange', banner: i % 2 ? 'moon' : 'sun', source: 'wpoint' });
    }
    const atCap = s.state;
    expect(atCap).toMatchObject({ wpoint: 1500, wpointExchanges: 10, freeClaimed: true, stars: { sun: 9, moon: 10 } });
    expect(s.act({ type: 'exchange', banner: 'sun', source: 'wpoint' })).toBe(atCap);
    expect(s.act({ type: 'exchange', banner: 'sun', source: 'free' })).toBe(atCap);
  });

  it('clips both ranked modes together at 300; four bot wins separately give 100; a new day resets both', () => {
    const s = session();
    const rank = { type: 'match', mode: 'basic', banner: 'sun', roll: 0.999 } as const;
    const bot = { type: 'match', mode: 'bot', banner: 'moon', roll: 0 } as const;
    for (let i = 0; i < 14; i++) s.act(rank);
    s.act({ ...rank, mode: 'weird', banner: 'moon', roll: 0 });
    expect(s.state.lastMatch?.marks).toBe(10);
    s.act(rank);
    expect(s.state.lastMatch?.marks).toBe(10);
    for (let i = 0; i < 4; i++) s.act(bot);
    const capped = s.state;
    expect(capped).toMatchObject({ todayBotMarks: 100, todayRankMarks: 300, marks: { sun: 290, moon: 110 } });
    expect(s.act({ ...rank, mode: 'weird' })).toBe(capped);
    expect(s.act(bot)).toBe(capped);
    s.act({ type: 'advance' });
    expect(s.state).toMatchObject({ todayBotMarks: 0, todayRankMarks: 0, lastMatch: null, marks: capped.marks });
    s.act(rank);
    expect(s.state.todayRankMarks).toBe(20);
  });

  it('does not roll with missing stars or malformed random values, and resets the whole local run', () => {
    const s = session();
    const start = s.state;
    expect(s.act({ type: 'draw', banner: 'moon', roll: 0 })).toBe(start);
    s.claim();
    const paid = s.state;
    for (const roll of [-0.01, 1, NaN, Infinity]) {
      expect(s.act({ type: 'draw', banner: 'moon', roll })).toBe(paid);
      expect(s.act({ type: 'match', banner: 'moon', mode: 'weird', roll })).toBe(paid);
    }
    s.draw('moon', 0);
    expect(s.act({ type: 'reset' })).toEqual(createPreview());
    expect(start).toEqual(createPreview());
  });

  it('keeps totals at 100% through soft pity, matching the odds actually sampled', () => {
    expect(nextOdds(0)).toEqual({
      avatarFrame: 20, avatar: 5, keepsake: 5, commonChest: 15,
      rareChest: 10, wpoint: 40, epicChest: 4, fullSkin: 1,
    });
    for (let misses = 0; misses < 70; misses++) {
      const odds = nextOdds(misses);
      expect(Object.values(odds).reduce((a, b) => a + b)).toBe(100);
      expect(odds.fullSkin).toBe(misses === 69 ? 100 : Math.max(1, misses - 57));
      const seed = { ...createPreview(), stars: { sun: 1, moon: 0 }, pity: { sun: misses, moon: 0 } };
      const tally: Record<string, number> = {};
      for (let i = 0; i < 100; i++) {
        const reward = previewReducer(seed, { type: 'draw', banner: 'sun', roll: i / 100 }).lastDraw!.reward;
        tally[reward] = (tally[reward] ?? 0) + 1;
      }
      for (const [key, value] of Object.entries(odds)) expect(tally[key] ?? 0).toBe(value);
    }
  });

  it('guarantees the correct colour on draw 70, keeps the other counter and resets early hits', () => {
    const s = session({ ...createPreview(), stars: { sun: 70, moon: 2 } });
    s.draw('moon', 0.65);
    for (let i = 1; i < 70; i++) s.draw('sun', 0.65);
    expect(s.state.pity).toEqual({ sun: 69, moon: 1 });
    expect(s.draw('sun', 0)).toEqual({ banner: 'sun', reward: 'fullSkin', duplicate: false });
    expect(s.state.pity).toEqual({ sun: 0, moon: 1 });
    expect(s.draw('moon', 0.99)).toEqual({ banner: 'moon', reward: 'fullSkin', duplicate: false });
    expect(s.state.owned).toEqual(['sun:fullSkin', 'moon:fullSkin']);
    expect(s.state.pulls).toEqual({ sun: 70, moon: 2 });
    expect(s.state.pity).toEqual({ sun: 0, moon: 0 });
    expect(s.state.stars).toEqual({ sun: 0, moon: 0 });
  });

  it('refunds duplicates of unique items only and allows repeat chests and WP', () => {
    const s = session({ ...createPreview(), stars: { sun: 16, moon: 0 } });
    for (const roll of [0, 0.20, 0.25, 0.99]) {
      expect(s.draw('sun', roll)?.duplicate).toBe(false);
      expect(s.draw('sun', roll)?.duplicate).toBe(true);
    }
    expect(s.state.owned).toHaveLength(4);
    for (const roll of [0.30, 0.45, 0.95, 0.55]) {
      for (let i = 0; i < 2; i++) expect(s.draw('sun', roll)?.duplicate).toBe(false);
    }
    expect(s.state.marks).toEqual({ sun: 120, moon: 0 });
    expect(s.state.chests).toEqual({ commonChest: 2, rareChest: 2, epicChest: 2 });
    expect(s.state.wpoint).toBe(2 * PREVIEW_WPOINT_PRIZE);
  });

  it('reproduces 61 priority-banner pulls before recycling in the hypothetical 14-day maximum', () => {
    const s = session();
    for (let day = 1; day <= 14; day++) {
      if (day > 1) s.act({ type: 'advance' });
      s.claim();
      for (let i = 0; i < 20; i++) s.act({ type: 'match', mode: 'basic', banner: 'sun', roll: 0.5 });
      for (let i = 0; i < 4; i++) s.act({ type: 'match', mode: 'bot', banner: 'sun', roll: 0 });
    }
    for (let i = 1; i <= 20; i++) {
      for (const banner of ['sun','moon'] as const) s.act({ type: 'solve', banner, number: i });
    }
    expect(s.state.marks).toEqual({ sun: 6500, moon: 900 });
    for (let i = 0; i < 44; i++) s.act({ type: 'exchange', banner: 'sun', source: 'marks' });
    for (let i = 0; i < 10; i++) s.act({ type: 'exchange', banner: 'sun', source: 'wpoint' });
    s.act({ type: 'exchange', banner: 'sun', source: 'free' });
    expect(s.state.stars).toEqual({ sun: 61, moon: 7 });
    expect(s.state.marks.sun).toBe(50);
  });
});
