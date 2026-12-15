import { winChance } from '../evaluation';
import type { WeirdState } from './board';
import { evaluateWeirdPosition, PIECE_VALUE } from './evaluate';
import { advanceWeird, weirdStatus, type MoveInput } from './game';
import type { WeirdMove } from './moves';

export const MATE = 100_000;
type Grade = 'brilliant' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'miss' | 'blunder';

export type WeirdMoveReview = {
  kind: Grade;
  motif?: 'sacrifice' | 'trap' | 'counter';
  /** Điểm theo bên đã đi. immediate tính đến hết lượt, kể cả nước Xe thêm tối ưu. */
  immediate: number;
  score: number;
  /** Nước đã chơi, sau đó là phương án tiếp diễn của máy. */
  line: MoveInput[];
};

export function weirdMoveGrade(best: number, score: number): Grade {
  if (score === best) return 'best';
  if (score < -MATE / 2 && best >= -MATE / 2) return 'blunder';
  if (best > MATE / 2 && score <= MATE / 2) return score < 0 ? 'blunder' : 'miss';
  const drop = winChance({ cp: best }) - winChance({ cp: score });
  return drop < 2 ? 'excellent' : drop < 5 ? 'good' : drop < 10 ? 'inaccuracy' : drop < 20 ? 'mistake' : 'blunder';
}

function material(state: WeirdState, side: WeirdState['turn']) {
  return state.board.reduce((sum, p) => p ? sum + (p.color === side ? 1 : -1) * PIECE_VALUE[p.type] : sum, 0);
}

/** Chỉ gắn nhãn khi diễn biến thực tế của biến đã tìm chứng minh được sự đổi quân. */
export function reviewMove(root: WeirdState, best: number, score: number, moves: WeirdMove[], line: MoveInput[]): WeirdMoveReview {
  const side = root.turn;
  const before = material(root, side);
  const moved = root.board[moves[0].from]?.id;
  let after = advanceWeird(root, moves[0]).state;
  let index = 1;
  if (after.extra !== null && moves[index]) after = advanceWeird(after, moves[index++]).state;
  const immediate = weirdStatus(after).over ? score : evaluateWeirdPosition(after, side);
  const result: WeirdMoveReview = { kind: weirdMoveGrade(best, score), immediate, score, line };
  if (after.turn === side || !moves[index]) return result;

  const reply = advanceWeird(after, moves[index++]);
  let position = reply.state;
  if (position.extra !== null && moves[index]) position = advanceWeird(position, moves[index++]).state;
  const lost = material(position, side) < before;
  const punished = result.kind === 'mistake' || result.kind === 'blunder';
  if (punished && (lost || score < -MATE / 2)) {
    result.motif = material(after, side) > before ? 'trap' : 'counter';
  }

  const taken = reply.events.some((event) => event.type === 'capture' && event.target === moved);
  if (lost && taken && position.turn === side && moves[index] && score >= 0
      && (result.kind === 'best' || result.kind === 'excellent')) {
    const follow = advanceWeird(position, moves[index]).state;
    if (score > MATE / 2 || material(follow, side) > before) {
      result.kind = 'brilliant';
      result.motif = 'sacrifice';
    }
  }
  return result;
}
