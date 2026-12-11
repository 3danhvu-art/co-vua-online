import { describe, expect, it } from 'vitest';
import {
  mergeLearningProgress,
  rowToSnapshot,
  snapshotToRow,
  type LearningProgressSnapshot,
} from './progressSync';

describe('progressSync — mergeLearningProgress', () => {
  const baseLocal: LearningProgressSnapshot = {
    puzzleRating: 920,
    puzzleStreak: 3,
    puzzleBestStreak: 5,
    solvedPuzzleIds: ['pz-01', 'pz-02'],
    failedPuzzleIds: ['pz-03'],
    completedLessonIds: ['fide-1'],
    updatedAt: '2026-12-10T10:00:00.000Z',
  };

  it('giữ nguyên bản local khi chưa có dữ liệu trên cloud', () => {
    expect(mergeLearningProgress(baseLocal, null)).toEqual(baseLocal);
  });

  it('hợp nhất bài đã giải, bài học, loại bài đã giải khỏi failedIds và giữ bestStreak cao nhất', () => {
    const cloud: LearningProgressSnapshot = {
      puzzleRating: 1050,
      puzzleStreak: 2,
      puzzleBestStreak: 8,
      solvedPuzzleIds: ['pz-02', 'pz-03', 'pz-04'],
      failedPuzzleIds: ['pz-01', 'pz-05'],
      completedLessonIds: ['fide-1', 'open-italian'],
      updatedAt: '2026-12-10T11:00:00.000Z',
    };

    const merged = mergeLearningProgress(baseLocal, cloud);
    expect(merged.solvedPuzzleIds.sort()).toEqual(['pz-01', 'pz-02', 'pz-03', 'pz-04']);
    // pz-01 và pz-03 đều đã nằm trong solvedPuzzleIds nên bị loại khỏi failedPuzzleIds
    expect(merged.failedPuzzleIds).toEqual(['pz-05']);
    expect(merged.completedLessonIds.sort()).toEqual(['fide-1', 'open-italian']);
    expect(merged.puzzleBestStreak).toBe(8);
    // cloud mới hơn (11:00 > 10:00) nên ưu tiên rating/streak của cloud
    expect(merged.puzzleRating).toBe(1050);
    expect(merged.puzzleStreak).toBe(2);
    expect(merged.updatedAt).toBe(cloud.updatedAt);
  });

  it('chuyển đổi hai chiều giữa snapshot và Supabase row an toàn', () => {
    const row = snapshotToRow('user-123', { ...baseLocal, puzzleRating: 9999 });
    expect(row.puzzle_rating).toBe(3500);
    const snap = rowToSnapshot(row);
    expect(snap.puzzleRating).toBe(3500);
    expect(snap.solvedPuzzleIds).toEqual(['pz-01', 'pz-02']);
  });

  it('giữ lịch sử local và luôn gửi ID mới khi đã đủ giới hạn cloud', () => {
    const history = Array.from({ length: 1000 }, (_, index) => `pz-old-${index}`);
    const cloud = { ...baseLocal, solvedPuzzleIds: history };
    const local = { ...baseLocal, solvedPuzzleIds: ['pz-new'] };
    const merged = mergeLearningProgress(local, cloud);
    expect(merged.solvedPuzzleIds).toHaveLength(1001);
    const row = snapshotToRow('user-123', merged);
    expect(row.solved_puzzle_ids).toHaveLength(1000);
    expect(row.solved_puzzle_ids.at(-1)).toBe('pz-new');
  });
});
