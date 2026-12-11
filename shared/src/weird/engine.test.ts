import { describe, expect, it } from 'vitest';
import { nameOf, type AbilityCode, type WeirdState } from './board';
import { analyseWeird } from './engine';
import { advanceWeird, legalMoves, newWeirdGame, playWeird, weirdStatus, type MoveInput } from './game';
import { PRESETS, presetFor } from './loadout';
import type { WeirdEvent } from './moves';
import { at, setup } from './test-utils';

function advance(state: WeirdState, input: MoveInput) {
  const legal = legalMoves(state).find((move) =>
    nameOf(move.from) === input.from && nameOf(move.to) === input.to
    && (!input.via || move.kind === input.via) && move.promotion === input.promotion,
  );
  if (!legal) throw new Error(`Missing legal action: ${JSON.stringify(input)}`);
  const next = advanceWeird(state, legal);
  const played = playWeird(state, input);
  expect(played).toMatchObject({ state: next.state, events: next.events });
  return next;
}

const capture = '4k3/8/8/3n4/8/2N5/8/4K3 w - - 0 1';
const cases: { ability: AbilityCode; fen: string; loadout: Record<string, AbilityCode[]>; move: MoveInput; event: WeirdEvent['type'] }[] = [
  { ability: 'shield', fen: capture, loadout: { d5: ['shield'] }, move: { from: 'c3', to: 'd5' }, event: 'shield' },
  { ability: 'break', fen: capture, loadout: { c3: ['break'], d5: ['shield'] }, move: { from: 'c3', to: 'd5' }, event: 'ignore' },
  { ability: 'jump', fen: '4k3/8/3p4/8/8/3P4/8/3RK3 w - - 0 1', loadout: { d1: ['jump'] }, move: { from: 'd1', to: 'd6', via: 'jump' }, event: 'capture' },
  { ability: 'boom', fen: '7k/8/8/3p4/2N1P3/8/8/3QK3 w - - 0 1', loadout: { d5: ['boom'] }, move: { from: 'd1', to: 'd5' }, event: 'boom' },
  { ability: 'confident', fen: '7k/8/p7/3p4/2P5/2N5/8/7K w - - 0 1', loadout: { c3: ['confident'] }, move: { from: 'c3', to: 'd5' }, event: 'boost' },
  { ability: 'zombie', fen: '7k/8/8/3p4/8/8/Q7/7K w - - 0 1', loadout: { d5: ['zombie'] }, move: { from: 'a2', to: 'd5' }, event: 'zombie' },
  { ability: 'castle', fen: '4kr2/8/8/8/8/8/8/4K2R w K - 0 1', loadout: { h1: ['castle'] }, move: { from: 'e1', to: 'g1', via: 'forceCastle' }, event: 'ability' },
  { ability: 'struggle', fen: '3b3k/8/1pp5/2p5/K1P4r/N7/8/2n5 b - - 0 1', loadout: { b6: ['boom'], a3: ['struggle'] }, move: { from: 'b6', to: 'b5' }, event: 'crown' },
  { ability: 'quick', fen: '4k3/8/8/8/8/8/2p5/2B1K3 w - - 0 1', loadout: { c1: ['quick'] }, move: { from: 'c1', to: 'c2', via: 'quick' }, event: 'capture' },
  { ability: 'fear', fen: 'Q7/8/3k4/8/8/8/8/n6K w - - 0 1', loadout: { a1: ['fear'] }, move: { from: 'a8', to: 'a1' }, event: 'fear' },
  { ability: 'bash', fen: '4k3/8/8/4n3/4P3/8/8/4K3 w - - 0 1', loadout: { e4: ['bash'] }, move: { from: 'e4', to: 'e5', via: 'bash' }, event: 'push' },
];

