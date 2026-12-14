import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from './board';
import { analyseWeird, WEIRD_JUDGE } from './engine';
import { LEVELS } from './bot/levels';
import { advanceWeird, legalMoves, newWeirdGame, playAction, playWeird, weirdStatus, type MoveInput, type WeirdAction } from './game';
import { PRESETS, presetFor } from './loadout';
import { abilityCases as cases, capture } from '../../training/fixtures/ability-v2';
import { at, setup, withWeather } from './test-utils';
import { stateFromHintSnapshot, weirdHintSnapshot } from './view';
import { withHand } from './cards/test-utils';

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


describe('Weird engine', () => {
  it('tách trần Bot và trọng tài, không báo độ sâu mục tiêu khi hết giờ giữa vòng', () => {
    expect(WEIRD_JUDGE.hint.maxDepth).toBeGreaterThan(Math.max(...Object.values(LEVELS).map((level) => level.maxDepth)));
    expect(WEIRD_JUDGE.review.maxDepth).toBe(20);
    const state = newWeirdGame({ w: {}, b: {} });
    const played = { from: 'e2', to: 'e4' };
    const full = analyseWeird(state, { mode: 'review', maxDepth: 1, played });
    let tick = 0;
    const timed = analyseWeird(state, { mode: 'review', interactive: true, played,
      now: () => ++tick > 3 ? WEIRD_JUDGE.review.ms : 0 });
    expect(timed.depth).toBe(1);
    expect(timed.nodes).toBe(32);
    expect(timed.playedScore).toBeDefined();
    expect(timed.playedScore).toBe(full.playedScore);
    expect(timed.line).toEqual(full.line);
  });

  it('ưu tiên đường vòng trước nhưng vẫn chấm đúng nước đã chơi với cùng độ sâu', () => {
    const state = newWeirdGame({ w: {}, b: {} });
    const played = { from: 'a2', to: 'a3' };
    const options = { mode: 'review' as const, played, maxDepth: 3, maxNodes: 4096 };
    const baseline = analyseWeird(state, options);
    const ordered = analyseWeird(state, { ...options, interactive: true, now: () => 0 });
    expect(ordered.depth).toBe(3);
    expect(ordered.score).toBe(baseline.score);
    expect(ordered.playedScore).toBe(baseline.playedScore);
    let position = state;
    for (const move of ordered.line) position = advance(position, move).state;
  });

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
    // Xem lại thấy Shield thật nên chấm khác gợi ý.
    expect(analyseWeird(hidden, { mode: 'review', maxDepth: 1 }).score).not.toBe(hint.score);
  });

  it('chỉ gửi lịch thời tiết đã công bố, bỏ hạt giống khỏi payload', () => {
    const state = withWeather(setup(capture, { d5: ['shield'] }), {
      kind: 'lava', rng: 4321, ply: 10, next: 19, pending: { skill: 'rock', at: 12, squares: [] },
    });
    const snapshot = weirdHintSnapshot(state);
    expect(snapshot).not.toHaveProperty('seen');
    expect(snapshot.weather).not.toHaveProperty('rng');
    // Kỹ năng sắp tới và ô của nó là công khai (cảnh báo theo ô).
    expect(snapshot.weather?.pending).toEqual({ skill: 'rock', at: 12, squares: [] });
    expect(snapshot.weather?.next).toBeNull();
    expect(snapshot.board[parseSquare('d5')!]?.abilities).toEqual([]);
    expect(weirdHintSnapshot({ ...state, weather: { ...state.weather!, next: 18 } }).weather?.next).toBe(18);
  });

  it('tìm kiếm gợi ý chỉ thực thi thời tiết đang chạy, còn xem lại theo đợt thật', () => {
    const state = withWeather(setup(capture), {
      kind: 'lava', ply: 10, next: 11,
      tiles: [{ skill: 'carpet', squares: [parseSquare('d5')!], left: 2 }],
    });
    const hintDepthOne: WeirdState[] = [];
    analyseWeird(state, { maxDepth: 1, evaluate: (position) => {
      if (position.weather!.ply > 10) hintDepthOne.push(position);
      return 0;
    } });
    expect(hintDepthOne.length).toBeGreaterThan(0);
    for (const position of hintDepthOne) {
      expect(position.weather).toMatchObject({ ply: 11, rng: 0, pending: null, next: 11 });
      expect(position.weather!.tiles).toEqual([{ skill: 'carpet', squares: [parseSquare('d5')!], left: 1 }]);
    }
    expect(advance(state, { from: 'c3', to: 'd5' }).events).toContainEqual(
      expect.objectContaining({ type: 'wave', phase: 'start' }),
    );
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


  it('không đề xuất nước thật ở Lượt Ma hoặc bên đối thủ khi còn bóng giả', () => {
    const s = withHand(setup('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1'), 'w', ['ghost']);
    const ok = (state: WeirdState, input: WeirdAction) => {
      const r = playAction(state, input);
      if (!r || r === 'forbidden') throw new Error('Invalid regression fixture action');
      return r.state;
    };
    const ghost = ok(s, { card: 'ghost', hand: 0 });
    const moved = ok(ghost, { ghost: { from: 'g1', to: 'f3' } });
    expect(playWeird(ghost, { from: 'g1', to: 'e2' })).toBeNull();
    for (const root of [ghost, moved]) {
      expect(weirdStatus(root).over).toBe(false);
      for (const mode of ['hint', 'review'] as const) {
        const engineRoot = mode === 'hint' ? stateFromHintSnapshot(weirdHintSnapshot(root)) : root;
        expect(analyseWeird(engineRoot, { mode, maxDepth: 3 })).toEqual({
          limitedBy: 'ghost', best: null, line: [], score: null, depth: 0, nodes: 0,
        });
      }
    }

    let resumed = ok(moved, { from: 'a8', to: 'b8' });
    resumed = ok(resumed, { ghost: null });
    resumed = ok(resumed, { from: 'b8', to: 'a8' });
    resumed = ok(resumed, { ghost: null });
    resumed = ok(resumed, { from: 'a8', to: 'b8' });
    expect(resumed.cards?.ghost).toBeNull();
    // Bảo toàn chấm nước bàn khi Lượt Ma đã kết thúc.
    const line = analyseWeird(resumed, { mode: 'review', maxDepth: 2 }).line;
    expect(line).toHaveLength(2);
    for (const action of line) resumed = ok(resumed, action);
    expect(resumed.turn).toBe('w');
  });

  it('Sương Mù không biến vua/quân bị che thành hòa; Review còn dùng được với bàn thật', () => {
    const s = withHand(setup('r3k3/7p/8/8/8/8/P7/4K2R w - - 0 1'), 'w', ['fog']);
    const played = playAction(s, { card: 'fog', hand: 0 });
    if (!played || played === 'forbidden') throw new Error('Expected real Fog turn');
    const fog = played.state;
    const snapshot = weirdHintSnapshot(fog);
    expect(weirdStatus(fog).over).toBe(false);
    expect(snapshot.board.some((p) => p?.color === 'w')).toBe(false);
    expect(analyseWeird(stateFromHintSnapshot(snapshot), { mode: 'hint', interactive: true })).toEqual({
      limitedBy: 'fog', best: null, line: [], score: null, depth: 0, nodes: 0,
    });
    const move = { from: 'h7', to: 'h6' };
    const next = playAction(fog, move);
    if (!next || next === 'forbidden') throw new Error('Expected legal reply to Fog');
    expect(weirdStatus(next.state).over).toBe(false);
    expect(legalMoves(next.state)).toHaveLength(14);
    const review = analyseWeird(fog, { mode: 'review', maxDepth: 2, played: move });
    expect(review).toMatchObject({ depth: 2, playedScore: expect.any(Number) });
    expect(review.limitedBy).toBeUndefined();
    expect(review.best).not.toBeNull();
  });

  it('phân biệt thế chỉ có thể đánh bài với thế hết ván', () => {
    const fen = '8/3p4/8/8/8/6q1/5k2/7K w - - 0 1';
    const s = withHand(setup(fen), 'w', ['reinforce']);
    expect(weirdStatus(s).over).toBe(false);
    expect(legalMoves(s)).toHaveLength(0);
    expect(analyseWeird(s, { mode: 'review' })).toMatchObject({ limitedBy: 'card', best: null, score: null, depth: 0 });
    expect(analyseWeird(setup(fen), { mode: 'review' })).toEqual({ best: null, line: [], score: 0, depth: 0, nodes: 1 });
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
