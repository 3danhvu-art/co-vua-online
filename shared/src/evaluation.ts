export type EvaluationScore = { cp: number } | { mate: number };

/** Stockfish CP mapped to the 0–100 win-chance scale used to grade moves. */
export function winChance(score: EvaluationScore, scale = 1): number {
  if ('mate' in score) return score.mate > 0 ? 100 : 0;
  const cp = Math.max(-4000, Math.min(4000, score.cp * scale));
  return 100 / (1 + Math.exp(-0.00368208 * cp));
}

/** Lichess per-move accuracy curve, including its one-point uncertainty bonus. */
export function moveAccuracy(drop: number): number {
  if (drop <= 0) return 100;
  return Math.min(100, Math.max(0, 103.1668100711649 * Math.exp(-0.04354415386753951 * drop) - 3.166924740191411 + 1));
}
