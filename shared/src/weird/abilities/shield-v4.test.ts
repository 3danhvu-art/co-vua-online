import { describe, expect, it } from 'vitest';
import { type AbilityCode, nameOf, parseSquare, spend, type WeirdState } from '../board';
import { labShieldSacrificeMoves, legalMoves, playWeird, weirdFromFen, weirdInCheck, weirdStatus, withSeen } from '../game';
import { hiddenFrom } from '../cards/hidden';
import { withCards } from '../cards/test-utils';
import { withWeather } from '../test-utils';
import { shieldForecast } from '../moves';
import { initWeather } from '../weather';
import { tickLabDisease } from '../weather/diseaseLab';
import { naturalCold } from '../weather/snow';
import { kill, type Tick } from '../weather/skills';
import { wardOf } from './shield';

const idx = (s: string) => parseSquare(s)!;
const mirrorSquare = (s: string) => s[0] + (9 - Number(s[1]));
function mirrorFen(s: string): string {
  const [board, turn, rights, ep, half, full] = s.split(' ');
  const flip = (v: string) => (v === v.toLowerCase() ? v.toUpperCase() : v.toLowerCase());
  const reversed = board.split('/').reverse().join('/').replace(/[a-z]/gi, flip);
  const swapped = (rights.match(/[kqKQ]/g) ?? []).map(flip);
  return [reversed, turn === 'w' ? 'b' : 'w', [...'KQkq'].filter((r) => swapped.includes(r)).join('') || '-',
    ep === '-' ? '-' : mirrorSquare(ep), half, full].join(' ');
}

