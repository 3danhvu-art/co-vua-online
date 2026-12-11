import { describe, expect, it } from 'vitest';
import { getStatus, playMove, type Promotion, replay } from 'shared';
import { matchesTier, PUZZLES } from './data';
import { checkPuzzleMove, updatePuzzleRating } from './solver';
import { loadPuzzleProgress, savePuzzleProgress } from './storage';

describe('PUZZLES dataset integrity', () => {
  it('kiểm tra chuỗi nước chính, biến phụ, số ply và chiếu hết sau lời giải', () => {
    expect(PUZZLES.length).toBeGreaterThanOrEqual(26);
    const ids = new Set(PUZZLES.map((p) => p.id));
    expect(ids.size).toBe(PUZZLES.length);

    for (const puzzle of PUZZLES) {
      const mate = puzzle.themes.find((theme) => /^mateIn[123]$/.test(theme));
      for (const solution of [puzzle.solution, ...(puzzle.alternativeSolutions ?? [])]) {
        expect(solution.length % 2, puzzle.id).toBe(1);
        let moves: string[] = [];
        for (const uci of solution) {
          const next = playMove(
            moves,
            uci.slice(0, 2),
            uci.slice(2, 4),
            uci[4] as Promotion | undefined,
            puzzle.fen,
          );
          expect(next, `Nước ${uci} không hợp lệ trong ${puzzle.id}`).not.toBeNull();
          moves = next!;
        }
        if (mate) {
          expect(solution.length, puzzle.id).toBe(2 * Number(mate.slice(-1)) - 1);
          expect(getStatus(moves, puzzle.fen), puzzle.id).toMatchObject({ over: true, reason: 'checkmate' });
        } else {
          expect(replay(moves, puzzle.fen).moves().some((san) => san.endsWith('#')), puzzle.id).toBe(false);
        }
      }
    }
    expect(PUZZLES.some((puzzle) => puzzle.themes.includes('mateIn3'))).toBe(true);
  });

  it('không có mate sớm hơn số nước ghi trong bài', () => {
    for (const puzzle of PUZZLES) {
      const limit = puzzle.themes.includes('mateIn3') ? 'mateIn2'
        : puzzle.themes.includes('mateIn2') ? 'mateIn1'
          : null;
      if (!limit) continue;
      const shorter = { ...puzzle, solution: [], themes: [limit] } as const;
      for (const { san, lan } of replay([], puzzle.fen).moves({ verbose: true })) {
        expect(checkPuzzleMove(shorter, [san], lan, 0).ok, `${puzzle.id} ${san}`).toBe(false);
      }
    }
  });

  it('Tốt e5 bảo vệ ô d4 trong thế bắt đôi', () => {
    const puzzle = PUZZLES.find((p) => p.id === 'pz-11')!;
    const board = replay(['d4', 'Bxd4', 'exd4'], puzzle.fen);
    expect(board.get('d4')).toMatchObject({ type: 'p', color: 'b' });
  });

  it('phân loại độ khó (matchesTier) chính xác', () => {
    expect(matchesTier(500, 'beginner')).toBe(true);
    expect(matchesTier(950, 'beginner')).toBe(false);
    expect(matchesTier(950, 'intermediate')).toBe(true);
    expect(matchesTier(1550, 'advanced')).toBe(true);
    expect(matchesTier(1550, 'all')).toBe(true);
  });
});

describe('checkPuzzleMove', () => {
  const mate1 = PUZZLES.find((p) => p.id === 'pz-01')!;
  const fork = PUZZLES.find((p) => p.id === 'pz-03')!;

  it('nhận diện nước giải đúng 1 nước', () => {
    const next = playMove([], 'e1', 'e8', undefined, mate1.fen)!;
    const res = checkPuzzleMove(mate1, next, 'e1e8', 0);
    expect(res).toEqual({ ok: true, solved: true, replyUci: undefined });
  });

  it('trả nước đáp trả của máy với bài nhiều nước', () => {
    const next = playMove([], 'b5', 'c7', undefined, fork.fen)!;
    const res = checkPuzzleMove(fork, next, 'b5c7', 0);
    expect(res).toEqual({ ok: true, solved: false, replyUci: 'e8d7' });
  });

  it('báo sai khi đi nước không tối ưu', () => {
    const next = playMove([], 'g1', 'f1', undefined, mate1.fen)!;
    const res = checkPuzzleMove(mate1, next, 'g1f1', 0);
    expect(res.ok).toBe(false);
  });

  it('chấp nhận nước thay thế bảo đảm chiếu hết trong số nước yêu cầu', () => {
    const mate2 = PUZZLES.find((p) => p.id === 'pz-08')!;
    expect(checkPuzzleMove(mate2, ['Qxd8+'], 'e7d8', 0)).toEqual({
      ok: true,
      solved: true,
      alternative: true,
    });
    expect(checkPuzzleMove({ ...mate2, themes: ['mateIn1'] }, ['Qxd8+'], 'e7d8', 0).ok).toBe(false);
    expect(checkPuzzleMove(mate2, ['Kf1'], 'g1f1', 0).ok).toBe(false);
  });

  it('giữ đúng nước đáp và lời giải khi chọn một biến tàn cuộc khác', () => {
    const puzzle = PUZZLES.find((p) => p.id === 'pz-19')!;
    expect(checkPuzzleMove(puzzle, ['Kf5'], 'e4f5', 0)).toEqual({
      ok: true,
      solved: false,
      replyUci: 'e7f7',
    });
    expect(checkPuzzleMove(puzzle, ['Kf5', 'Kf7', 'e4'], 'e3e4', 2)).toMatchObject({
      ok: true,
      solved: true,
    });
    expect(checkPuzzleMove(puzzle, ['Kf5', 'Kf7', 'Kf4'], 'f5f4', 2).ok).toBe(false);
  });
});

describe('updatePuzzleRating & storage', () => {
  it('tăng điểm khi thắng và giảm điểm khi thua', () => {
    expect(updatePuzzleRating(800, 800, true)).toBeGreaterThan(800);
    expect(updatePuzzleRating(800, 800, false)).toBeLessThan(800);
  });

  it('lưu và tải tiến độ an toàn', () => {
    const mem = new Map<string, string>();
    const store = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
    };
    savePuzzleProgress(store, { rating: 950, streak: 3, bestStreak: 5, solvedIds: ['pz-01'], failedIds: ['pz-09'] });
    expect(loadPuzzleProgress(store)).toEqual({ rating: 950, streak: 3, bestStreak: 5, solvedIds: ['pz-01'], failedIds: ['pz-09'] });
  });
});