describe('Weird engine', () => {
  it.each(cases)('giữ đúng luật $ability trong nhánh tìm kiếm', ({ ability, fen, loadout, move, event }) => {
    const state = setup(fen, loadout);
    const next = advance(state, move);
    expect(next.events).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'ability', ability }),
      expect.objectContaining({ type: event }),
    ]));
  });

  it('giữ Force Castle ở cùng lượt cho cả nước thêm và bỏ nước thêm', () => {
    const { fen, loadout, move } = cases.find(({ ability }) => ability === 'castle')!;
    const next = advance(setup(fen, loadout), move).state;
    expect(next.turn).toBe('w');
    expect(next.extra).toBe(5);
    const analysis = analyseWeird(next, { mode: 'review', maxDepth: 2 });
    expect(analysis.best?.from).toBe('f1');
    expect(advance(next, analysis.best!).state.turn).toBe('b');
    expect(advance(next, { from: 'f1', to: 'f1', via: 'pass' }).state).toMatchObject({ extra: null, turn: 'b' });
  });

  it('xem xét chiếu hết, phong cấp và ván đã kết thúc', () => {
    const mate = setup('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
    const result = analyseWeird(mate, { mode: 'review', maxDepth: 2 });
    expect(result.best).toMatchObject({ from: 'a1', to: 'a8' });
    const after = advance(mate, result.best!).state;
    expect(weirdStatus(after)).toMatchObject({ over: true, reason: 'checkmate' });
    expect(analyseWeird(after, { mode: 'review' })).toMatchObject({ best: null, line: [] });

    const promotion = setup('7k/P7/8/8/8/8/8/6K1 w - - 0 1');
    const promoted = analyseWeird(promotion, { mode: 'review', maxDepth: 1 }).best!;
    expect(promoted).toMatchObject({ from: 'a7', to: 'a8', promotion: 'q' });
    expect(at(advance(promotion, promoted).state, 'a8')?.type).toBe('q');
  });

  it('gợi ý giống nhau khi chỉ khác kỹ năng đối thủ chưa lộ', () => {
    const plain = setup(capture);
    const hidden = setup(capture, { d5: ['shield'] });
    const hint = analyseWeird(plain, { maxDepth: 1 });
    expect(hint.best).toMatchObject({ from: 'c3', to: 'd5' });
    expect(analyseWeird(hidden, { maxDepth: 1 })).toEqual(hint);
    expect(analyseWeird(hidden, { mode: 'review', maxDepth: 1 }).score).toBeLessThan(hint.score);
  });

  it('giữ luật kết thúc và giới hạn thông tin khi thử bộ đánh giá huấn luyện', () => {
    const hidden = setup(capture, { d5: ['shield'] });
    const plain = setup(capture);
    const evaluate = (state: WeirdState) => state.board.some((piece) => piece?.abilities.includes('shield')) ? 100 : 0;
    expect(analyseWeird(hidden, { evaluate, maxDepth: 1 })).toEqual(analyseWeird(plain, { evaluate, maxDepth: 1 }));
    const mate = setup('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
    const result = analyseWeird(mate, { mode: 'review', maxDepth: 1, evaluate: () => 0 });
    expect(result.best).toMatchObject({ from: 'a1', to: 'a8' });
    expect(result.score).toBeGreaterThan(0);
  });

  it('trả đường hợp lệ, giữ nguyên trạng thái gốc và dừng theo giới hạn node', () => {
    const state = newWeirdGame({ w: presetFor('w', PRESETS[1]), b: presetFor('b', PRESETS[2]) });
    const original = JSON.stringify(state);
    const limited = analyseWeird(state, { mode: 'review', maxDepth: 4, maxNodes: 38 });
    expect(limited.nodes).toBe(38);
    expect(limited.depth).toBe(1);
    expect(limited.line).toHaveLength(1);
    let current = state;
    for (const action of analyseWeird(state, { mode: 'review' }).line) current = advance(current, action).state;
    expect(JSON.stringify(state)).toBe(original);
  });
});
