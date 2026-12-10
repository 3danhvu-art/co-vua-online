import type { MessageKey } from '../i18n/messages/vi';
import { type Color, getStatus } from 'shared';
import type { Line, Score } from '../bot/engine';

/** Đánh giá một thế cờ. `score` theo phía TRẮNG; `lines[i].score` theo phía đến lượt. best là nước máy chọn (dạng e2e4). */
export type Eval = { score: Score; best: string | null; lines: Line[] };

export type MoveKind =
  | 'book' | 'brilliant' | 'great' | 'best' | 'excellent'
  | 'good' | 'inaccuracy' | 'miss' | 'mistake' | 'blunder';

export const KINDS: Record<MoveKind, { label: MessageKey; mark: string }> = {
  book: { label: 'bookMoveLabel', mark: 'book' },
  brilliant: { label: 'brilliant', mark: '!!' },
  great: { label: 'great', mark: '!' },
  best: { label: 'best', mark: '★' },
  excellent: { label: 'excellent', mark: '' },
  good: { label: 'good', mark: '' },
  inaccuracy: { label: 'inaccuracy', mark: '?!' },
  miss: { label: 'miss', mark: '✗' },
  mistake: { label: 'mistake', mark: '?' },
  blunder: { label: 'blunder', mark: '??' },
};

/** Thứ tự các hàng trong bảng tóm tắt. */
export const KIND_ORDER: MoveKind[] = [
  'brilliant', 'great', 'book', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'miss', 'blunder',
];

export const toWhite = (score: Score, turn: Color): Score => {
  if (turn === 'w') return score;
  return 'cp' in score ? { cp: -score.cp } : { mate: -score.mate };
};

/** Xác suất thắng của trắng, 0–100. */
export function winChance(score: Score): number {
  if ('mate' in score) return score.mate > 0 ? 100 : 0;
  return 100 / (1 + Math.exp(-0.00368208 * score.cp));
}

/** Thế đã kết thúc thì biết ngay điểm, không cần hỏi máy. */
export function finalEval(moves: readonly string[]): Eval | null {
  const status = getStatus(moves);
  if (!status.over) return null;
  const score: Score = status.winner ? { mate: status.winner === 'w' ? 1 : -1 } : { cp: 0 };
  return { score, best: null, lines: [] };
}

/** Độ chính xác trung bình từ phần xác suất thắng bị mất ở mỗi nước. */
export function accuracy(drops: readonly number[]): number | null {
  if (!drops.length) return null;
  const each = drops.map((drop) => Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669)));
  return Math.round(each.reduce((sum, value) => sum + value, 0) / each.length);
}

export function scoreLabel(score: Score): string {
  if ('mate' in score) return `${score.mate > 0 ? '' : '-'}M${Math.abs(score.mate)}`;
  const pawns = (score.cp / 100).toFixed(1);
  return score.cp > 0 ? `+${pawns}` : pawns;
}
