import { describe, expect, it } from 'vitest';
import type { Color } from '../../rules';
import { nameOf, type WeirdState } from '../board';
import { evaluateWeirdBaseline, MATE, type WeirdEvaluator } from '../engine';
import { advanceWeird, legalMoves, weirdInCheck, weirdStatus, withSeen, type MoveInput } from '../game';
import type { WeirdMove } from '../moves';
import { setup } from '../test-utils';
import { searchWeirdBot } from './search';

const HANGING_QUEEN = '4k3/7p/8/3q4/8/2N5/8/4K3 w - - 0 1';
const same = (move: WeirdMove, input: MoveInput) =>
  nameOf(move.from) === input.from && nameOf(move.to) === input.to && move.kind === input.via && move.promotion === input.promotion;
const child = (state: WeirdState, input: MoveInput) =>
  advanceWeird(state, legalMoves(state).find((move) => same(move, input))!, true).state;

/** Minimax thuần (không cắt tỉa, không bảng) cùng luật lá với bot: lặp thế = 0, tìm tĩnh ở độ sâu 0. */
function minimax(state: WeirdState, depth: number, evaluate: WeirdEvaluator, side: Color, ply = 0): number {
  const status = weirdStatus(state);
  if (status.over) return status.winner === null ? 0 : status.winner === side ? MATE - ply : -MATE + ply;
  const key = state.seen[state.seen.length - 1];
  if (ply > 0 && state.seen.indexOf(key) < state.seen.length - 1) return 0;
  const maximize = state.turn === side;
  const pick = (scores: number[]) => (maximize ? Math.max(...scores) : Math.min(...scores));
  const moves = legalMoves(state);
  const scores = (list: WeirdMove[], next: number) =>
    list.map((move) => minimax(advanceWeird(state, move, true).state, next, evaluate, side, ply + 1));
  if (depth > 0) return pick(scores(moves, depth - 1));
  if (weirdInCheck(state)) return pick(scores(moves, 0));
  const loud = moves.filter((move) => state.extra !== null || move.kind === 'pass' || move.kind === 'enpassant'
    || (move.kind !== 'bash' && state.board[move.to]?.color === (state.turn === 'w' ? 'b' : 'w')));
  if (moves.every((move) => move.kind === 'pass')) return pick(scores(loud, 0));
  return pick([evaluate(state, side), ...scores(loud, 0)]);
}

