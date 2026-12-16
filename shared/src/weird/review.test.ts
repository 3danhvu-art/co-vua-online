import { describe, expect, it } from 'vitest';
import { parseSquare } from './board';
import { searchWeirdBot } from './bot/search';
import { DECK_PRESETS } from './cards/catalog';
import { initCards } from './cards/state';
import { analyseWeird, MATE } from './engine';
import { advanceWeird, legalMoves } from './game';
import { tacticalMove } from './forcing';
import { setup, withWeather } from './test-utils';

const options = { mode: 'review', maxNodes: 4096, maxDepth: 1 } as const;
const trap = setup('4k3/8/4p3/3n4/8/8/8/3QK3 w - - 0 1');
const played = { from: 'd1', to: 'd5' };

describe('Chấm nước Weird khi xem lại', () => {
  it('thấy nước bắt lại sau khi Hậu ăn Mã dù chỉ tìm một lượt', () => {
    const { review } = analyseWeird(trap, { ...options, played });
    expect(review).toMatchObject({ kind: 'blunder', motif: 'trap', line: [played, { from: 'e6', to: 'd5' }] });
    expect(review!.immediate).toBeGreaterThan(0);
    expect(review!.score).toBeLessThan(0);
  });

  it('chỉ ghi nhận thí Hậu khi tìm được đòn tiếp theo', () => {
    const position = setup('5r1k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1');
    const move = { from: 'c4', to: 'g8' };
    expect(analyseWeird(position, { ...options, played: move }).review?.motif).not.toBe('sacrifice');
    const result = analyseWeird(position, { ...options, maxDepth: 3, played: move });
    expect(result.review).toMatchObject({
      kind: 'brilliant', motif: 'sacrifice', score: MATE - 3,
      line: [move, { from: 'f8', to: 'g8' }, { from: 'h6', to: 'f7' }],
    });
  });

  it('chấm đúng theo phía Đen và phân biệt bỏ lỡ chiếu hết', () => {
    const position = setup('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2');
    const mate = { from: 'd8', to: 'h4' };
    expect(analyseWeird(position, { ...options, played: mate }).review)
      .toMatchObject({ kind: 'best', immediate: MATE - 1, score: MATE - 1 });
    const missed = analyseWeird(position, { ...options, played: { from: 'b8', to: 'c6' } });
    expect(missed.review?.kind).toBe('miss');
  });

  it('giữ nguyên điểm của vòng hoàn tất gần nhất khi hết ngân sách', () => {
    const first = analyseWeird(trap, { ...options, played });
    const maxNodes = first.nodes + 18;
    const partial = analyseWeird(trap, { ...options, played, maxDepth: 4, maxNodes });
    expect(partial).toEqual({ ...first, nodes: maxNodes });
    expect(analyseWeird(trap, { ...options, played, maxNodes: 1 }).review).toBeUndefined();
  });

  it('không chấm khi đang chơi, khi đi sai luật, khi có sương hay bóng giả', () => {
    for (const mode of ['hint', 'public'] as const) {
      expect(analyseWeird(trap, { mode, played })).toEqual(analyseWeird(trap, { mode }));
    }
    expect(analyseWeird(trap, { ...options, played: { ...played, via: 'bash' } }).review).toBeUndefined();
    const { deck } = DECK_PRESETS[0];
    const cards = initCards({ w: deck, b: deck }, 11);
    for (const hidden of [{ fog: { color: 'b', left: 2 } }, { ghost: { color: 'b', turns: 1, at: {}, pieceId: "test" } }] as const) {
      const result = analyseWeird({ ...trap, cards: { ...cards, ...hidden } }, { ...options, played });
      expect(result.review).toBeUndefined();
    }
  });

  it('chấm hết lượt Force Castle trước khi tính điểm thời tiết', () => {
    const state = withWeather(setup('7k/8/8/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] }), {
      kind: 'disaster', tiles: [{ skill: 'collapse', squares: [parseSquare('g1')!], left: 6 }],
    });
    const result = analyseWeird(state, { ...options, played: { from: 'e1', to: 'g1', via: 'forceCastle' } });
    expect(result.review).toMatchObject({ immediate: -MATE + 2, score: -MATE + 2, kind: 'blunder' });
    expect(result.review?.line[1].from).toBe('f1');
  });
});