describe.each([false, true])('Khiên mới (ruleset 4) • đảo màu %s', (flip) => {
  const c = (s: string) => (flip ? mirrorSquare(s) : s);
  const build = (fen: string, abilities: Record<string, AbilityCode[]>, ruleset: 4 | 'legacy' = 4): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen(flip ? mirrorFen(fen) : fen);
    const board = [...raw.board];
    for (const [sq, list] of Object.entries(abilities)) board[idx(c(sq))] = { ...board[idx(c(sq))]!, abilities: list };
    return withSeen({ ...raw, board, ...(ruleset === 4 ? { ruleset } : {}) });
  };
  const at = (s: WeirdState, sq: string) => s.board[idx(c(sq))];
  const run = (s: WeirdState, a: string, b: string, own = false) => {
    const v = playWeird(s, { from: c(a), to: c(b), ...(own && { breakOwnShield: true as const }) });
    if (!v || v === 'forbidden') throw Error(`${a}→${b}`);
    return v;
  };
  const targets = (s: WeirdState, a: string) =>
    legalMoves(s).filter((m) => m.from === idx(c(a))).map((m) => nameOf(m.to)).sort();
  // Mã trắng b4 ăn Mã đen d3 mang Khiên.
  const X10 = '7k/8/8/8/1N6/3n4/7P/K7 w - - 0 1';

  it('X01: Khiên thật đỡ đòn ăn, bị tiêu, rồi Mã chỉ có 4 đích dấu cộng', () => {
    const s = build(X10, { d3: ['shield'] });
    const r = run(s, 'b4', 'd3');
    expect(r.events.some((e) => e.type === 'shield' && e.against === 'capture')).toBe(true);
    expect(r.events.some((e) => e.type === 'labWard' && e.blocked)).toBe(true);
    expect(at(r.state, 'b4')).toMatchObject({ type: 'n' });
    expect(at(r.state, 'd3')).toMatchObject({ type: 'n', spent: ['shield'], labQuiet: true, wait: 0 });
    expect(targets(r.state, 'd3')).toEqual(['c3', 'd2', 'd4', 'e3'].map(c).sort());
    expect(playWeird(r.state, { from: c('d3'), to: c('b4') })).toBeNull();
  });

  it('lượt hồi không ăn: ô có quân địch kề bên bị loại', () => {
    const s = build('7k/8/8/8/1N1P4/3n4/7P/K7 w - - 0 1', { d3: ['shield'] });
    const r = run(s, 'b4', 'd3');
    expect(targets(r.state, 'd3')).toEqual(['c3', 'd2', 'e3'].map(c).sort());
  });

  it('lượt hồi không chiếu ngay: chỉ cảnh báo, và Khiên không còn nữa', () => {
    const s = build('7k/8/8/8/1N6/3r4/K6P/8 w - - 0 1', { d3: ['shield'] });
    const r = run(s, 'b4', 'd3');
    const after = run(r.state, 'd3', 'd2');
    expect(weirdInCheck(after.state)).toBe(false);
    expect(shieldForecast(after.state)).toEqual({ king: idx(c('a2')), sources: [idx(c('d2'))] });
    expect(wardOf(after.state, at(after.state, 'd2')!)).toBeUndefined();
  });

  it('quân mang Khiên không đi nước chiếu hết (nước bị bác), tự phá thì được', () => {
    const s = build('7k/8/5KQ1/8/8/8/8/8 w - - 0 1', { g6: ['shield'] });
    expect(playWeird(s, { from: c('g6'), to: c('g7') })).toBeNull();
    const r = run(s, 'g6', 'g7', true);
    expect(at(r.state, 'g7')?.spent).toContain('shield');
    expect(weirdStatus(r.state)).toMatchObject({ over: true, winner: s.turn, reason: 'checkmate' });
  });

  it('độc 100 giết quân, Khiên không đỡ và không bị tiêu', () => {
    const s = build('7k/8/8/8/8/3n4/7P/K7 w - - 0 1', { d3: ['shield'] });
    const board = [...s.board];
    board[idx(c('d3'))] = { ...board[idx(c('d3'))]!, labPoison: 100 };
    const next = playWeird({ ...s, board, labDisease: { ply: 0, tiles: [] } }, { from: c('h2'), to: c('h3') });
    if (!next || next === 'forbidden') throw Error('h2h3');
    expect(next.state.board.some((p) => p?.type === 'n')).toBe(false);
    expect(next.events.some((e) => e.type === 'shield')).toBe(false);
    expect(next.events.some((e) => e.type === 'labDisease' && e.effect === 'lost')).toBe(true);
    // Hàm tick trực tiếp: cùng kết quả.
    const events: never[] = [];
    const direct = [...board];
    tickLabDisease(direct, { ...s, labDisease: { ply: 0, tiles: [] } }, { ...s.castling }, events);
    expect(direct[idx(c('d3'))]).toBeNull();
  });

  it('Cấp Tốc lên 3 giết quân, Khiên không đỡ', () => {
    const s = build('7k/8/8/8/8/3n4/7P/K7 w - - 0 1', { d3: ['shield'] });
    const weather = initWeather(1);
    const board = [...s.board];
    board[idx(c('d3'))] = { ...board[idx(c('d3'))]!, snowRapid: 2, snowRapidAt: -1 };
    const tick: Tick = { board, weather, events: [], died: false, ruleset: 4 };
    naturalCold(tick, idx(c('d3')), 'snow');
    expect(tick.board[idx(c('d3'))]).toBeNull();
    expect(tick.died).toBe(true);
    expect(tick.events.some((e) => e.type === 'shield')).toBe(false);
    expect(tick.events.some((e) => e.type === 'coldDeath')).toBe(true);
  });

  it('chết cháy: Khiên đỡ, cháy về 0, quân vào hồi dấu cộng', () => {
    const s = build('7k/8/8/8/8/3n4/7P/K7 w - - 0 1', { d3: ['shield'] });
    const board = [...s.board];
    board[idx(c('d3'))] = { ...board[idx(c('d3'))]!, burn: 5 };
    const tick: Tick = { board, weather: initWeather(1), events: [], died: false, ruleset: 4 };
    expect(kill(tick, idx(c('d3')), 'burned')).toBe(false);
    expect(tick.board[idx(c('d3'))]).toMatchObject({ burn: 0, spent: ['shield'], labQuiet: true, wait: 0 });
    expect(tick.events.some((e) => e.type === 'shield' && e.against === 'weather')).toBe(true);
  });

  it('ván không có ruleset: Khiên vẫn là đứng yên 1 lượt như cũ', () => {
    const s = build(X10, { d3: ['shield'] }, 'legacy');
    expect(s.ruleset).toBeUndefined();
    const r = run(s, 'b4', 'd3');
    expect(at(r.state, 'd3')).toMatchObject({ spent: ['shield'], wait: 1 });
    expect(at(r.state, 'd3')?.labQuiet).toBeUndefined();
    expect(targets(r.state, 'd3')).toEqual([]);
    const tick: Tick = { board: [...s.board], weather: initWeather(1), events: [], died: false };
    tick.board[idx(c('d3'))] = { ...tick.board[idx(c('d3'))]!, burn: 5 };
    expect(kill(tick, idx(c('d3')), 'burned')).toBe(false);
    expect(tick.board[idx(c('d3'))]).toMatchObject({ wait: 1 });
    expect(tick.board[idx(c('d3'))]?.labQuiet).toBeUndefined();
  });

  it.each(['boom', 'fear'] as const)('Khiên đỡ hiệu ứng %s: sống, lượt kế chỉ đi 1 ô dấu cộng', (code) => {
    const s = build('7k/8/8/3p4/2N5/8/8/3Q3K w - - 0 1', { d5: [code], c4: ['shield'] });
    const r = run(s, 'd1', 'd5');
    expect(r.events.some((e) => e.type === 'shield' && e.against === code)).toBe(true);
    expect(at(r.state, 'c4')).toMatchObject({ type: 'n', spent: ['shield'], labQuiet: true, wait: 0, fear: 0 });
    const reply = run(r.state, 'h8', 'h7');
    expect(targets(reply.state, 'c4')).toEqual(['b4', 'c3', 'c5', 'd4'].map(c).sort());
  });

  it('Break ăn quân mang Khiên: ăn được, Break tiêu một lần, cả khi đang bị chiếu', () => {
    const calm = build('k7/8/8/3n4/8/8/Q7/7K w - - 0 1', { d5: ['shield'], a2: ['break'] });
    const r1 = run(calm, 'a2', 'd5');
    expect(at(r1.state, 'd5')).toMatchObject({ type: 'q', spent: ['break'] });
    expect(r1.events.some((e) => e.type === 'ignore' && e.abilities.includes('shield'))).toBe(true);
    expect(r1.events.filter((e) => e.type === 'ability' && e.ability === 'break')).toHaveLength(1);
    const checked = build('k7/8/8/8/8/8/Q4n2/7K w - - 0 1', { f2: ['shield'], a2: ['break'] });
    expect(weirdInCheck(checked)).toBe(true);
    const r2 = run(checked, 'a2', 'f2');
    expect(at(r2.state, 'f2')).toMatchObject({ type: 'q', spent: ['break'] });
    expect(r2.events.filter((e) => e.type === 'ability' && e.ability === 'break')).toHaveLength(1);
    expect(r2.events.some((e) => e.type === 'ignore' && e.abilities.includes('shield'))).toBe(true);
    expect(r2.events.some((e) => e.type === 'shield')).toBe(false);
  });

  it('wardOf: ruleset 4 đọc kỹ năng còn dùng được, ngoài ruleset 4 đọc labWard', () => {
    const s = build(X10, { d3: ['shield'], b4: ['rebound'] });
    const knight = at(s, 'd3')!, rebounder = at(s, 'b4')!;
    expect(wardOf(s, knight)).toBe('shield');
    expect(wardOf(s, rebounder)).toBe('rebound');
    expect(wardOf(s, spend(knight, 'shield'))).toBeUndefined();
    expect(wardOf({}, knight)).toBeUndefined();
    expect(wardOf({}, { ...knight, labWard: 'rebound' })).toBe('rebound');
    expect(wardOf(s, { ...knight, labWard: 'rebound', abilities: [] })).toBeUndefined();
  });

  it('thế chỉ còn hai Tượng cùng màu ô: hoà thiếu quân, trừ khi một Tượng còn Khiên', () => {
    const fen = '7k/8/8/8/8/4b3/8/2B1K3 w - - 0 1';
    expect(weirdStatus(build(fen, {})).over).toBe(true);
    expect(weirdStatus(build(fen, { c1: ['shield'] })).over).toBe(false);
    expect(weirdStatus(build(fen, { c1: ['shield'] }, 'legacy')).over).toBe(true);
  });
});

