import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from './board';
import { analyseWeird } from './engine';
import { advanceWeird, legalMoves, newWeirdGame, playWeird, weirdStatus, type MoveInput } from './game';
import { PRESETS, presetFor } from './loadout';
import { abilityCases as cases, capture } from '../../training/fixtures/ability-v2';
import { at, setup, withWeather } from './test-utils';
import { weirdHintSnapshot, weirdPublicSnapshot } from './view';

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