describe('Phản đòn bằng kỹ năng và thời tiết', () => {
  const base = setup('7k/8/8/4q3/4P3/8/8/7K b - - 0 1', { e4: ['bash'] });
  const squares = [parseSquare('e6')!];
  const waiting = { from: 'h8', to: 'g8' };

  it.each(['active', 'announced'])('thấy Bash đẩy Hậu vào hố (%s) ngay ở biên tìm kiếm', (phase) => {
    const state = withWeather(base, phase === 'active'
      ? { kind: 'disaster', tiles: [{ skill: 'collapse', squares, left: 3 }] }
      : { kind: 'disaster', pending: { skill: 'collapse', at: 2, squares } });
    const result = analyseWeird(state, { ...options, played: waiting });
    expect(result.review).toMatchObject({ kind: 'blunder', motif: 'counter', line: [waiting, { via: 'bash' }] });
    const bot = searchWeirdBot(state, { maxDepth: 1 });
    expect(bot.candidates.find(({ move }) => move.from === 'h8' && move.to === 'g8')?.score).toBeLessThan(0);
  });

  it('tính cả nước né của Xe trước cảnh báo sụp ô khi không có nước ăn', () => {
    const state = withWeather(setup('7k/8/8/8/8/8/8/R6K b - - 0 1'), {
      kind: 'disaster', pending: { skill: 'collapse', at: 2, squares: [parseSquare('a1')!] },
    });
    const result = analyseWeird(state, { ...options, played: waiting });
    expect(result.review?.line[1].from).toBe('a1');
    expect(result.review?.score).toBeLessThan(-400);
  });

  it('không coi cú đẩy thông thường là ăn quân', () => {
    const position = advanceWeird(base, legalMoves(base).find((m) => m.to === parseSquare('g8') && m.from === parseSquare('h8'))!).state;
    const push = legalMoves(position).find((m) => m.kind === 'bash' && m.to === parseSquare('e5'))!;
    expect(tacticalMove(position, push)).toBe(false);
  });

  it('tìm cả nước Quick chiếu không ăn quân', () => {
    const state = setup('7k/8/8/8/8/8/6R1/K7 w - - 0 1', { g2: ['quick'] });
    const check = legalMoves(state).find((m) => m.kind === 'quick' && m.to === parseSquare('h3'))!;
    expect(tacticalMove(state, check)).toBe(true);
  });
});

describe('Đợt 5.4 – sự kiện trong lượt và nhãn cùng độ sâu', () => {
  it('không phong Thiên tài khi ăn quân rồi bị bắt lại dù sau đó chiếu hết', () => {
    const state = setup('5rnk/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1');
    const result = analyseWeird(state, { ...options, maxDepth: 3, played: { from: 'c4', to: 'g8' } });
    expect(result.score).toBe(MATE - 3);
    expect(result.playedScore).toBe(result.score);
    expect(result.review?.kind).toBe('best');
    expect(result.review?.motif).toBeUndefined();
  });

  it('phân biệt mất Xe trước nước đáp với đòn phản công và nhận ra nước né hố', () => {
    const state = withWeather(setup('7k/7p/8/8/8/8/8/R6K w - - 0 1'), {
      kind: 'disaster', pending: { skill: 'collapse', at: 1, squares: [parseSquare('a1')!] },
    });
    const loss = analyseWeird(state, { ...options, maxDepth: 2, played: { from: 'h1', to: 'g1' } });
    expect(loss.review).toMatchObject({ weatherLoss: ['a1'], kind: 'blunder' });
    expect(loss.review?.motif).toBeUndefined();
    const escape = analyseWeird(state, { ...options, maxDepth: 2, played: loss.best! });
    expect(escape.review).toMatchObject({ escapedFrom: 'a1', kind: 'best' });
    expect(escape.playedScore).toBe(loss.score);
    expect(escape.review?.weatherLoss).toBeUndefined();
  });
});
