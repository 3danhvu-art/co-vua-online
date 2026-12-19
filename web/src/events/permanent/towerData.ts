export type TowerBand = 'lava' | 'ice' | 'disaster' | 'boss';

export type TowerFloor = {
  number: number;
  band: TowerBand;
  /** Index into getChallenges('weird-mastery'); absent while the floor's puzzle is not written yet. */
  challengeIndex?: number;
  /** The last floor is a match against the Weird bot, not a fixed puzzle. */
  bot?: boolean;
};

export const TOWER_EVENT_ID = 'weird-mastery';
export const TOWER_REWARD_FLOORS = [4, 8, 11, 12] as const;

/** 12 floors: Lava 1-4, Ice 5-8, Disaster 9-11, boss 12. Floors 1-3 reuse the three authored Weird challenges. */
export const TOWER_FLOORS: readonly TowerFloor[] = Array.from({ length: 12 }, (_, i) => {
  const number = i + 1;
  const band: TowerBand = number <= 4 ? 'lava' : number <= 8 ? 'ice' : number <= 11 ? 'disaster' : 'boss';
  return {
    number,
    band,
    ...(number <= 3 ? { challengeIndex: i } : {}),
    ...(number === 12 ? { bot: true } : {}),
  };
});

export type TowerProgress = { stars: Readonly<Record<string, 1 | 2 | 3>> };

const KEY = 'co-vua:weird-tower';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

export function loadTowerProgress(store: Store): TowerProgress {
  try {
    const raw = JSON.parse(store.getItem(KEY) ?? 'null') as { stars?: unknown } | null;
    const stars: Record<string, 1 | 2 | 3> = {};
    if (raw && raw.stars && typeof raw.stars === 'object') {
      for (const [id, value] of Object.entries(raw.stars as Record<string, unknown>)) {
        if (value === 1 || value === 2 || value === 3) stars[id] = value;
      }
    }
    return { stars };
  } catch {
    return { stars: {} };
  }
}

export function starsFor(wrongTries: number): 1 | 2 | 3 {
  return wrongTries === 0 ? 3 : wrongTries <= 2 ? 2 : 1;
}

/** Keeps the best result; a later, worse run never lowers it. */
export function recordTowerClear(store: Store, progress: TowerProgress, challengeId: string, wrongTries: number): TowerProgress {
  const earned = starsFor(wrongTries);
  const best = Math.max(progress.stars[challengeId] ?? 0, earned) as 1 | 2 | 3;
  const next = { stars: { ...progress.stars, [challengeId]: best } };
  try {
    store.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the clear still shows until the page closes.
  }
  return next;
}

export function floorCleared(floor: TowerFloor, ids: readonly string[], progress: TowerProgress): boolean {
  if (floor.challengeIndex === undefined) return false;
  const id = ids[floor.challengeIndex];
  return id !== undefined && progress.stars[id] !== undefined;
}

/** First playable floor not cleared yet; the boss floor once every written floor is clear. */
export function nextTowerFloor(ids: readonly string[], progress: TowerProgress): TowerFloor {
  return TOWER_FLOORS.find((floor) => floor.challengeIndex !== undefined && ids[floor.challengeIndex] !== undefined && !floorCleared(floor, ids, progress))
    ?? TOWER_FLOORS[TOWER_FLOORS.length - 1];
}

export function clearedCount(ids: readonly string[], progress: TowerProgress): number {
  return TOWER_FLOORS.filter((floor) => floorCleared(floor, ids, progress)).length;
}
