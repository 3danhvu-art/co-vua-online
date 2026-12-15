import { describe, expect, it } from 'vitest';
import type { Color } from '../../rules';
import { nameOf, parseSquare, type WeirdState } from '../board';
import { withCards } from '../cards/test-utils';
import { evaluateWeirdBaseline, MATE, type WeirdEvaluator } from '../engine';
import { advanceWeird, legalMoves, playAction, weirdInCheck, weirdStatus, withSeen, type MoveInput } from '../game';
import type { WeirdMove } from '../moves';
import { setup, withWeather } from '../test-utils';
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
  if (state.extra !== null || weirdInCheck(state)) return pick(scores(moves, 0));
  const loud = moves.filter((move) => move.kind === 'pass' || move.promotion || move.kind === 'enpassant'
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
    const { candidates } = searchWeirdBot(state, { maxDepth: 1, evaluate: evaluateWeirdBaseline });
    expect(candidates.find(({ move }) => move.via === 'forceCastle')!.score).toBe(Math.max(...rook));
  });

  it('search: Force Castle vào hố tính đến hết nửa nước thêm', () => {
    const base = setup('7k/8/8/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] });
    const state = withWeather(base, { kind: 'disaster', next: 99, tiles: [{ skill: 'collapse', squares: [parseSquare('g1')!], left: 6 }] });
    const castle: MoveInput = { from: 'e1', to: 'g1', via: 'forceCastle' };
    // Mọi cách đi tiếp nửa nước thêm đều làm Vua rơi hố.
    const after = child(state, castle);
    expect(after.extra).not.toBeNull();
    for (const move of legalMoves(after)) expect(weirdStatus(advanceWeird(after, move, true).state)).toMatchObject({ over: true, winner: 'b' });
    const lost = (candidates: { move: MoveInput; score: number }[]) =>
      candidates.find(({ move }) => move.via === 'forceCastle')!.score;
    expect(lost(searchWeirdBot(state, { maxDepth: 1 }).candidates)).toBeLessThanOrEqual(-MATE / 2);
    // Hết ngân sách ngay vòng 1: danh sách dự phòng cũng phải thấy thua.
    const fallback = searchWeirdBot(state, { maxNodes: 0 });
    expect(fallback.depth).toBe(0);
    expect(lost(fallback.candidates)).toBeLessThanOrEqual(-MATE / 2);
  });

  // Only the Black knight can capture e5. In an active Ghost phase, that board capture is illegal.
  const ghostBeforePush = (turns: number, paused?: true) => {
    const base = setup('6k1/p7/2n5/8/4P3/8/8/6K1 w - - 0 1');
    return withCards(base, (cards) => ({
      ...cards, ghost: { color: 'b', turns, paused, at: {}, pieceId: base.board[parseSquare('c6')!]!.id },
    }));
  };
  const push: MoveInput = { from: 'e4', to: 'e5', via: 'normal' };
  const pawnOnE5: WeirdEvaluator = (position) => position.board[parseSquare('e5')!]?.type === 'p' ? 100 : -400;

  it.each([2, Infinity])('search: pha Ma bắt buộc (%s) không sinh nước quân thật', (turns) => {
    const root = ghostBeforePush(turns);
    const forced = child(root, push);
    expect(playAction(forced, { from: 'c6', to: 'e5' })).toBeNull();
    expect(playAction(forced, { ghost: null })).not.toBeNull();
    expect(searchWeirdBot(forced, { maxNodes: 0 }).candidates).toEqual([]);

    const result = searchWeirdBot(root, { maxDepth: 2, maxNodes: 128, viewer: 'w', evaluate: pawnOnE5 });
    const pushed = result.candidates.find(({ move }) => move.from === push.from && move.to === push.to);
    expect(pushed?.score).toBe(100);
    expect(result.depth).toBeGreaterThanOrEqual(1);
    expect(result.nodes).toBeLessThanOrEqual(128);
    expect(result.candidates.every(({ move }) => playAction(root, move) !== null)).toBe(true);
  });

  it.each([ghostBeforePush(0), ghostBeforePush(2, true)])('search: Ma đã hết hoặc tạm ngắt vẫn được đi quân thật (%#)', (root) => {
    const forced = child(root, push);
    expect(playAction(forced, { from: 'c6', to: 'e5' })).not.toBeNull();
    expect(searchWeirdBot(root, { maxDepth: 1, evaluate: pawnOnE5 }).candidates.find(({ move }) => move.to === 'e5')?.score).toBe(-400);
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

  it('search: keepPartial giữ nước gốc đã tìm xong của vòng dở', () => {
    // Thế yên (không có nước ăn, không chiếu): lá vòng 1 là thế Đen đi, lá vòng 2 là thế Trắng đi.
    const state = setup('4k3/p7/8/8/8/8/7P/4K3 w - - 0 1');
    const oneDeep = searchWeirdBot(state, { maxDepth: 1, evaluate: evaluateWeirdBaseline }).candidates;
    const [first, second] = oneDeep.map(({ move }) => move);
    const replies = (move: MoveInput) => legalMoves(child(withSeen(state), move)).length;
    /** Lá 2 nửa nước theo nước gốc: first → atFirst, second → atSecond; lá 1 nửa nước dùng bộ chấm gốc. */
    const run = (atFirst: number, atSecond: number, roots: number, keepPartial?: boolean) => {
      let deep = 0;
      const evaluate: WeirdEvaluator = (position, side) => {
        if (position.turn === 'b') return evaluateWeirdBaseline(position, side);
        deep++;
        // Ô đến của nước gốc chỉ có quân Trắng khi chính nước đó đã đi.
        const played = (move: MoveInput) => position.board[parseSquare(move.to)!]?.color === 'w';
        return played(first) ? atFirst : played(second) ? atSecond : 0;
      };
      // Hết giờ ngay khi đã chấm đủ lá vòng 2 của `roots` nước gốc đầu.
      const budget = [first, second].slice(0, roots).reduce((sum, move) => sum + replies(move), 0);
      const now = () => (deep >= budget ? 1_000 : 0);
      return searchWeirdBot(state, { maxDepth: 3, deadline: 500, now, evaluate, keepPartial });
    };
    const best = oneDeep[0].score;

    // Mặc định: vòng dở bị bỏ.
    const dropped = run(best + 300, 0, 1);
    expect(dropped.depth).toBe(1);
    expect(dropped.candidates).toEqual(oneDeep);

    // Nước đầu (nước tốt nhất cũ) tìm xong ở độ sâu 2 với điểm cao hơn: giữ điểm mới.
    const kept = run(best + 300, 0, 1, true);
    expect(kept.depth).toBe(1);
    expect(kept.candidates[0]).toEqual({ move: first, score: best + 300 });
    expect(kept.candidates.slice(1)).toEqual(oneDeep.slice(1));

    // Điểm mới thấp hơn điểm cũ: giữ nguyên danh sách vòng trước.
    expect(run(best - 300, 0, 1, true).candidates).toEqual(oneDeep);

    // Nước thứ hai tìm xong và vượt nước tốt nhất cũ: lên đầu; nước đầu giữ điểm cũ.
    const promoted = run(best - 300, best + 300, 2, true);
    expect(promoted.candidates[0]).toEqual({ move: second, score: best + 300 });
    expect(promoted.candidates.slice(1)).toEqual(oneDeep.filter(({ move }) => move !== second));
  });

  it('search: lặp thế chấm hòa, không làm bẩn bảng', () => {
    // Hai Vua và hai Tượng bị khoá hoàn toàn trong góc, chỉ hai Mã đi được; không bộ đếm nào đổi giữa các ply.
    // 1.Nf3 Nf6 2.Ng5 Ng8 3.Nf3 lặp lại thế sau 1.Nf3 (lặp trên đường đi); 1.Nh3 Nh6 2.Ng5 Ng8 3.Nf3 tới cùng thế, cùng halfmove, mà không lặp.
    // Ghi điểm dính lặp vào bảng sẽ làm nhánh 1.Nh3 nhận nhầm điểm 0 của nhánh lặp.
    const state = setup('kb4n1/p1p5/P1P5/8/8/p1p5/P1P5/KB4N1 w - - 0 1');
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
    const { candidates, depth } = searchWeirdBot(state, { maxDepth: 2, evaluate: evaluateWeirdBaseline });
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
