import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from './board';
import { analyseWeird, WEIRD_ANALYSIS_LIMITS, type WeirdAnalysis } from './engine';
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
