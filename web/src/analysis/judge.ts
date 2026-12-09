import { type Color, getStatus } from 'shared';
import type { Line, Score } from '../bot/engine';

/** Đánh giá một thế cờ. `score` theo phía TRẮNG; `lines[i].score` theo phía đến lượt. best là nước máy chọn (dạng e2e4). */
export type Eval = { score: Score; best: string | null; lines: Line[] };

export type MoveKind =
  | 'book' | 'brilliant' | 'great' | 'best' | 'excellent'
  | 'good' | 'inaccuracy' | 'miss' | 'mistake' | 'blunder';

export const KINDS: Record<MoveKind, { label: string; mark: string }> = {
  book: { label: 'Theo sách', mark: 'Sách' },
  brilliant: { label: 'Thiên tài', mark: '!!' },
  great: { label: 'Tuyệt', mark: '!' },
  best: { label: 'Tốt nhất', mark: '★' },
  excellent: { label: 'Xuất sắc', mark: '' },
  good: { label: 'Tốt', mark: '' },
  inaccuracy: { label: 'Thiếu chính xác', mark: '?!' },
  miss: { label: 'Bỏ lỡ', mark: '✗' },
  mistake: { label: 'Sai lầm', mark: '?' },
  blunder: { label: 'Sai lầm nghiêm trọng', mark: '??' },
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

type Judgeable = Pick<Eval, 'score' | 'best'>;

export function judgeMove(before: Judgeable, after: Judgeable, mover: Color, played: string) {
  const change = winChance(before.score) - winChance(after.score);
  const drop = played === before.best ? 0 : Math.max(0, mover === 'w' ? change : -change);
  const kind: MoveKind =
    played === before.best ? 'best'
    : drop < 2 ? 'excellent'
    : drop < 5 ? 'good'
    : drop < 10 ? 'inaccuracy'
    : drop < 20 ? 'mistake'
    : 'blunder';
  return { kind, drop };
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
