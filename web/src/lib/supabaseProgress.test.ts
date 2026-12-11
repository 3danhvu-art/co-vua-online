import { describe, expect, it, vi } from 'vitest';
import { loadCourseProgress, saveCourseProgress } from '../courses/storage';
import { loadPuzzleProgress, savePuzzleProgress } from '../puzzles/storage';
import { createDebouncedSync, type LearningProgressSnapshot, type SyncClient } from './progressSync';
import {
  buildLocalSnapshot,
  createSupabaseSyncClient,
  syncLearningProgressOnLogin,
  touchProgressUpdatedAt,
} from './supabaseProgress';

function makeStore() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

describe('supabaseProgress', () => {
  it('hoạt động hoàn toàn offline khi không có Supabase client hoặc userId', async () => {
    const store = makeStore();
    savePuzzleProgress(store, {
      rating: 900,
      streak: 2,
      bestStreak: 4,
      solvedIds: ['pz-01'],
      failedIds: [],
    });

    expect(createSupabaseSyncClient(null)).toBeNull();
    const snap = await syncLearningProgressOnLogin('', { client: null, store });
    expect(snap.puzzleRating).toBe(900);
    expect(snap.solvedPuzzleIds).toEqual(['pz-01']);
  });

  it('hợp nhất tiến độ khách và đám mây khi đăng nhập mà không làm mất dữ liệu', async () => {
    const store = makeStore();
    savePuzzleProgress(store, {
      rating: 850,
      streak: 1,
      bestStreak: 3,
      solvedIds: ['pz-01'],
      failedIds: ['pz-02'],
    });
    saveCourseProgress(store, { completedIds: ['fide-pawn'] });
    touchProgressUpdatedAt(store, '2026-12-10T09:00:00.000Z');

    const cloudSnap: LearningProgressSnapshot = {
      puzzleRating: 1020,
      puzzleStreak: 4,
      puzzleBestStreak: 7,
      solvedPuzzleIds: ['pz-02', 'pz-03'],
      failedPuzzleIds: ['pz-01', 'pz-08'],
      completedLessonIds: ['open-italian'],
      updatedAt: '2026-12-10T12:00:00.000Z',
    };

    const syncClient: SyncClient = {
      fetchProgress: vi.fn(async () => cloudSnap),
      upsertProgress: vi.fn(async () => {}),
    };

    const merged = await syncLearningProgressOnLogin('user-1', { syncClient, store });
    expect(merged.solvedPuzzleIds.sort()).toEqual(['pz-01', 'pz-02', 'pz-03']);
    expect(merged.failedPuzzleIds).toEqual(['pz-08']);
    expect(merged.completedLessonIds.sort()).toEqual(['fide-pawn', 'open-italian']);
    expect(merged.puzzleBestStreak).toBe(7);
    expect(merged.puzzleRating).toBe(1020);
    expect(syncClient.upsertProgress).toHaveBeenCalledWith('user-1', merged);

    expect(loadPuzzleProgress(store).solvedIds.sort()).toEqual(['pz-01', 'pz-02', 'pz-03']);
    expect(loadCourseProgress(store).completedIds.sort()).toEqual(['fide-pawn', 'open-italian']);
  });

  it('trình độ local rỗng không ghi đè rating/streak đang có trên đám mây', async () => {
    const store = makeStore();
    const cloudSnap: LearningProgressSnapshot = {
      puzzleRating: 1180,
      puzzleStreak: 5,
      puzzleBestStreak: 9,
      solvedPuzzleIds: ['pz-05'],
      failedPuzzleIds: [],
      completedLessonIds: ['fide-castling'],
      updatedAt: '2026-12-10T08:00:00.000Z',
    };
    const syncClient: SyncClient = {
      fetchProgress: vi.fn(async () => cloudSnap),
      upsertProgress: vi.fn(async () => {}),
    };

    const merged = await syncLearningProgressOnLogin('user-2', { syncClient, store });
    expect(merged.puzzleRating).toBe(1180);
    expect(merged.puzzleStreak).toBe(5);
    expect(buildLocalSnapshot(store).puzzleRating).toBe(1180);
    expect(syncClient.upsertProgress).not.toHaveBeenCalled();
  });

  it('giữ tiến độ tạo trong lúc đang chờ fetch', async () => {
    const store = makeStore();
    const syncClient: SyncClient = {
      fetchProgress: vi.fn(async () => {
        saveCourseProgress(store, { completedIds: ['lesson-just-completed'] });
        return null;
      }),
      upsertProgress: vi.fn(async () => {}),
    };
    const merged = await syncLearningProgressOnLogin('user-race', { syncClient, store });
    expect(merged.completedLessonIds).toEqual(['lesson-just-completed']);
  });

  it('bỏ lần đồng bộ của tài khoản đã đăng xuất trong lúc chờ cloud', async () => {
    const store = makeStore();
    const session = new AbortController();
    const syncClient: SyncClient = {
      fetchProgress: vi.fn(async () => {
        session.abort();
        return { ...buildLocalSnapshot(store), completedLessonIds: ['other-session'] };
      }),
      upsertProgress: vi.fn(async () => {}),
    };
    await syncLearningProgressOnLogin('old-user', { syncClient, store, signal: session.signal });
    expect(loadCourseProgress(store).completedIds).toEqual([]);
    expect(syncClient.upsertProgress).not.toHaveBeenCalled();
  });

  it('createDebouncedSync gom thao tác liên tiếp và báo trạng thái saving -> saved / error', async () => {
    vi.useFakeTimers();
    try {
      let failNext = false;
      const syncClient: SyncClient = {
        fetchProgress: vi.fn(async () => null),
        upsertProgress: vi.fn(async () => {
          if (failNext) throw new Error('offline');
        }),
      };
      const debounced = createDebouncedSync(syncClient, 200);
      const statuses: string[] = [];
      const snap = buildLocalSnapshot(makeStore());

      debounced.schedule('u1', snap, (s) => statuses.push(s));
      debounced.schedule('u1', snap, (s) => statuses.push(s));
      expect(syncClient.upsertProgress).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(200);
      expect(syncClient.upsertProgress).toHaveBeenCalledTimes(1);
      expect(statuses).toEqual(['saving', 'saving', 'saved']);

      failNext = true;
      debounced.schedule('u1', snap, (s) => statuses.push(s));
      await vi.advanceTimersByTimeAsync(200);
      expect(statuses.at(-1)).toBe('error');
    } finally {
      vi.useRealTimers();
    }
  });
});
