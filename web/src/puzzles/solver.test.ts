import { describe, expect, it } from 'vitest';
import { getStatus, playMove, type Promotion } from 'shared';
import { matchesTier, PUZZLES } from './data';
import { checkPuzzleMove, updatePuzzleRating } from './solver';
import { loadPuzzleProgress, savePuzzleProgress } from './storage';

describe('PUZZLES dataset integrity', () => {
  it('mọi bài tập đều có ID duy nhất, FEN và chuỗi nước giải hợp lệ theo luật FIDE', () => {
    expect(PUZZLES.length).toBeGreaterThanOrEqual(18);
    const ids = new Set(PUZZLES.map((p) => p.id));
    expect(ids.size).toBe(PUZZLES.length);

    for (const puzzle of PUZZLES) {
      let moves: string[] = [];
      for (const uci of puzzle.solution) {
        const from = uci.slice(0, 2);
        const to = uci.slice(2, 4);
        const promo = (uci[4] as Promotion | undefined) || undefined;
        const next = playMove(moves, from, to, promo, puzzle.fen);
        expect(next, `Nước ${uci} không hợp lệ trong ${puzzle.id}`).not.toBeNull();
        moves = next!;
      }
      if (puzzle.themes.some((t) => t === 'mateIn1' || t === 'mateIn2')) {
        const status = getStatus(moves, puzzle.fen);
        expect(status, `${puzzle.id} phải kết thúc bằng checkmate`).toMatchObject({
          over: true,
          reason: 'checkmate',
        });
      }
    }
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

  it('nhận diện nước giải đúng 1 nước', async () => {
    const next = playMove([], 'e1', 'e8', undefined, mate1.fen)!;
    const res = await checkPuzzleMove(mate1, next, 'e1e8', 0, null);
    expect(res).toEqual({ ok: true, solved: true, replyUci: undefined });
  });

  it('trả nước đáp trả của máy với bài nhiều nước', async () => {
    const next = playMove([], 'b5', 'c7', undefined, fork.fen)!;
    const res = await checkPuzzleMove(fork, next, 'b5c7', 0, null);
    expect(res).toEqual({ ok: true, solved: false, replyUci: 'e8d7' });
  });

  it('báo sai khi đi nước không tối ưu', async () => {
    const next = playMove([], 'g1', 'f1', undefined, mate1.fen)!;
    const res = await checkPuzzleMove(mate1, next, 'g1f1', 0, null);
    expect(res.ok).toBe(false);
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
    savePuzzleProgress(store, { rating: 950, streak: 3, bestStreak: 5, solvedIds: ['pz-01'] });
    expect(loadPuzzleProgress(store)).toEqual({ rating: 950, streak: 3, bestStreak: 5, solvedIds: ['pz-01'] });
  });
});
