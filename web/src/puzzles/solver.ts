import type { MessageKey } from '../i18n/messages/vi';
import { replay } from 'shared';
import type { Puzzle } from './data';

export type MoveVerdict =
  | { ok: true; solved: boolean; replyUci?: string; alternative?: boolean }
  | { ok: false; reason: MessageKey };

export function getPuzzleSolution(puzzle: Puzzle, moves: readonly string[]): readonly string[] | undefined {
  if (!puzzle.alternativeSolutions) return puzzle.solution;
  const played = replay(moves, puzzle.fen).history({ verbose: true });
  return [puzzle.solution, ...puzzle.alternativeSolutions].find((line) =>
    played.every((move, index) => move.lan === line[index]),
  );
}

const MATE_PLIES = {
  mateIn1: 1,
  mateIn2: 3,
  mateIn3: 5,
} as const;

function forcesMate(
  board: ReturnType<typeof replay>,
  attacker: 'w' | 'b',
  pliesLeft: number,
): boolean {
  const attacking = board.turn() === attacker;
  if (!attacking && board.isCheckmate()) return true;
  if (pliesLeft < 1) return false;
  const moves = board.moves({ verbose: true });
  if (pliesLeft === 1) return attacking && moves.some((move) => move.san.endsWith('#'));
  if (!moves.length) return false;
  const leadsToMate = (move: (typeof moves)[number]) => {
    board.move(move);
    const mates = forcesMate(board, attacker, pliesLeft - 1);
    board.undo();
    return mates;
  };
  // Every legal reply must allow mate within the remaining move budget.
  return attacking ? moves.some(leadsToMate) : moves.every(leadsToMate);
}

export function checkPuzzleMove(
  puzzle: Puzzle,
  movesAfter: readonly string[],
  playedUci: string,
  step: number,
): MoveVerdict {
  const solution = getPuzzleSolution(puzzle, movesAfter);
  if (playedUci === solution?.[step]) {
    const replyUci = solution[step + 1];
    return { ok: true, solved: !replyUci, replyUci };
  }

  const board = replay(movesAfter, puzzle.fen);
  const attacker = board.turn() === 'w' ? 'b' : 'w';
  const mateTheme = puzzle.themes.find((theme): theme is keyof typeof MATE_PLIES => theme in MATE_PLIES);
  const pliesLeft = mateTheme ? MATE_PLIES[mateTheme] - step - 1 : 0;
  if (forcesMate(board, attacker, pliesLeft)) {
    return { ok: true, solved: true, alternative: true };
  }

  return { ok: false, reason: "solver.thatMoveMissesTheSolution" };
}

/** Cập nhật điểm Elo Puzzle theo công thức Elo chuẩn (K = 24). */
export function updatePuzzleRating(playerRating: number, puzzleRating: number, won: boolean): number {
  const expected = 1 / (1 + 10 ** ((puzzleRating - playerRating) / 400));
  const delta = Math.round(24 * ((won ? 1 : 0) - expected));
  return Math.max(100, playerRating + delta);
}
