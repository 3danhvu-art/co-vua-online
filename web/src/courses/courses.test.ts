import { describe, expect, it } from 'vitest';
import { getStatus, playMove, type Promotion, replay } from 'shared';
import { COURSE_STAGES, LESSONS } from './data';
import { loadCourseProgress, saveCourseProgress } from './storage';

describe('LESSONS dataset integrity', () => {
  it('mọi chặng đều có bài học và mọi bài đều có FEN + solution hợp lệ', () => {
    expect(COURSE_STAGES).toHaveLength(5);
    for (const stage of COURSE_STAGES) {
      expect(LESSONS.some((l) => l.stage === stage.id)).toBe(true);
    }

    for (const lesson of LESSONS) {
      if (lesson.stage === 'defenses') {
        expect(replay([], lesson.fen).turn(), `${lesson.id} phải là lượt Đen`).toBe('b');
      }
      let moves: string[] = [];
      for (const uci of lesson.solution) {
        const from = uci.slice(0, 2);
        const to = uci.slice(2, 4);
        const promo = (uci[4] as Promotion | undefined) || undefined;
        const next = playMove(moves, from, to, promo, lesson.fen);
        expect(next, `Nước ${uci} không hợp lệ trong ${lesson.id}`).not.toBeNull();
        moves = next!;
      }
      if (lesson.acceptAnyMate) {
        const status = getStatus(moves, lesson.fen);
        expect(status, `${lesson.id} phải kết thúc bằng checkmate`).toMatchObject({
          over: true,
          reason: 'checkmate',
        });
      }
    }
  });
});

describe('course storage', () => {
  it('lưu và đọc danh sách bài đã hoàn thành an toàn', () => {
    const mem = new Map<string, string>();
    const store = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
    };
    expect(loadCourseProgress(store)).toEqual({ completedIds: [] });
    saveCourseProgress(store, { completedIds: ['fide-castling', 'def-sicilian'] });
    expect(loadCourseProgress(store)).toEqual({ completedIds: ['fide-castling', 'def-sicilian'] });
  });
});