describe('searchWeirdBot', () => {
  it('search: bắt quân Hậu treo', () => {
    const result = searchWeirdBot(setup(HANGING_QUEEN), { maxDepth: 2 });
    expect(result.depth).toBe(2);
    expect(result.candidates[0].move).toEqual({ from: 'c3', to: 'd5', via: 'normal' });
  });

  it('search: tìm tĩnh không ăn Hậu được bảo vệ bằng Hậu', () => {
    const state = setup('4k3/8/4p3/3n4/8/8/8/3QK3 w - - 0 1');
    const { candidates } = searchWeirdBot(state, { maxDepth: 1 });
    const take = candidates.find(({ move }) => move.from === 'd1' && move.to === 'd5')!;
    expect(candidates[0].move).not.toEqual(take.move);
    expect(take.score).toBeLessThan(0);
  });

  it('search: đủ ứng viên, sắp giảm dần', () => {
    const state = setup('r3k2r/ppp2ppp/2n5/3qp3/3P4/2N2N2/PPP2PPP/R2QK2R w KQkq - 0 1', { h1: ['castle'], d5: ['shield'] });
    const { candidates } = searchWeirdBot(state, { maxDepth: 2 });
    expect(candidates).toHaveLength(legalMoves(state).length);
    for (const move of legalMoves(state)) expect(candidates.filter((c) => same(move, c.move))).toHaveLength(1);
    for (let i = 1; i < candidates.length; i++) expect(candidates[i].score).toBeLessThanOrEqual(candidates[i - 1].score);
  });

  it('search: Force Castle giữ bên', () => {
    const state = setup('7k/8/8/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] });
    const castle: MoveInput = { from: 'e1', to: 'g1', via: 'forceCastle' };
    const after = child(state, castle);
    expect(after.turn).toBe('w');
    // Nửa nước thêm vẫn của Trắng nên Trắng chọn nước Xe tốt nhất; Đen không có gì để ăn nên đứng yên.
    const rook = legalMoves(after).map((move) => evaluateWeirdBaseline(advanceWeird(after, move, true).state, 'w'));
    expect(Math.min(...rook)).toBeLessThan(Math.max(...rook));
    const { candidates } = searchWeirdBot(state, { maxDepth: 1 });
    expect(candidates.find(({ move }) => move.via === 'forceCastle')!.score).toBe(Math.max(...rook));
  });

  it('search: tôn trọng deadline', () => {
    let clock = 0;
    const state = setup('k7/8/8/8/8/8/1q6/K6R w - - 0 1');
    const result = searchWeirdBot(state, { maxDepth: 30, deadline: 500, now: () => (clock += 100) });
    expect(result.depth).toBeGreaterThanOrEqual(1);
    expect(result.depth).toBeLessThan(30);
    expect(clock).toBeLessThanOrEqual(600);
    expect(result.candidates.map(({ move }) => move)).toEqual([{ from: 'a1', to: 'b2', via: 'normal' }]);
  });

  it('search: hết giờ giữa vòng 1', () => {
    const state = setup(HANGING_QUEEN);
    const roots = legalMoves(state).length;
    let evaluations = 0;
    const evaluate: WeirdEvaluator = (position, side) => {
      evaluations++;
      return evaluateWeirdBaseline(position, side);
    };
    // Danh sách dự phòng chấm đúng một lần mỗi nước gốc; quá deadline ngay khi vòng 1 chấm nút đầu tiên.
    const now = () => (evaluations > roots ? 1_000 : 0);
    const result = searchWeirdBot(state, { maxDepth: 3, deadline: 500, now, evaluate });
    expect(result.depth).toBe(0);
    expect(result.candidates).toHaveLength(roots);
    expect(result.candidates[0].move).toEqual({ from: 'c3', to: 'd5', via: 'normal' });
    expect(result.candidates[0].score).toBe(evaluateWeirdBaseline(child(state, result.candidates[0].move), 'w'));
  });

  it('search: lặp thế chấm hòa, không làm bẩn bảng', () => {
    // Chỉ hai Mã đi được (Vua bị choáng, không có thời tiết nên choáng không giảm).
    // 1.Nf3 Nf6 2.Ng5 Ng8 3.Nf3 lặp lại thế sau 1.Nf3 (lặp trên đường đi); 1.Nh3 Nh6 2.Ng5 Ng8 3.Nf3 tới cùng thế, cùng halfmove, mà không lặp.
    // Ghi điểm dính lặp vào bảng sẽ làm nhánh 1.Nh3 nhận nhầm điểm 0 của nhánh lặp.
    const state = setup('k5n1/8/8/8/8/8/8/K5N1 w - - 0 1', {}, { a1: { stun: 1 }, a8: { stun: 1 } });
    const evaluate = hashedEvaluate(23);
    const { candidates, depth } = searchWeirdBot(state, { maxDepth: 5, evaluate });
    expect(depth).toBe(5);
    const score = (to: string) => candidates.find(({ move }) => move.to === to)!.score;
    // Nhánh lặp: sau 1.Nf3 Nf6 2.Ng5 Ng8, nước 3.Nf3 lặp thế trên đường đi nên bị chấm hòa 0.
    let line = withSeen(state);
    for (const [from, to] of [['g1', 'f3'], ['g8', 'f6'], ['f3', 'g5'], ['f6', 'g8']]) line = child(line, { from, to, via: 'normal' });
    const repeat = searchWeirdBot(line, { maxDepth: 1, evaluate }).candidates.find(({ move }) => move.to === 'f3')!;
    expect(repeat.score).toBe(0);
    expect(score('h3')).not.toBe(0); // nhánh không lặp không bị nhiễm điểm hòa
  });

  it('search: điểm ứng viên gốc chính xác', () => {
    const state = setup('4k3/3p4/8/1n2p3/3P4/2N5/1B6/4K3 w - - 0 1');
    const { candidates, depth } = searchWeirdBot(state, { maxDepth: 2 });
    expect(depth).toBe(2);
    for (const { move, score } of candidates) {
      expect(score).toBe(minimax(child(withSeen(state), move), 1, evaluateWeirdBaseline, 'w', 1));
    }
  });

  it('search: thế đã kết thúc', () => {
    const mate = setup('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1');
    expect(weirdStatus(mate).over).toBe(true);
    expect(searchWeirdBot(mate, { maxDepth: 3 })).toEqual({ candidates: [], depth: 0, nodes: 0 });
  });
});

/** Điểm giả (theo Trắng) chỉ phụ thuộc khoá thế, đủ rải để lặp thế (0) là lựa chọn tốt nhất ở vài nút. */
function hashedEvaluate(salt: number): WeirdEvaluator {
  return (position, side) => {
    let hash = salt;
    for (const char of position.seen[position.seen.length - 1]) hash = (hash * 31 + char.charCodeAt(0)) | 0;
    const score = (Math.abs(hash) % 201) - 150;
    return side === 'w' ? score : -score;
  };
}
