export type LearningProgressSnapshot = {
  puzzleRating: number;
  puzzleStreak: number;
  puzzleBestStreak: number;
  solvedPuzzleIds: string[];
  failedPuzzleIds: string[];
  completedLessonIds: string[];
  updatedAt: string; // ISO timestamp
};

export type LearningProgressRow = {
  user_id: string;
  puzzle_rating: number;
  puzzle_streak: number;
  puzzle_best_streak: number;
  solved_puzzle_ids: string[];
  failed_puzzle_ids: string[];
  completed_lesson_ids: string[];
  updated_at: string;
};

export function rowToSnapshot(row: LearningProgressRow): LearningProgressSnapshot {
  return {
    puzzleRating: row.puzzle_rating,
    puzzleStreak: row.puzzle_streak,
    puzzleBestStreak: row.puzzle_best_streak,
    solvedPuzzleIds: Array.isArray(row.solved_puzzle_ids) ? row.solved_puzzle_ids : [],
    failedPuzzleIds: Array.isArray(row.failed_puzzle_ids) ? row.failed_puzzle_ids : [],
    completedLessonIds: Array.isArray(row.completed_lesson_ids) ? row.completed_lesson_ids : [],
    updatedAt: row.updated_at || new Date(0).toISOString(),
  };
}

export function snapshotToRow(userId: string, snap: LearningProgressSnapshot): LearningProgressRow {
  return {
    user_id: userId,
    puzzle_rating: Math.max(100, Math.min(3500, Math.round(snap.puzzleRating))),
    puzzle_streak: Math.max(0, Math.round(snap.puzzleStreak)),
    puzzle_best_streak: Math.max(0, Math.round(snap.puzzleBestStreak)),
    solved_puzzle_ids: Array.from(new Set(snap.solvedPuzzleIds)),
    failed_puzzle_ids: Array.from(new Set(snap.failedPuzzleIds)),
    completed_lesson_ids: Array.from(new Set(snap.completedLessonIds)),
    updated_at: snap.updatedAt || new Date().toISOString(),
  };
}

/**
 * Hợp nhất dữ liệu khách (localStorage) và dữ liệu đám mây (Supabase) không làm mất tiến độ:
 * - solvedPuzzleIds & completedLessonIds: hợp nhất tập hợp (union)
 * - failedPuzzleIds: hợp nhất nhưng tự loại bỏ các bài đã được giải đúng (nằm trong solvedPuzzleIds)
 * - puzzleBestStreak: lấy giá trị cao nhất
 * - puzzleRating & puzzleStreak: ưu tiên bản ghi mới hơn theo updatedAt
 */
export function mergeLearningProgress(
  local: LearningProgressSnapshot,
  cloud: LearningProgressSnapshot | null,
): LearningProgressSnapshot {
  if (!cloud) return { ...local };

  const solvedSet = new Set<string>([...cloud.solvedPuzzleIds, ...local.solvedPuzzleIds]);
  const completedSet = new Set<string>([...cloud.completedLessonIds, ...local.completedLessonIds]);
  const failedSet = new Set<string>([...cloud.failedPuzzleIds, ...local.failedPuzzleIds]);
  for (const id of solvedSet) {
    failedSet.delete(id);
  }

  const localTime = Date.parse(local.updatedAt) || 0;
  const cloudTime = Date.parse(cloud.updatedAt) || 0;
  const preferLocal =
    localTime > cloudTime ||
    (localTime === cloudTime && local.solvedPuzzleIds.length > cloud.solvedPuzzleIds.length);

  const puzzleBestStreak = Math.max(local.puzzleBestStreak, cloud.puzzleBestStreak);
  const puzzleStreak = preferLocal ? local.puzzleStreak : cloud.puzzleStreak;
  const puzzleRating = preferLocal ? local.puzzleRating : cloud.puzzleRating;

  return {
    puzzleRating,
    puzzleStreak,
    puzzleBestStreak: Math.max(puzzleBestStreak, puzzleStreak),
    solvedPuzzleIds: Array.from(solvedSet),
    failedPuzzleIds: Array.from(failedSet),
    completedLessonIds: Array.from(completedSet),
    updatedAt: new Date(Math.max(localTime, cloudTime, Date.now())).toISOString(),
  };
}

export type SyncClient = {
  fetchProgress: (userId: string) => Promise<LearningProgressSnapshot | null>;
  upsertProgress: (userId: string, snap: LearningProgressSnapshot) => Promise<void>;
};

export function createDebouncedSync(
  client: SyncClient,
  delayMs = 1500,
): {
  schedule: (userId: string, snap: LearningProgressSnapshot, onStatus?: (s: 'saving' | 'saved' | 'error') => void) => void;
  cancel: () => void;
} {
  let timer: ReturnType<typeof setTimeout> | null = null;

  return {
    schedule(userId, snap, onStatus) {
      if (timer) clearTimeout(timer);
      onStatus?.('saving');
      timer = setTimeout(() => {
        timer = null;
        client.upsertProgress(userId, snap).then(
          () => onStatus?.('saved'),
          () => onStatus?.('error'),
        );
      }, delayMs);
    },
    cancel() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    },
  };
}