describe('Tự phá Khiên xét theo từng nước khi ván có thời tiết hoặc bài (ruleset 4)', () => {
  // Trắng chỉ còn đúng một nước: g6→g7 phá Khiên, chiếu hết.
  const base = (ruleset: 4 | 'legacy' = 4): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen('r5nk/5K2/5NP1/8/8/8/8/4rr2 w - - 0 1');
    const board = [...raw.board];
    board[idx('g6')] = { ...board[idx('g6')]!, abilities: ['shield'] };
    return withSeen({ ...raw, board, ...(ruleset === 4 ? { ruleset } : {}) });
  };
  const INPUT = { from: 'g6', to: 'g7', breakOwnShield: true as const };
  const holes = (s: WeirdState, squares: string[]) =>
    withWeather(s, { kind: 'disaster', tiles: [{ skill: 'collapse', squares: squares.map(idx), left: 6 }] });
  const play = (s: WeirdState) => {
    const r = playWeird(s, INPUT);
    if (!r || r === 'forbidden') throw Error('nước tự phá bị bác');
    return r;
  };

  it.each<[string, () => WeirdState]>([
    ['có thời tiết, hố ở chỗ khác', () => holes(base(), ['a3'])],
    ['có bài', () => withCards(base())],
  ])('%s: vẫn tự phá được và chiếu hết', (_name, build) => {
    const s = build();
    expect(labShieldSacrificeMoves(s).map((m) => nameOf(m.to))).toEqual(['g7']);
    const r = play(s);
    expect(r.events[0]).toMatchObject({ type: 'labShieldSacrifice', from: 'g6', to: 'g7' });
    expect(r.state.board[idx('g7')]?.spent).toContain('shield');
    expect(weirdStatus(r.state)).toMatchObject({ over: true, winner: 'w' });
  });

  it('ô đích là Hố Sụt: riêng nước đó không hợp lệ', () => {
    const s = holes(base(), ['g7']);
    expect(labShieldSacrificeMoves(s)).toHaveLength(0);
    expect(playWeird(s, INPUT)).toBeNull();
  });

  it('Vua địch khuất trong sương: không mở nước tự phá (không để lộ vị trí Vua)', () => {
    const s = withCards(base(), (cards) => ({ ...cards, fog: { color: 'b', left: 3 } }));
    expect(hiddenFrom(s, 'w').has(idx('h8'))).toBe(true);
    expect(labShieldSacrificeMoves(s)).toHaveLength(0);
  });

  it('quân ẩn chặn đường: bác nước tự phá, không mất Khiên, không mất lượt', () => {
    const { seen: _seen, ...raw } = weirdFromFen('R7/8/n7/8/7k/8/8/4K3 w - - 0 1');
    const board = raw.board.map((p, i) => (i === idx('a8') ? { ...p!, abilities: ['shield' as const] } : p));
    const s = withCards(withSeen({ ...raw, board, ruleset: 4 }), (cards) => ({ ...cards, fog: { color: 'b', left: 3 } }));
    expect(labShieldSacrificeMoves(s).map((m) => nameOf(m.to))).toContain('a4');
    expect(playWeird(s, { from: 'a8', to: 'a4', breakOwnShield: true })).toBe('forbidden');
    expect(s.board[idx('a8')]!.spent).toEqual([]);
  });

  it('luật cũ giữ nguyên: có thời tiết hoặc bài thì không tự phá', () => {
    const legacy = base('legacy');
    const s = { ...legacy, board: legacy.board.map((p, i) => (i === idx('g6') ? { ...p!, abilities: [], labWard: 'shield' as const } : p)) };
    expect(labShieldSacrificeMoves(withCards(s))).toHaveLength(0);
    expect(labShieldSacrificeMoves(holes(s, ['a3']))).toHaveLength(0);
  });
});
