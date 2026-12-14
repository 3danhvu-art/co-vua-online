import type { Line, Score } from '../bot/engine';
import { winChance } from './judge';

export type ReconciledDrop = {
  isBest: boolean;
  drop: number;
  /** Same-depth score and continuation, from the mover's side. */
  reference?: Line;
};

/** Compare candidates at the same root. The child search is one ply further
 * ahead and can change a CP estimate in either direction. Keep it for moves
 * outside MultiPV, terminal positions and newly discovered mates. */
export function reconcileMoveDrop(
  played: string, best: string | null, lines: readonly Line[], before: Score, after: Score, terminal = false,
): ReconciledDrop {
  const top = lines[0];
  const candidate = lines.find((line) => line.moves[0] === played);
  const reference = !terminal && candidate && 'cp' in candidate.score && 'cp' in after ? candidate : undefined;
  if (played === (top?.moves[0] ?? best)) return { isBest: true, drop: 0, reference };

  const drop = Math.max(0, winChance(before) - winChance(reference?.score ?? after));
  if (!top || !candidate || terminal) return { isBest: false, drop };

  const matesIn = (score: Score) => 'mate' in score ? score.mate : 0;
  const gap = Math.max(0, winChance(top.score) - winChance(candidate.score));
  const tied = gap <= 0.05 && matesIn(top.score) === matesIn(candidate.score);
  const keepsMate = Math.sign(matesIn(after)) === Math.sign(matesIn(top.score));
  if (tied && (keepsMate || matesIn(after) > 0)) return { isBest: true, drop: 0, reference };
  return { isBest: false, drop, reference };
}
