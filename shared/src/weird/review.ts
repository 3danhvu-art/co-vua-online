import { winChance } from '../evaluation';
import { nameOf, type WeirdState } from './board';
import { evaluateWeirdPosition, PIECE_VALUE } from './evaluate';
import { advanceWeird, weirdStatus, type MoveInput } from './game';
import type { WeirdMove } from './moves';
import { imminent } from './forcing';
import { forcedSacrifice } from './sacrifice';

export const MATE = 100_000;
type Grade = 'brilliant' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'miss' | 'blunder';

export type WeirdMoveReview = {
  kind: Grade;
  motif?: 'sacrifice' | 'compensation' | 'trap' | 'counter';
  /** Điểm theo bên đã đi. immediate tính đến hết lượt, kể cả nước Xe thêm tối ưu. */
  immediate: number;
  /** Sự kiện đã xảy ra trước nước đáp, kể cả lượt Xe thêm và lượt bị bỏ. */
  weatherLoss?: string[];
  escapedFrom?: string;
  skipped?: WeirdState['turn'][];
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
  const first = advanceWeird(root, moves[0]);
  const events = [...first.events];
  let after = first.state;
  let index = 1;
  if (after.extra !== null && moves[index]) {
    const rook = advanceWeird(after, moves[index++]);
    after = rook.state;
    events.push(...rook.events);
  }
  const immediate = weirdStatus(after).over ? score : evaluateWeirdPosition(after, side);
  const result: WeirdMoveReview = { kind: weirdMoveGrade(best, score), immediate, score, line };
  for (const event of events) {
    if (event.type === 'skipTurn') (result.skipped ??= []).push(event.color);
    if ((event.type === 'fell' || event.type === 'burned')
      && root.board.some(p => p?.id === event.piece && p.color === side)) {
      (result.weatherLoss ??= []).push(event.square);
    }
  }
  const warning = imminent(root);
  const { from, to } = moves[0];
  const mover = root.board[from];
  if (warning && mover && mover.type !== 'k' && from !== to && warning.squares.includes(from)
    && !warning.squares.includes(to) && after.board[to]?.id === mover.id
    && events.some(e => e.type === 'skill' && e.skill === warning.skill && e.squares.includes(nameOf(from)))) {
    result.escapedFrom = nameOf(from);
  }
  if (after.turn === side || !moves[index]) return result;

  // A favourable exchange in one line does not establish a forced sacrifice.
  if (score > MATE / 2 && (result.kind === 'best' || result.kind === 'excellent')
    && forcedSacrifice(root, line[0], false)) {
    result.kind = 'brilliant';
    result.motif = 'sacrifice';
    return result;
  }
  const mistake = result.kind === 'mistake' || result.kind === 'blunder';
  const offer = mover && moves[0].kind === 'normal' && ['q','r','n','b'].includes(mover.type)
    && after.board[to]?.id === mover.id && moves[index].to === to;
  if (!mistake && !offer) return result;
  const reply = advanceWeird(after, moves[index++]);
  let position = reply.state;
  if (position.extra !== null && moves[index]) position = advanceWeird(position, moves[index++]).state;
  // Only attribute new damage to the reply. A piece may already have fallen
  // or burned before the other side even had a chance to move.
  const beforeReply = material(after, side);
  // Follow the full evaluated variation. A temporary material deficit
  // alone does not show a trap, and recovery alone never proves brilliance.
  if (offer && position.turn === side && material(position, side) < before
    && reply.events.some(e => e.type === 'capture' && e.target === mover.id) && moves[index]) {
    let end = position, recaptured = false;
    for (const move of moves.slice(index)) {
      const next = advanceWeird(end, move);
      if (end.turn === side && next.events.some(e => e.type === 'capture')) recaptured = true;
      end = next.state;
    }
    if (recaptured && material(end, side) > before && score > -MATE / 2 && !weirdStatus(end).over) {
      result.motif = 'compensation';
      return result;
    }
  }
  if (!mistake) return result;
  const end = weirdStatus(position);
  if (material(position, side) < Math.min(before, beforeReply) || (end.over && end.winner && end.winner !== side)) {
    const captured = events.some(e => e.type === 'capture');
    result.motif = captured && beforeReply > before ? 'trap' : 'counter';
  }
  return result;
}
