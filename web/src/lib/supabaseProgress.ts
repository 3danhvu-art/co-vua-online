import type { SupabaseClient } from '@supabase/supabase-js';
import { loadCourseProgress, saveCourseProgress } from '../courses/storage';
import { loadPuzzleProgress, savePuzzleProgress } from '../puzzles/storage';
import {
  type LearningProgressRow,
  type LearningProgressSnapshot,
  mergeLearningProgress,
  rowToSnapshot,
  snapshotToRow,
  type SyncClient,
} from './progressSync';
import { supabase } from './supabase';

export type ProgressStore = Pick<Storage, 'getItem' | 'setItem'>;

const UPDATED_AT_KEY = 'co-vua:progress-updated-at';

const mergeListeners = new Set<(snap: LearningProgressSnapshot) => void>();

export function onProgressMerged(listener: (snap: LearningProgressSnapshot) => void): () => void {
  mergeListeners.add(listener);
  return () => {
    mergeListeners.delete(listener);
  };
}

export function loadProgressUpdatedAt(store: ProgressStore = localStorage): string | null {
  try {
    const raw = store.getItem(UPDATED_AT_KEY);
    if (!raw) return null;
    return Number.isFinite(Date.parse(raw)) ? raw : null;
  } catch {
    return null;
  }
}

export function touchProgressUpdatedAt(
  store: ProgressStore = localStorage,
  iso: string = new Date().toISOString(),
): string {
  try {
    store.setItem(UPDATED_AT_KEY, iso);
  } catch {
    // Trình duyệt chặn localStorage: vẫn chạy tiếp an toàn.
  }
  return iso;
}

export function buildLocalSnapshot(store: ProgressStore = localStorage): LearningProgressSnapshot {
  const puzzle = loadPuzzleProgress(store);
  const course = loadCourseProgress(store);
  const updatedAt = loadProgressUpdatedAt(store) ?? new Date(0).toISOString();
  return {
    puzzleRating: puzzle.rating,
    puzzleStreak: puzzle.streak,
    puzzleBestStreak: puzzle.bestStreak,
    solvedPuzzleIds: puzzle.solvedIds,
    failedPuzzleIds: puzzle.failedIds,
    completedLessonIds: course.completedIds,
    updatedAt,
  };
}

export function applySnapshotToLocal(
  snap: LearningProgressSnapshot,
  store: ProgressStore = localStorage,
): void {
  savePuzzleProgress(store, {
    rating: snap.puzzleRating,
    streak: snap.puzzleStreak,
    bestStreak: snap.puzzleBestStreak,
    solvedIds: snap.solvedPuzzleIds,
    failedIds: snap.failedPuzzleIds,
  });
  saveCourseProgress(store, {
    completedIds: snap.completedLessonIds,
  });
  touchProgressUpdatedAt(store, snap.updatedAt);
}

export function createSupabaseSyncClient(client: SupabaseClient | null = supabase): SyncClient | null {
  if (!client || typeof client.from !== 'function') return null;

  return {
    async fetchProgress(userId: string): Promise<LearningProgressSnapshot | null> {
      const { data, error } = await client
        .from('learning_progress')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      if (!data || typeof (data as Record<string, unknown>).puzzle_rating !== 'number') return null;
      return rowToSnapshot(data as LearningProgressRow);
    },

    async upsertProgress(userId: string, snap: LearningProgressSnapshot): Promise<void> {
      const table = client.from('learning_progress') as unknown as {
        upsert?: (row: LearningProgressRow, opts?: { onConflict?: string }) => Promise<{ error: unknown }>;
      };
      if (typeof table.upsert !== 'function') return;
      const { error } = await table.upsert(snapshotToRow(userId, snap), { onConflict: 'user_id' });
      if (error) throw error;
    },
  };
}

export async function syncLearningProgressOnLogin(
  userId: string,
  opts?: {
    client?: SupabaseClient | null;
    syncClient?: SyncClient | null;
    store?: ProgressStore;
    signal?: AbortSignal;
  },
): Promise<LearningProgressSnapshot> {
  const store = opts?.store ?? localStorage;
  const syncClient = opts?.syncClient !== undefined ? opts.syncClient : createSupabaseSyncClient(opts?.client);
  if (!syncClient || !userId || opts?.signal?.aborted) return buildLocalSnapshot(store);

  const cloud = await syncClient.fetchProgress(userId);
  const local = buildLocalSnapshot(store);
  if (opts?.signal?.aborted) return local;
  const merged = mergeLearningProgress(local, cloud);
  applySnapshotToLocal(merged, store);
  for (const listener of mergeListeners) listener(merged);
  if (!cloud || !progressMatches(merged, cloud)) {
    await syncClient.upsertProgress(userId, merged);
  }
  return merged;
}

function progressMatches(left: LearningProgressSnapshot, right: LearningProgressSnapshot): boolean {
  const sameIds = (keys: readonly string[], other: readonly string[]): boolean => {
    const ids = new Set(keys);
    const otherIds = new Set(other);
    return ids.size === otherIds.size && other.every((id) => ids.has(id));
  };
  const row = snapshotToRow('', left);
  return row.puzzle_rating === right.puzzleRating
    && row.puzzle_streak === right.puzzleStreak
    && row.puzzle_best_streak === right.puzzleBestStreak
    && Date.parse(left.updatedAt) === Date.parse(right.updatedAt)
    && sameIds(row.solved_puzzle_ids, right.solvedPuzzleIds)
    && sameIds(row.failed_puzzle_ids, right.failedPuzzleIds)
    && sameIds(row.completed_lesson_ids, right.completedLessonIds);
}
