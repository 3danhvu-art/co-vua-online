import type { MessageKey } from '../i18n/messages/vi';
import { getStatus, replay } from 'shared';
import type { Engine } from '../bot/engine';
import type { Puzzle } from './data';

export type MoveVerdict =
  | { ok: true; solved: boolean; replyUci?: string; alternative?: boolean }
  | { ok: false; reason: MessageKey };

/**
 * Kiểm tra nước đi của người chơi tại bước `step` (0, 2, 4...) trong Puzzle.
 * Nếu nước đi khác đáp án nhưng vẫn chiếu hết ngay (hoặc dẫn tới chiếu hết qua Stockfish),
 * hệ thống vẫn công nhận là lời giải thay thế hợp lệ.
 */
export async function checkPuzzleMove(
  puzzle: Puzzle,
  movesAfter: readonly string[],
  playedUci: string,
  step: number,
  engine?: Engine | null,
): Promise<MoveVerdict> {
  const expected = puzzle.solution[step];
  if (playedUci === expected) {
    const replyUci = puzzle.solution[step + 1];
    return { ok: true, solved: !replyUci, replyUci };
  }

  // Trường hợp nước đi khác đáp án nhưng chiếu hết ngay lập tức
  const status = getStatus(movesAfter, puzzle.fen);
  if (status.over && status.reason === 'checkmate') {
    return { ok: true, solved: true, alternative: true };
  }

  // Kiểm tra bằng Stockfish cho bài chiếu hết 2 nước (tại nước 1):
  // sau nước của người chơi là lượt đối thủ, nên mate === -1 nghĩa là đối thủ bị chiếu hết ở nước kế tiếp (tổng 2 nước).
  if (engine && step === 0 && puzzle.themes.includes('mateIn2')) {
    try {
      const uciHistory = replay(movesAfter, puzzle.fen).history({ verbose: true }).map((m) => m.lan);
      const analysis = await engine.analyse(uciHistory, 10, 1, puzzle.fen);
      if ('mate' in analysis.score && analysis.score.mate === -1) {
        return { ok: true, solved: true, alternative: true };
      }
    } catch {
      // Nếu engine chưa sẵn sàng thì rơi về báo sai tiêu chuẩn
    }
  }

  return { ok: false, reason: "solver.thatMoveMissesTheSolution" };
}

/** Cập nhật điểm Elo Puzzle theo công thức Elo chuẩn (K = 24). */
export function updatePuzzleRating(playerRating: number, puzzleRating: number, won: boolean): number {
  const expected = 1 / (1 + 10 ** ((puzzleRating - playerRating) / 400));
  const delta = Math.round(24 * ((won ? 1 : 0) - expected));
  return Math.max(100, playerRating + delta);
}
