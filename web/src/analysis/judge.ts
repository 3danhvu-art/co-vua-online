import type { MessageKey } from '../i18n/messages/vi';
import { type Color, getStatus, moveAccuracy, winChance } from 'shared';
import type { Line, Score, Wdl } from '../bot/engine';

export { moveAccuracy, winChance } from 'shared';

export const REVIEW_DEPTH = 18;

/** Đánh giá một thế cờ. `score` theo phía TRẮNG; `lines[i].score` theo phía đến lượt. best là nước máy chọn (dạng e2e4). */
export type Eval = { score: Score; best: string | null; lines: Line[]; depth?: number; wdl?: Wdl; terminal?: true };

export type MoveKind =
  | 'book' | 'brilliant' | 'great' | 'best' | 'excellent'
  | 'good' | 'inaccuracy' | 'miss' | 'mistake' | 'blunder';

export const KINDS: Record<MoveKind, { label: MessageKey }> = {
  book: { label: 'bookMoveLabel' },
  brilliant: { label: 'brilliant' },
  great: { label: 'great' },
  best: { label: 'best' },
  excellent: { label: 'excellent' },
  good: { label: 'good' },
  inaccuracy: { label: 'inaccuracy' },
  miss: { label: 'miss' },
  mistake: { label: 'mistake' },
  blunder: { label: 'blunder' },
};

/** Thứ tự các hàng trong bảng tóm tắt. */
export const KIND_ORDER: MoveKind[] = [
  'brilliant', 'great', 'book', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'miss', 'blunder',
];

export const toWhite = (score: Score, turn: Color): Score => {
  if (turn === 'w') return score;
  return 'cp' in score ? { cp: score.cp === 0 ? 0 : -score.cp } : { mate: -score.mate };
};

export function evalBarPercent(score: Score): number {
  return 'mate' in score ? winChance(score) : Math.max(3, Math.min(97, winChance(score)));
}

/** Thế đã kết thúc thì biết ngay điểm, không cần hỏi máy. */
export function finalEval(moves: readonly string[], fen?: string): Eval | null {
  const status = getStatus(moves, fen);
  if (!status.over) return null;
  const score: Score = status.winner ? { mate: status.winner === 'w' ? 1 : -1 } : { cp: 0 };
  return { score, best: null, lines: [], terminal: true };
}

/** Độ chính xác trung bình từ phần xác suất thắng bị mất ở mỗi nước. */
export function accuracy(drops: readonly number[]): number | null {
  if (!drops.length) return null;
  const each = drops.map(moveAccuracy);
  return Math.round(each.reduce((sum, value) => sum + value, 0) / each.length);
}

export type AccuracySample = { beforeWin: number; drop: number };
type WeightedMove = { accuracy: number; weight: number };

function volatility(values: readonly number[]): number {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.max(0.5, Math.min(12, Math.sqrt(variance)));
}

function aggregateAccuracy(moves: readonly WeightedMove[]): number | null {
  if (moves.length === 0) return null;
  let sum = 0;
  let totalWeight = 0;
  let reciprocalSum = 0;
  for (const move of moves) {
    sum += move.accuracy * move.weight;
    totalWeight += move.weight;
    reciprocalSum += 1 / Math.max(1, move.accuracy);
  }
  return Math.round((sum / totalWeight + moves.length / reciprocalSum) / 2);
}

/** Fallback when only one player's recorded move ratings are available. */
export function weightedAccuracy(samples: readonly AccuracySample[]): number | null {
  const windowSize = Math.max(2, Math.min(8, Math.floor(samples.length / 5)));
  return aggregateAccuracy(samples.map((sample, index) => {
    const start = Math.max(0, index - windowSize + 1);
    const window = samples.slice(start, index + 1).map((entry) => entry.beforeWin);
    return { accuracy: moveAccuracy(sample.drop), weight: volatility(window) };
  }));
}

/** Use the same loss as the move verdict. Raw scores still determine volatility and
 * provide a fallback for moves without a review, with CP clamped to ±1000. */
export function gameAccuracy(
  evals: readonly (Eval | undefined)[], startColor: Color = 'w',
  reviewed?: readonly ({ drop: number } | undefined)[],
): Record<Color, number | null> {
  // Ignore the unscored ECO prefix without flipping whose turn it was.
  const first = evals.findIndex(Boolean);
  if (first < 0) return { w: null, b: null };
  const wins = evals.map((evaluation) => {
    if (!evaluation) return undefined;
    const { score } = evaluation;
    const cp = 'mate' in score ? (score.mate > 0 ? 1000 : -1000) : Math.max(-1000, Math.min(1000, score.cp));
    return winChance({ cp });
  });
  const windowSize = Math.max(2, Math.min(8, Math.floor((wins.length - first - 1) / 10)));
  const bySide: Record<Color, WeightedMove[]> = { w: [], b: [] };
  for (let ply = first; ply + 1 < wins.length; ply++) {
    const before = wins[ply];
    const after = wins[ply + 1];
    const windowStart = Math.max(first, ply - windowSize + 2);
    const window = wins.slice(windowStart, windowStart + windowSize);
    if (before === undefined || after === undefined || !window.every((entry) => entry !== undefined)) continue;
    const color = ply % 2 === 0 ? startColor : startColor === 'w' ? 'b' : 'w';
    bySide[color].push({
      accuracy: moveAccuracy(reviewed?.[ply]?.drop ?? (color === 'w' ? before - after : after - before)),
      weight: volatility(window),
    });
  }
  return { w: aggregateAccuracy(bySide.w), b: aggregateAccuracy(bySide.b) };
}

export function scoreLabel(score: Score): string {
  if ('mate' in score) return score.mate === 0 ? '#' : `${score.mate > 0 ? '' : '-'}M${Math.abs(score.mate)}`;
  const pawns = (score.cp / 100).toFixed(1);
  return score.cp > 0 ? `+${pawns}` : pawns;
}
