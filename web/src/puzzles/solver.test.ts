import { describe, expect, it } from 'vitest';
import { getStatus, playMove, type Promotion } from 'shared';
import { PUZZLES } from './data';
import { checkPuzzleMove, updatePuzzleRating } from './solver';
import { loadPuzzleProgress, savePuzzleProgress } from './storage';

describe('PUZZLES dataset integrity', () => {
  it('mọi bài tập đều có FEN và chuỗi nước giải hợp lệ theo luật FIDE', () => {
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
      if (puzzle.themes.includes('mateIn1') || puzzle.themes.includes('mateIn2')) {
        expect(getStatus(moves, puzzle.fen), `${puzzle.id} phải kết thúc bằng chiếu hết`).toMatchObject({
          over: true,
          reason: 'checkmate',
        });
      }
    }
  });
});

describe('checkPuzzleMove', () => {
  const mate1 = PUZZLES[0]; // pz-01: e1e8#
  const fork = PUZZLES[2];  // pz-03: b5c7, e8d7, c7a8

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
