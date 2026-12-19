import { describe, expect, it } from 'vitest';
import { type AbilityCode, nameOf, parseSquare, type WeirdState } from '../board';
import { legalMoves, playWeird, weirdFromFen, weirdInCheck, withSeen } from '../game';
import { initWeather } from '../weather';
import { applyFirePillar } from '../weather/labFirePillar';
import { applyRockslide } from '../weather/labRockslide';
import type { Tick } from '../weather/skills';
import { withWeather } from '../test-utils';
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

describe.each([false, true])('Phản Chấn (ruleset 4) • đảo màu %s', (flip) => {
  const c = (s: string) => (flip ? mirrorSquare(s) : s);
  const build = (fen: string, abilities: Record<string, AbilityCode[]>, ruleset: 4 | 'legacy' = 4): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen(flip ? mirrorFen(fen) : fen);
    const board = [...raw.board];
    for (const [sq, list] of Object.entries(abilities)) board[idx(c(sq))] = { ...board[idx(c(sq))]!, abilities: list };
    return withSeen({ ...raw, board, ...(ruleset === 4 ? { ruleset } : {}) });
  };
  const at = (s: WeirdState, sq: string) => s.board[idx(c(sq))];
  const run = (s: WeirdState, a: string, b: string) => {
    const v = playWeird(s, { from: c(a), to: c(b) });
    if (!v || v === 'forbidden') throw Error(`${a}→${b}`);
    return v;
  };
  const targets = (s: WeirdState, a: string) =>
    legalMoves(s).filter((m) => m.from === idx(c(a))).map((m) => nameOf(m.to)).sort();
  const froms = (s: WeirdState) => new Set(legalMoves(s).map((m) => nameOf(m.from)));
  // Xe trắng d1 ăn Mã đen d5 mang Phản Chấn; Tốt trắng h2 và Xe trắng a2 là quân khác.
  const X = '7k/8/8/3n4/8/8/R6P/K2R4 w - - 0 1';

  it('Xe ăn quân Phản Chấn: đòn bị chặn, Xe bị choáng ở lượt kế, Phản Chấn tiêu', () => {
    const s = build(X, { d5: ['rebound'] });
    expect(wardOf(s, at(s, 'd5')!)).toBe('rebound');
    const r = run(s, 'd1', 'd5');
    expect(r.events.some((e) => e.type === 'labWard' && e.ward === 'rebound' && e.blocked)).toBe(true);
    expect(at(r.state, 'd1')).toMatchObject({ type: 'r' });
    expect(at(r.state, 'd5')).toMatchObject({ type: 'n', spent: ['rebound'] });
    expect(wardOf(r.state, at(r.state, 'd5')!)).toBeUndefined();
    const after = run(r.state, 'h8', 'g8');
    expect(at(after.state, 'd1')?.labStun).toBe(true);
    // Lượt của phe bị bật lại: Xe d1 đứng yên, quân khác đi bình thường.
    const mine = froms(after.state);
    expect(mine.has(c('d1'))).toBe(false);
    expect(mine.has(c('a2'))).toBe(true);
    expect(mine.has(c('h2'))).toBe(true);
  });

  it('stun chỉ kéo dài một lượt phe, rồi Xe đi lại được', () => {
    const s = build(X, { d5: ['rebound'] });
    const r = run(s, 'd1', 'd5');
    const a = run(r.state, 'h8', 'g8');
    const b = run(a.state, 'a2', 'a3');
    const d = run(b.state, 'g8', 'h8');
    expect(froms(d.state).has(c('d1'))).toBe(true);
    expect(at(d.state, 'd1')?.labStun).toBeUndefined();
  });

  it('Phản Chấn chỉ đỡ một lần: lần ăn thứ hai bắt được quân', () => {
    const s = build(X, { d5: ['rebound'] });
    const r = run(s, 'd1', 'd5');
    const a = run(r.state, 'h8', 'g8');
    const b = run(a.state, 'a2', 'a3');
    const d = run(b.state, 'g8', 'h8');
    const e = run(d.state, 'd1', 'd5');
    expect(e.events.some((ev) => ev.type === 'capture')).toBe(true);
    expect(at(e.state, 'd5')).toMatchObject({ type: 'r' });
  });

  it('Break ăn xuyên Phản Chấn: quân bị ăn, Break tiêu một lần, kẻ ăn bị choáng', () => {
    const s = build(X, { d5: ['rebound'], d1: ['break'] });
    const r = run(s, 'd1', 'd5');
    expect(r.events.some((e) => e.type === 'capture')).toBe(true);
    expect(r.events.some((e) => e.type === 'labWard' && e.ward === 'rebound' && !e.blocked)).toBe(true);
    expect(at(r.state, 'd5')).toMatchObject({ type: 'r', spent: ['break'] });
    expect(r.events.filter((e) => e.type === 'ability' && e.ability === 'break')).toHaveLength(1);
    const after = run(r.state, 'h8', 'g8');
    expect(at(after.state, 'd5')?.labStun).toBe(true);
    expect(froms(after.state).has(c('d5'))).toBe(false);
    expect(froms(after.state).has(c('a2'))).toBe(true);
  });

  it('đang bị chiếu: ăn quân Phản Chấn không phải lối thoát (như Khiên), Break thì ăn được và bị choáng', () => {
    const fen = '7k/8/8/3R4/8/8/8/K2r4 w - - 0 1';
    for (const code of ['rebound', 'shield'] as const) {
      const s = build(fen, { d1: [code] });
      expect(weirdInCheck(s)).toBe(true);
      expect(targets(s, 'd5')).not.toContain(c('d1'));
      expect(playWeird(s, { from: c('d5'), to: c('d1') })).toBe('forbidden');
    }
    const s = build(fen, { d1: ['rebound'], d5: ['break'] });
    expect(targets(s, 'd5')).toContain(c('d1'));
    const r = run(s, 'd5', 'd1');
    expect(r.events.some((e) => e.type === 'capture')).toBe(true);
    expect(at(r.state, 'd1')).toMatchObject({ type: 'r', spent: ['break'] });
    const after = run(r.state, 'h8', 'g8');
    expect(at(after.state, 'd1')?.labStun).toBe(true);
  });

  it.each(['boom', 'fear'] as const)('hiệu ứng %s trúng quân Phản Chấn: tác động bình thường, không tiêu Phản Chấn', (code) => {
    const s = build('7k/8/8/3p4/2N5/8/8/3Q3K w - - 0 1', { d5: [code], c4: ['rebound'] });
    const r = run(s, 'd1', 'd5');
    expect(r.events.some((e) => e.type === 'shield' || e.type === 'labWard')).toBe(false);
    const knight = at(r.state, 'c4');
    if (code === 'boom') expect(knight).toBeNull();
    else expect(knight).toMatchObject({ spent: [], fear: expect.any(Number) });
    if (code === 'fear') expect(knight!.fear).toBeGreaterThan(0);
  });

  it('ván không có ruleset: kỹ năng rebound không có tác dụng bảo hộ', () => {
    const s = build(X, { d5: ['rebound'] }, 'legacy');
    expect(wardOf(s, at(s, 'd5')!)).toBeUndefined();
    const r = run(s, 'd1', 'd5');
    expect(r.events.some((e) => e.type === 'capture')).toBe(true);
  });

  it('Cột Lửa xếp Phản Chấn thật vào ưu tiên bảo hộ như labWard', () => {
    const s = build('7k/8/8/8/3n4/8/8/K7 b - - 0 1', { d4: ['rebound'] });
    const weather = initWeather(1);
    const board = [...s.board];
    const tick: Tick = { board, weather, events: [], died: false, ruleset: 4 };
    const squares = ['d4', 'c4', 'e4', 'f4'].map((q) => idx(c(q)));
    expect(applyFirePillar(tick, squares)).toEqual({ ok: false, reason: 'pillar:protection-priority' });
    expect(board[idx(c('d4'))]?.burn).toBe(0);
    // Không ruleset: kỹ năng rebound không phải bảo hộ nên không chặn.
    const legacy: Tick = { board: [...s.board], weather, events: [], died: false };
    expect(applyFirePillar(legacy, squares).ok).toBe(true);
  });

  it('Đá Lở giữ Phản Chấn thật (ruleset 4) như bảo hộ chưa quyết', () => {
    const s0 = build('7k/8/8/8/3n4/8/8/K7 b - - 0 1', { d4: ['rebound'] });
    const board = [...s0.board];
    board[idx(c('d4'))] = { ...board[idx(c('d4'))]!, stun: 1 };
    const s = withWeather({ ...s0, board }, { kind: 'disaster', rng: 3, next: 99 });
    const lane = { axis: 'rank' as const, index: Number(c('d4')[1]) - 1 };
    const r = applyRockslide(s, [lane]);
    if (r.ok) throw Error('unexpected success');
    expect(r.reason).toBe('protection-order-unset');
  });
});
