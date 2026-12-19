/**
 * Local, disposable Nhật Nguyệt rehearsal. No clock, storage, authentication,
 * network or billing. Caller-supplied rolls and hypothetical match results
 * are NEVER proof of play and must never be sent to a reward/wallet service.
 */
export type Banner = 'sun' | 'moon';
type Sides = Record<Banner, number>;
type MatchMode = 'basic' | 'weird' | 'bot';

export const SEASON_DAYS = 14;
export const PUZZLE_MARKS = 30;
export const MARKS_PER_STAR = 150;
export const WPOINT_PER_STAR = 250;
export const WPOINT_STAR_CAP = 10;
export const DUPLICATE_MARKS = 30;
export const DAILY_RANK_CAP = 300;
export const DAILY_BOT_CAP = 100;
export const BOT_WIN_MARKS = 25;
export const RANK_MIN_MARKS = 10;
export const RANK_MAX_MARKS = 20;
// Draft amount only. Chest contents are not approved: count unopened chests.
export const PREVIEW_WPOINT_PRIZE = 100;

export const LOGIN_REWARDS = [
  { sunMarks: 0,   moonMarks: 100, sunStars: 0, moonStars: 1, wpoint: 0 },
  { sunMarks: 100, moonMarks: 0,   sunStars: 1, moonStars: 0, wpoint: 0 },
  { sunMarks: 150, moonMarks: 150, sunStars: 0, moonStars: 0, wpoint: 0 },
  { sunMarks: 50,  moonMarks: 50,  sunStars: 2, moonStars: 2, wpoint: 0 },
  { sunMarks: 0,   moonMarks: 0,   sunStars: 1, moonStars: 0, wpoint: 2000 },
  { sunMarks: 0,   moonMarks: 0,   sunStars: 0, moonStars: 1, wpoint: 2000 },
  { sunMarks: 0,   moonMarks: 0,   sunStars: 3, moonStars: 3, wpoint: 1 },
] as const;

const BASE_ODDS = {
  avatarFrame: 20, avatar: 5, keepsake: 5, commonChest: 15,
  rareChest: 10, wpoint: 40, epicChest: 4, fullSkin: 1,
};
export type Reward = keyof typeof BASE_ODDS;
export type PreviewState = {
  day: number;
  loginDays: number[];
  solved: string[];
  marks: Sides;
  stars: Sides;
  wpoint: number;
  wpointExchanges: number;
  freeClaimed: boolean;
  pity: Sides;
  pulls: Sides;
  owned: string[];
  chests: { commonChest: number; rareChest: number; epicChest: number };
  lastDraw: { banner: Banner; reward: Reward; duplicate: boolean } | null;
  todayBotMarks: number;
  todayRankMarks: number;
  lastMatch: { mode: MatchMode; banner: Banner; marks: number } | null;
};

export type PreviewAction =
  | { type: 'advance' }
  | { type: 'login'; day: number }
  | { type: 'solve'; banner: Banner; number: number }
  | { type: 'exchange'; banner: Banner; source: 'free' | 'marks' | 'wpoint' }
  | { type: 'match'; banner: Banner; mode: MatchMode; roll: number }
  | { type: 'draw'; banner: Banner; roll: number }
  | { type: 'reset' };

export function createPreview(): PreviewState {
  return {
    day: 1, loginDays: [], solved: [], owned: [], freeClaimed: false,
    wpoint: 0, wpointExchanges: 0, marks: { sun: 0, moon: 0 }, stars: { sun: 0, moon: 0 },
    pity: { sun: 0, moon: 0 }, pulls: { sun: 0, moon: 0 },
    chests: { commonChest: 0, rareChest: 0, epicChest: 0 },
    todayBotMarks: 0, todayRankMarks: 0, lastDraw: null, lastMatch: null,
  };
}

/** Percent for the NEXT draw. Pity counts consecutive misses, not total pulls. */
export function nextOdds(pity: number): Record<Reward, number> {
  if (pity >= 69) {
    return {
      avatarFrame: 0, avatar: 0, keepsake: 0, commonChest: 0,
      rareChest: 0, wpoint: 0, epicChest: 0, fullSkin: 100,
    };
  }
  // Preview policy: fund soft pity solely from the Wpoint bucket.
  const boost = Math.max(0, pity - 58);
  return { ...BASE_ODDS, wpoint: BASE_ODDS.wpoint - boost, fullSkin: BASE_ODDS.fullSkin + boost };
}

