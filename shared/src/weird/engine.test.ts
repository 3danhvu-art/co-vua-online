import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from './board';
import { analyseWeird, WEIRD_JUDGE_PROFILES, WEIRD_ANALYSIS_LIMITS, type WeirdAnalysis } from './engine';
import { LEVELS } from './bot/levels';
import { advanceWeird, legalMoves, newWeirdGame, playAction, playWeird, weirdReviewLeaf, weirdStatus, type MoveInput, type WeirdAction } from './game';
import { PRESETS, presetFor } from './loadout';
import { abilityCases as cases, capture } from '../../training/fixtures/ability-v2';
import { at, setup, withWeather } from './test-utils';
import { reviewSpecialActions } from './reviewActions';
import { stateFromHintSnapshot, weirdHintSnapshot, weirdPublicSnapshot } from './view';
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
    const { browser, deep } = WEIRD_JUDGE_PROFILES;
    expect(browser.hint).toEqual({ maxDepth: 15, maxNodes: 45_000, ms: 1600 });
    expect(browser.review).toEqual({ maxDepth: 16, maxNodes: 120_000, ms: 4000 });
    expect(browser.review.maxDepth).toBeGreaterThan(Math.max(...Object.values(LEVELS).map((level) => level.maxDepth)));
    expect(deep.hint).toEqual({ maxDepth: 18, maxNodes: 150_000, ms: 3200 });
    expect(deep.review).toEqual({ maxDepth: 20, maxNodes: 400_000, ms: 8000 });
    const state = newWeirdGame({ w: {}, b: {} });
    const played = { from: 'e2', to: 'e4' };
    const full = analyseWeird(state, { mode: 'review', maxDepth: 1, played });
    let tick = 0;
    const timed = analyseWeird(state, { mode: 'review', interactive: true, played,
      now: () => ++tick > 3 ? browser.review.ms : 0 });
    expect(timed.depth).toBe(1);
    expect(timed.nodes).toBe(32);
    expect(timed.playedScore).toBeDefined();
    expect(timed.playedScore).toBe(full.playedScore);
    expect(timed.line).toEqual(full.line);
  });

  it('chỉ dùng ngân sách Deep nếu người gọi chọn tường minh', () => {
    const state = newWeirdGame({ w: {}, b: {} });
    const timed = () => {
      let tick = 0;
      return () => ++tick > 3 ? WEIRD_JUDGE_PROFILES.browser.review.ms : 0;
    };
    const config = { mode: 'review' as const, maxDepth: 2 };
    expect(analyseWeird(state, { ...config, interactive: true, now: timed() }).depth).toBe(1);
    expect(analyseWeird(state, { ...config, profile: 'deep', now: timed() }).depth).toBe(2);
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

  it('chỉ phát vòng đã hoàn tất và giữ cả hai điểm ở cùng độ sâu khi ngắt', () => {
    const state = newWeirdGame({ w: {}, b: {} });
    const played = { from: 'e2', to: 'e4' };
    const progress: WeirdAnalysis[] = [];
    const result = analyseWeird(state, {
      mode: 'review', interactive: true, played, maxNodes: 38, now: () => 0,
      onIteration: (round) => progress.push(round),
    });
    expect(progress.map(({ depth, nodes }) => [depth, nodes])).toEqual([[1, 21]]);
    expect(result).toEqual({ ...progress[0], nodes: 38 });
    const independent = analyseWeird(state, { mode: 'review', maxDepth: 1, played });
    expect(result.playedScore).toBe(independent.playedScore);
    expect(result.score).toBe(independent.score);
    const hint = analyseWeird(state, {
      mode: 'hint', interactive: true, maxDepth: 1, onIteration: () => { throw new Error('Hint sent Review progress'); },
    });
    expect(hint.depth).toBe(1);
  });

  it('chấm nước nhập thành không ghi via theo đúng biến thể đã chơi, không theo thứ tự tìm', () => {
    const state = setup('4k3/8/8/8/8/8/P7/4K2R w K - 0 1', { h1: ['castle'] });
    const played = { from: 'e1', to: 'g1' };
    const options = { mode: 'review' as const, maxDepth: 1, interactive: true, now: () => 0,
      evaluate: (s: WeirdState) => s.extra !== null ? 500 : 0 };
    const actual = playAction(state, played);
    if (!actual || actual === 'forbidden') throw new Error('Expected castle');
    expect(actual.state.extra).toBeNull();
    expect(analyseWeird(state, { ...options, played })).toMatchObject({ score: 500, playedScore: 0 });
    expect(analyseWeird(state, { ...options, played: { ...played, via: 'forceCastle' } })).toMatchObject({ playedScore: 500 });
  });

  it('trạng thái lá tìm kiếm giống luật thật, kể cả lặp thế và lá cứu chiếu', () => {
    const original = setup('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
    const last = original.seen.at(-1)!;
    const repeated = { ...original, seen: [last, last, last] };
    const cardOnly = withHand(setup('8/3p4/8/8/8/6q1/5k2/7K w - - 0 1'), 'w', ['reinforce']);
    const pass = withWeather(setup('k7/8/8/8/8/8/7P/7K w - - 0 1', {}, { h1: { stun: 2 }, h2: { stun: 2 } }), { kind: 'ice' });
    for (const state of [original, repeated, cardOnly, pass, ...cases.map(({fen, loadout}) => setup(fen, loadout))]) {
      // Call before legalMoves / weirdStatus so the early-exit path is exercised.
      const quick = weirdReviewLeaf(state);
      expect(quick.status).toEqual(weirdStatus(state));
      expect(quick.hasBoardMove).toBe(legalMoves(state).length > 0);
    }
    expect(weirdReviewLeaf(repeated).status).toMatchObject({ over: true, reason: 'threefold' });
    expect(weirdReviewLeaf(cardOnly)).toMatchObject({ status: { over: false }, hasBoardMove: false });
    expect(legalMoves(pass).map(({kind}) => kind)).toEqual(['pass']);
  });

  it('cache tìm kiếm không đổi điểm đối chiếu ở cùng độ sâu và không dùng chung thế trùng bàn', () => {
    const base = withWeather(setup('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1'), {
      kind: 'ice', tiles: [{ skill: 'wall', squares: [parseSquare('d4')!], left: 4 }],
    });
    const ghost = playAction(withHand(base, 'w', ['reinforce']), { card: 'reinforce', hand: 0, targets: ['a1'], piece: 'n' });
    if (!ghost || ghost === 'forbidden') throw new Error('Expected Ghost');
    const samples: [WeirdState, WeirdAction][] = [
      [base, { from: 'g1', to: 'f3' }],
      [withHand(base, 'w', ['reinforce']), { from: 'g1', to: 'f3' }],
      [ghost.state, { ghost: { from: 'g1', to: 'f3' } }],
      [withHand(setup('8/3p4/8/8/8/6q1/5k2/7K w - - 0 1'), 'w', ['reinforce']),
        { card: 'reinforce', hand: 0, targets: ['a1'], piece: 'r' }],
    ];
    for (const [state, played] of samples) {
      const options = { mode: 'review' as const, maxDepth: 2, maxNodes: 4096, played };
      const plain = analyseWeird(state, options);
      const faster = analyseWeird(state, { ...options, interactive: true, now: () => 0 });
      expect(faster).toMatchObject({ depth: 2, score: plain.score, playedScore: plain.playedScore });
      let current = state;
      for (const action of faster.actionLine ?? faster.line) {
        const result = playAction(current, action);
        if (!result || result === 'forbidden') throw new Error('Illegal Review cache line');
        current = result.state;
      }
    }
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
      if (position.weather!.ply === 11) hintDepthOne.push(position);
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

  it('điểm công khai không đổi theo kỹ năng chưa lộ của cả hai bên hoặc RNG', () => {
    const plain = withWeather(setup(capture), { kind: 'lava', ply: 10, next: 20, rng: 1 });
    const hidden = withWeather(setup(capture, { c3: ['quick'], d5: ['shield'] }), {
      kind: 'lava', ply: 10, next: 23, rng: 99,
    });
    expect(weirdPublicSnapshot(hidden)).toEqual(weirdPublicSnapshot(plain));
    expect(analyseWeird(hidden, { mode: 'public' })).toEqual(analyseWeird(plain, { mode: 'public' }));
  });

  it('chiếu theo ô đã cảnh báo, bỏ ô Vua cần bốc lại và không sinh đợt ẩn', () => {
    const state = withWeather(setup(capture), {
      kind: 'disaster', ply: 10, next: 11,
      plan: { skill: 'collapse', at: 11, squares: [parseSquare('d5')!, parseSquare('e8')!] },
    });
    const move = legalMoves(state).find((action) => nameOf(action.from) === 'e1' && nameOf(action.to) === 'f1')!;
    const projected = advanceWeird(state, move, true);
    expect(at(projected.state, 'd5')).toBeNull();
    expect(projected.state.weather).toMatchObject({ rng: state.weather!.rng, next: null, pending: null, plan: null });
    expect(projected.events).toContainEqual({ type: 'skill', skill: 'collapse', squares: ['d5'] });
    const actual = advanceWeird(state, move);
    expect(actual.state.weather?.pending).not.toBeNull();
    expect(actual.events).toContainEqual({ type: 'skill', skill: 'collapse', squares: ['d5', expect.any(String)] });
  });

  it('tìm tĩnh nhìn thấy quân vừa ăn có thể bị bắt lại', () => {
    const state = setup('4k3/8/4p3/3n4/8/8/8/3QK3 w - - 0 1');
    const result = analyseWeird(state, { mode: 'review', maxDepth: 1 });
    expect(result.best).not.toMatchObject({ from: 'd1', to: 'd5' });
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


  it('Review phát lại nước giả hoặc bỏ nước giả; Hint không nhận đường thật', () => {
    const s = withHand(setup('k7/7p/8/8/8/8/7P/4K1N1 w - - 0 1'), 'w', ['reinforce']);
    const ok = (state: WeirdState, input: WeirdAction) => {
      const r = playAction(state, input);
      if (!r || r === 'forbidden') throw new Error('Invalid regression fixture action');
      return r.state;
    };
    const ghost = ok(s, { card: 'reinforce', hand: 0, targets: ['a1'], piece: 'n' });
    const fake = { ghost: { from: 'g1', to: 'f3' } }, pass = { ghost: null };
    const moved = ok(ghost, fake);
    expect(playWeird(ghost, { from: 'g1', to: 'e2' })).toBeNull();
    expect(reviewSpecialActions(ghost)).toEqual(expect.arrayContaining([fake, pass]));
    for (const played of [fake, pass]) {
      const review = analyseWeird(ghost, { mode: 'review', maxDepth: 2, played, evaluate: () => 0 });
      expect(review).toMatchObject({ best: null, depth: 2, line: [], specialActions: true });
      expect(review.actionLine?.[0]).toEqual(played);
      expect(review.actionLine).toHaveLength(2);
      review.actionLine!.reduce(ok, ghost);
      expect(ok(ghost, played).board[parseSquare('g1')!]?.id).toBe('g1');
    }
    for (const root of [ghost, moved]) {
      const engineRoot = stateFromHintSnapshot(weirdHintSnapshot(root));
      expect(analyseWeird(engineRoot, { mode: 'hint', maxDepth: 3 })).toEqual({
        limitedBy: 'ghost', best: null, line: [], score: null, depth: 0, nodes: 0,
      });
    }

    let resumed = ok(moved, { from: 'a8', to: 'b8' });
    resumed = ok(resumed, pass);
    resumed = ok(resumed, { from: 'b8', to: 'a8' });
    resumed = ok(resumed, pass);
    resumed = ok(resumed, { from: 'a8', to: 'b8' });
    expect(resumed.cards?.ghost?.turns).toBe(1);
    resumed = ok(resumed, pass);
    resumed = ok(resumed, { from: 'b8', to: 'a8' });
    expect(resumed.cards?.ghost).toBeNull();
    const after = analyseWeird(resumed, { mode: 'review', maxDepth: 2 });
    expect(after.specialActions).toBeUndefined();
    expect(after.line).toHaveLength(2);
    expect(after.line.reduce(ok, resumed).turn).toBe('w');
  });

  it('Review dùng luật bóng giả cho nước Tốt ăn hụt, rồi vẫn đi tiếp được', () => {
    const s = withHand(setup('k7/8/8/8/4p3/8/8/4K1N1 w - - 0 1'), 'w', ['reinforce']);
    const activated = playAction(s, { card: 'reinforce', hand: 0, targets: ['a1'], piece: 'n' });
    if (!activated || activated === 'forbidden') throw new Error('Expected Ghost');
    const fake = playAction(activated.state, { ghost: { from: 'g1', to: 'f3' } });
    if (!fake || fake === 'forbidden') throw new Error('Expected decoy');
    const hit = { from: 'e4', to: 'f3' };
    const r = analyseWeird(fake.state, { mode: 'review', played: hit, maxDepth: 2, evaluate: () => 0 });
    expect(r).toMatchObject({ depth: 2, playedScore: 0, specialActions: true,
      actionLine: [expect.objectContaining(hit), expect.objectContaining({ ghost: null })] });
    const applied = playAction(fake.state, r.actionLine![0]);
    if (!applied || applied === 'forbidden') throw new Error('Expected legal decoy hit');
    expect(applied.events).toContainEqual({ type: 'ghostHit', piece: 'g1', square: 'f3' });
    expect(at(applied.state, 'g1')?.id).toBe('g1');
    expect(playAction(applied.state, r.actionLine![1])).not.toBeNull();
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
    const s = withHand(setup(fen), 'w', ['cool', 'reinforce']);
    expect(weirdStatus(s).over).toBe(false);
    expect(legalMoves(s)).toHaveLength(0);
    const card = { card: 'reinforce', hand: 1, targets: ['a1'], piece: 'r' } as const;
    const r = analyseWeird(s, { mode: 'review', maxDepth: 2, maxNodes: 4096, played: card, evaluate: () => 0 });
    expect(r).toMatchObject({ line: [], depth: 2, best: null, specialActions: true,
      actionLine: [card, expect.objectContaining({ ghost: null })] });
    expect(reviewSpecialActions(s).every((a) => 'card' in a && a.card === 'reinforce')).toBe(true);
    const played = playAction(s, r.actionLine![0]);
    if (!played || played === 'forbidden') throw new Error('Expected legal reinforce');
    expect(at(played.state, 'a1')).toMatchObject({ type: 'r', masked: true });
    expect(playAction(played.state, r.actionLine![1])).not.toBeNull();
    expect(analyseWeird(s, { mode: 'hint' })).toMatchObject({ limitedBy: 'card', best: null, score: null, depth: 0 });
    expect(analyseWeird(setup(fen), { mode: 'review' })).toEqual({ best: null, line: [], score: 0, depth: 0, nodes: 1 });
  });

  it('nhận lá Dời Ô cứu chiếu khi không có nước bàn, loại mục tiêu không cứu chiếu', () => {
    const square = parseSquare('d2')!;
    const s = withHand(withWeather(setup('k7/8/8/8/8/8/6PP/r6K w - - 0 1'), {
      kind: 'ice', tiles: [{ skill: 'wall', squares: [square], left: 4 }],
    }), 'w', ['breakTile', 'shiftTile', 'cool']);
    expect(weirdStatus(s)).toEqual({ over: false, turn: 'w', check: true });
    expect(legalMoves(s)).toHaveLength(0);
    const card = { card: 'shiftTile', hand: 1, targets: ['d2', 'd1'] } as const;
    expect(reviewSpecialActions(s)).toContainEqual(card);
    expect(reviewSpecialActions(s)).not.toContainEqual({ ...card, targets: ['d2', 'e2'] });
    const r = analyseWeird(s, { mode: 'review', maxDepth: 1, played: card, evaluate: () => 0 });
    expect(r).toMatchObject({ actionLine: [card], specialActions: true, depth: 1 });
    const p = playAction(s, r.actionLine![0]);
    if (!p || p === 'forbidden') throw new Error('Expected Shift Tile to resolve check');
    expect(p.state.turn).toBe('b');
    expect(p.state.weather!.tiles[0]).toMatchObject({ squares: [parseSquare('d1')!], left: 3 });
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

describe('Tìm kiếm trong ván đợt 4.1', () => {
  const pin = 'k3r3/8/8/3q4/4P3/8/8/3RK3 w - - 0 1';
  const take = { from: 'd1', to: 'd5' };
  const hint = { mode: 'hint', maxDepth: 1, maxNodes: 384, explain: true } as const;

  it('không đề xuất ăn quân nếu vụ nổ giả định mở đường chiếu, dù có hay không có Boom', () => {
    const plain = setup(pin);
    const hidden = setup(pin, { d5: ['boom'] });
    expect(playWeird(plain, take)).toHaveProperty('state');
    expect(playWeird(hidden, take)).toBe('forbidden');
    const result = analyseWeird(hidden, hint);
    expect(result).toEqual(analyseWeird(plain, hint));
    expect(result.best).not.toMatchObject(take);
    expect(playWeird(hidden, result.best!)).toHaveProperty('state');
    expect(analyseWeird(plain, { ...hint, mode: 'public' }).best).toMatchObject(take);
    expect(analyseWeird(plain, { ...hint, mode: 'review' }).best).toMatchObject(take);
  });

  it.each(['break', 'shield'] as const)('vẫn cho phép bắt Hậu khi %s ngăn vụ nổ mở đường chiếu', skill => {
    const state = setup(pin, { d5: ['boom'], [skill === 'break' ? 'd1' : 'e4']: [skill] });
    expect(playWeird(state, take)).toHaveProperty('state');
    expect(analyseWeird(state, hint).best).toMatchObject(take);
  });

  it('không loại nước ăn khi Boom đã lộ trên quân khác', () => {
    const state = setup(pin, { e8: ['boom'] }, { e8: { shown: ['boom'] } });
    expect(analyseWeird(state, hint).best).toMatchObject(take);
  });

  it.each(['rock', 'collapse'] as const)('vẫn tính nước cứu Xe trước %s và không đổi điểm khi tìm đủ', skill => {
    const state = withWeather(setup('7k/8/8/8/8/8/8/R6K b - - 0 1'), {
      kind: skill === 'rock' ? 'lava' : 'disaster', pending: { skill, at: 2, squares: [parseSquare('a1')!] },
    });
    const result = analyseWeird(state, hint);
    expect(result.depth).toBe(1);
    expect(result.line[1]?.from).toBe('a1');
    expect(result.score).toBe(analyseWeird(state, { ...hint, phase4Corpus: true }).score);
  });

  it('không khẳng định chiếu hết khi chỉ có một nước thoát dễ bị Boom', () => {
    const state = setup('4r2k/8/8/8/8/1n1n4/4PP2/3RKB2 w - - 0 1');
    expect(legalMoves(state)).toHaveLength(1);
    expect(weirdStatus(state).over).toBe(false);
    const result = analyseWeird(state, hint);
    expect(result).toMatchObject({ depth: 0, best: null, line: [] });
    if (result.score === null) throw new Error('Expected a scored position');
    expect(Math.abs(result.score)).toBeLessThan(50_000);
  });

  it('chấm trọn cả bước Xe trong gợi ý nhanh và giữ cùng ngân sách', () => {
    const state = withWeather(setup('k1nr4/8/1p6/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] }), {
      kind: 'disaster', pending: { skill: 'collapse', at: 2, squares: [parseSquare('b6')!] },
    });
    const result = analyseWeird(state, {
      ...hint, maxNodes: 72, evaluate: s => s.board.some(p => p?.spent.includes('castle')) ? 100 : 0,
    });
    expect(result).toMatchObject({ fallback: true, depth: 0, score: 100,
      line: [{ via: 'forceCastle' }, { from: 'f1' }] });
    expect(result.nodes).toBeLessThanOrEqual(72);
    expect(result.review).toBeUndefined();
    const extra = advance(state, result.best!).state;
    expect(advance(extra, result.line[1]).state).toMatchObject({ turn: 'b', extra: null });
  });

  it('không trả biến dở dang khi một nút không đủ chấm toàn bộ lựa chọn', () => {
    expect(analyseWeird(setup(pin), { ...hint, maxNodes: 1 })).toMatchObject({
      best: null, depth: 0, nodes: 1, line: [],
    });
  });
});

describe('Thanh công khai đợt 4.2', () => {
  it('không thay đổi điểm tạm, điểm cuối hoặc ngân sách khi thay trang bị bí mật và RNG', () => {
    const collect = (a: number, b: number) => {
      const state = newWeirdGame({ w: presetFor('w', PRESETS[a]), b: presetFor('b', PRESETS[b]) });
      const weather = withWeather(state, { kind: 'ice', rng: a + 41, next: 15 + b });
      const updates: WeirdAnalysis[] = [];
      const final = analyseWeird(weather, { mode: 'public', ...WEIRD_ANALYSIS_LIMITS.public,
        explain: true, onPublicPreview: data => updates.push(data) });
      expect(updates.length).toBeLessThanOrEqual(1);
      expect(final.nodes).toBeLessThanOrEqual(2048);
      return { updates, final };
    };
    expect(collect(0, 1)).toEqual(collect(2, 0));
  });

  it('không gửi điểm công khai khi gợi ý hoặc xem lại', () => {
    const state = newWeirdGame({ w: presetFor('w', PRESETS[1]), b: presetFor('b', PRESETS[2]) });
    for (const mode of ['hint', 'review'] as const) {
      const result = analyseWeird(state, { ...WEIRD_ANALYSIS_LIMITS.public, mode, maxNodes: 800,
        onPublicPreview: () => { throw new Error('unexpected public preview'); } });
      expect(result.nodes).toBeLessThanOrEqual(800);
    }
  });
});
