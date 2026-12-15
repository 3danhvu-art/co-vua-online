import { describe, expect, it } from 'vitest';
import { MATE } from '../engine';
import { advanceWeird, legalMoves, newWeirdGame, weirdStatus, withSeen } from '../game';
import { setup } from '../test-utils';
import { weirdHintSnapshot, type WeirdHintSnapshot } from '../view';
import { chooseBotMove, LEVELS, pickCandidate, planBotTurn, weirdBotDepth, type BotLevel } from './levels';
import { searchWeirdBot, type Candidate } from './search';
import { evaluateWeirdBot } from './evaluate';
import type { WeirdState } from '../board';

const cand = (score: number, to = 'a1'): Candidate => ({ move: { from: 'a2', to, via: 'normal' }, score });
const LIST = [cand(100, 'b1'), cand(90, 'b2'), cand(60, 'b3'), cand(-100, 'b4'), cand(-250, 'b5'), cand(-600, 'b6')];

describe('levels', () => {
  it('levels: hằng số mức', () => {
    expect(LEVELS).toEqual({
      easy: { ms: 1500, maxDepth: 15, window: 150 },
      medium: { ms: 2100, maxDepth: 15, window: 40 },
      hard: { ms: 2800, maxDepth: 15, window: 0 },
    });
  });

  it('chỉ tăng trần d15 cho thế chiến thuật; đã kết thúc thì không tìm hoặc đánh bài', () => {
    const routine = newWeirdGame({ w: {}, b: {} });
    const checked = setup('4k3/8/8/8/8/8/8/K3R3 b - - 0 1');
    const narrow = setup('7k/8/8/8/8/1pr5/8/K7 w - - 0 1');
    const promotion = setup('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    const mate = setup('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1');
    expect(weirdStatus(checked)).toMatchObject({ check: true });
    expect(weirdStatus(narrow)).toMatchObject({ check: false });
    expect(legalMoves(narrow).length).toBeGreaterThan(1);
    expect(legalMoves(narrow).length).toBeLessThanOrEqual(4);
    expect(legalMoves(promotion).length).toBeGreaterThan(4);
    for (const level of Object.keys(LEVELS) as BotLevel[]) {
      expect(weirdBotDepth(routine, level)).toBe(14);
      expect(weirdBotDepth(checked, level)).toBe(15);
      expect(weirdBotDepth(narrow, level)).toBe(15);
      expect(weirdBotDepth(promotion, level)).toBe(15);
      expect(weirdBotDepth(mate, level)).toBe(0);
      expect(planBotTurn(weirdHintSnapshot(mate), level)).toEqual({ actions: [], candidates: [] });
    }
  });

  it('levels: Khó luôn chọn tốt nhất', () => {
    for (const r of [0, 0.5, 0.99]) expect(pickCandidate(LIST, 'hard', () => r)[0]).toBe(LIST[0]);
  });

  it('levels: Vừa chỉ chọn trong cửa sổ 40', () => {
    for (const r of [0, 0.3, 0.6, 0.99]) {
      const [first] = pickCandidate(LIST, 'medium', () => r);
      expect(100 - first.score).toBeLessThanOrEqual(40);
    }
    expect(pickCandidate(LIST, 'medium', () => 0.99)[0]).toBe(LIST[2]);
  });

  it('levels: Dễ với random() = 0.1 chọn nhóm 150–400 khi có', () => {
    const [first] = pickCandidate(LIST, 'easy', () => 0.1);
    expect(first.score).toBeLessThan(100 - 150);
    expect(first.score).toBeGreaterThanOrEqual(100 - 400);
    // không có nhóm đó thì ở trong cửa sổ 150
    const near = [cand(100), cand(50)];
    expect(pickCandidate(near, 'easy', () => 0.1)[0].score).toBeGreaterThanOrEqual(-50);
    // random() = 0.9 ở lại cửa sổ 150
    expect(100 - pickCandidate(LIST, 'easy', () => 0.9)[0].score).toBeLessThanOrEqual(150);
  });

  it('levels: trả đủ danh sách, người được chọn đứng đầu, còn lại theo điểm', () => {
    const out = pickCandidate(LIST, 'easy', () => 0.1);
    expect(out).toHaveLength(LIST.length);
    expect(new Set(out)).toEqual(new Set(LIST));
    const rest = out.slice(1).map((c) => c.score);
    expect(rest).toEqual([...rest].sort((a, b) => b - a));
  });

  it('levels: không chọn nước thua ngay khi còn nước khác', () => {
    const list = [cand(-200), cand(-MATE + 3, 'b1'), cand(-MATE / 2, 'b2')];
    for (const level of ['easy', 'medium', 'hard'] as BotLevel[]) {
      for (const r of [0, 0.1, 0.5, 0.99]) {
        const [first] = pickCandidate(list, level, () => r);
        expect(first.score).toBe(-200);
      }
    }
    // mọi nước đều thua: vẫn trả nước tốt nhất
    const lost = [cand(-MATE + 5), cand(-MATE + 1, 'b1')];
    expect(pickCandidate(lost, 'hard', () => 0)[0].score).toBe(-MATE + 5);
    expect(pickCandidate([], 'hard', () => 0)).toEqual([]);
  });

  it('chooseBotMove: không đọc seen/rng, nhận WeirdHintSnapshot', () => {
    const state = setup('4k3/7p/8/3q4/8/2N5/8/4K3 w - - 0 1');
    const snap: WeirdHintSnapshot = weirdHintSnapshot(state);
    const run = (s: WeirdHintSnapshot) => chooseBotMove(s, 'hard', () => 0.5, makeClock());
    const a = run(snap);
    const b = run({ ...snap, seen: ['rác'], rng: 123 } as unknown as WeirdHintSnapshot);
    expect(b).toEqual(a);
    expect(a[0].move).toEqual({ from: 'c3', to: 'd5', via: 'normal' });
  });

  it('chooseBotMove: thế đã kết thúc trả danh sách rỗng', () => {
    const mate = setup('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1');
    expect(chooseBotMove(weirdHintSnapshot(mate), 'easy')).toEqual([]);
  });

  it('levels: tự đấu Khó vs Dễ', () => {
    const NODES = 1000;
    const START = '4k3/pppp1ppp/8/8/8/8/PPPP1PPP/R3K2R w KQ - 0 1';
    const MAX_HALF = 120;
    let hardWins = 0;
    let easyWins = 0;
    let unfinished = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const random = lcg(seed);
      const hardIsWhite = seed % 2 === 1;
      let state: WeirdState = withSeen(setup(START));
      let plies = 0;
      while (!weirdStatus(state).over && plies < MAX_HALF) {
        const hardTurn = (state.turn === 'w') === hardIsWhite;
        const { candidates } = searchWeirdBot(state, { maxDepth: hardTurn ? 3 : 2, maxNodes: NODES, evaluate: evaluateWeirdBot });
        const [pick] = pickCandidate(candidates, hardTurn ? 'hard' : 'easy', random);
        const move = legalMoves(state).find((m) => m.from === parse(pick.move.from) && m.to === parse(pick.move.to) && m.kind === pick.move.via
          && m.promotion === pick.move.promotion)!;
        state = advanceWeird(state, move, false).state;
        plies++;
      }
      const status = weirdStatus(state);
      if (!status.over) unfinished++;
      else if (status.winner) (status.winner === 'w') === hardIsWhite ? hardWins++ : easyWins++;
    }
    expect(hardWins, `Khó ${hardWins}, Dễ ${easyWins}, chưa xong ${unfinished}`).toBeGreaterThanOrEqual(4);
  }, 60_000);
});

function parse(name: string): number {
  return name.charCodeAt(0) - 97 + 8 * (Number(name[1]) - 1);
}

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

function makeClock(): () => number {
  let t = 0;
  return () => (t += 100);
}
