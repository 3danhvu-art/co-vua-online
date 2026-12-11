import type { Line, Score } from '../bot/engine';
import { winChance } from './judge';

export type ReconciledDrop = {
  isBest: boolean;
  drop: number;
};

/**
 * Compare the chosen move with the previous position's depth-coherent MultiPV.
 * A fresh mate result is stronger evidence than the soft gap between two CP scores.
 */
export function reconcileMoveDrop(
  played: string, best: string | null, lines: readonly Line[], before: Score, after: Score,
): ReconciledDrop {
  const drop = Math.max(0, winChance(before) - winChance(after));
  const top = lines[0];
  const topMove = top?.moves[0] ?? best;
  if (topMove && played === topMove) return { isBest: true, drop: 0 };
  const alternative = lines.find((line) => line.moves[0] === played);
  if (!top || !alternative) return { isBest: false, drop };

  const matesIn = (score: Score) => 'mate' in score ? score.mate : 0;
  const topMate = matesIn(top.score);
  const altMate = matesIn(alternative.score);
  if (Math.sign(topMate) !== Math.sign(matesIn(after))) return { isBest: false, drop };

  const gap = Math.max(0, winChance(top.score) - winChance(alternative.score));
  if (gap <= 0.05 && topMate === altMate) return { isBest: true, drop: 0 };
  return { isBest: false, drop: Math.min(drop, gap) };
}
