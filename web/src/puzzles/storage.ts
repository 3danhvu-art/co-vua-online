export type PuzzleProgress = {
  rating: number;
  streak: number;
  bestStreak: number;
  solvedIds: string[];
  failedIds: string[];
};

const DEFAULT_PROGRESS: PuzzleProgress = {
  rating: 800,
  streak: 0,
  bestStreak: 0,
  solvedIds: [],
  failedIds: [],
};

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'co-vua:puzzles';

export function loadPuzzleProgress(store: Store): PuzzleProgress {
  try {
    const raw = JSON.parse(store.getItem(KEY) ?? 'null') as Partial<PuzzleProgress> | null;
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_PROGRESS, solvedIds: [], failedIds: [] };
    return {
      rating: typeof raw.rating === 'number' && Number.isFinite(raw.rating) ? Math.round(raw.rating) : 800,
      streak: typeof raw.streak === 'number' && raw.streak >= 0 ? Math.floor(raw.streak) : 0,
      bestStreak: typeof raw.bestStreak === 'number' && raw.bestStreak >= 0 ? Math.floor(raw.bestStreak) : 0,
      solvedIds: Array.isArray(raw.solvedIds) ? raw.solvedIds.filter((id): id is string => typeof id === 'string') : [],
      failedIds: Array.isArray(raw.failedIds) ? raw.failedIds.filter((id): id is string => typeof id === 'string') : [],
    };
  } catch {
    return { ...DEFAULT_PROGRESS, solvedIds: [], failedIds: [] };
  }
}

export function savePuzzleProgress(store: Store, progress: PuzzleProgress): void {
  try {
    store.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Trình duyệt chặn lưu: vẫn giải bài được.
  }
}