function rollReward(pity: number, roll: number): Reward {
  const chances = nextOdds(pity);
  let cumulative = 0;
  for (const key of Object.keys(chances) as Reward[]) {
    cumulative += chances[key];
    if (roll < cumulative / 100) return key;
  }
  throw new Error('Preview odds must cover 100%');
}

const add = (pair: Sides, side: Banner, amount: number): Sides =>
  ({ ...pair, [side]: pair[side] + amount });

export function previewReducer(state: PreviewState, action: PreviewAction): PreviewState {
  if (action.type === 'reset') return createPreview();
  if (action.type === 'advance') {
    if (state.day >= SEASON_DAYS) return state;
    return { ...state, day: state.day + 1, todayBotMarks: 0, todayRankMarks: 0, lastMatch: null };
  }

  if (action.type === 'login') {
    const reward = LOGIN_REWARDS[state.loginDays.length];
    if (action.day !== state.day || !reward || state.loginDays.includes(action.day)) return state;
    return {
      ...state,
      loginDays: [...state.loginDays, action.day],
      wpoint: state.wpoint + reward.wpoint,
      marks: { sun: state.marks.sun + reward.sunMarks, moon: state.marks.moon + reward.moonMarks },
      stars: { sun: state.stars.sun + reward.sunStars, moon: state.stars.moon + reward.moonStars },
    };
  }

  const { banner } = action;
  if (banner !== 'sun' && banner !== 'moon') return state;
  if (action.type === 'solve') {
    const id = banner + action.number;
    if (!Number.isInteger(action.number) || action.number < 1 || action.number > 20 || state.solved.includes(id)) return state;
    return { ...state, solved: [...state.solved, id], marks: add(state.marks, banner, PUZZLE_MARKS) };
  }

  if (action.type === 'exchange') {
    const stars = add(state.stars, banner, 1);
    if (action.source === 'free' && !state.freeClaimed) {
      return { ...state, stars, freeClaimed: true };
    }
    if (action.source === 'marks' && state.marks[banner] >= MARKS_PER_STAR) {
      return { ...state, stars, marks: add(state.marks, banner, -MARKS_PER_STAR) };
    }
    if (action.source === 'wpoint' && state.wpoint >= WPOINT_PER_STAR && state.wpointExchanges < WPOINT_STAR_CAP) {
      return { ...state, stars, wpoint: state.wpoint - WPOINT_PER_STAR, wpointExchanges: state.wpointExchanges + 1 };
    }
    return state;
  }

  const { roll } = action;
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) return state;
  if (action.type === 'match') {
    // The tester selects the hypothetical payout side. No real mode mapping.
    const { mode } = action;
    if (mode !== 'basic' && mode !== 'weird' && mode !== 'bot') return state;
    const bot = mode === 'bot';
    const today = bot ? 'todayBotMarks' : 'todayRankMarks';
    const remaining = (bot ? DAILY_BOT_CAP : DAILY_RANK_CAP) - state[today];
    if (remaining <= 0) return state;
    const earned = bot ? BOT_WIN_MARKS : RANK_MIN_MARKS + Math.floor(roll * (RANK_MAX_MARKS - RANK_MIN_MARKS + 1));
    const marks = Math.min(earned, remaining);
    return {
      ...state,
      [today]: state[today] + marks,
      marks: add(state.marks, banner, marks),
      lastMatch: { banner, mode, marks },
    };
  }

  if (action.type !== 'draw' || state.stars[banner] < 1) return state;
  const reward = rollReward(state.pity[banner], roll);
  const next = {
    ...state,
    stars: add(state.stars, banner, -1),
    pulls: add(state.pulls, banner, 1),
    pity: { ...state.pity, [banner]: reward === 'fullSkin' ? 0 : state.pity[banner] + 1 },
    lastDraw: { banner, reward, duplicate: false },
  };
  if (reward === 'wpoint') return { ...next, wpoint: state.wpoint + PREVIEW_WPOINT_PRIZE };
  if (reward === 'commonChest' || reward === 'rareChest' || reward === 'epicChest') {
    return { ...next, chests: { ...state.chests, [reward]: state.chests[reward] + 1 } };
  }
  const item = banner + ':' + reward;
  if (state.owned.includes(item)) {
    return { ...next, marks: add(state.marks, banner, DUPLICATE_MARKS), lastDraw: { banner, reward, duplicate: true } };
  }
  return { ...next, owned: [...state.owned, item] };
}
