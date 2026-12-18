import { describe, expect, it } from 'vitest';
import { type AbilityCode, nameOf, parseSquare, type Piece, type WeirdState } from '../board';
import { legalMoves, playWeird, weirdFromFen, weirdInCheck, weirdStatus, withSeen } from '../game';
import { withWeather } from '../test-utils';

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

describe.each([false, true])('Dịch Chuyển (ruleset 4) • đảo màu %s', (flip) => {
  const c = (s: string) => (flip ? mirrorSquare(s) : s);
  const build = (fen: string, abilities: Record<string, AbilityCode[]>, patch: Record<string, Partial<Piece>> = {}, ruleset: 4 | 'legacy' = 4): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen(flip ? mirrorFen(fen) : fen);
    const board = raw.board.map((p, i) => {
      if (!p) return p;
      const name = nameOf(i);
      const key = Object.keys({ ...abilities, ...patch }).find((k) => c(k) === name);
      return key ? { ...p, abilities: abilities[key] ?? p.abilities, ...patch[key] } : p;
    });
    return withSeen({ ...raw, board, ...(ruleset === 4 ? { ruleset } : {}) });
  };
  const at = (s: WeirdState, sq: string) => s.board[idx(c(sq))];
  const swaps = (s: WeirdState, from: string) =>
    legalMoves(s).filter((m) => m.kind === 'swap' && m.from === idx(c(from))).map((m) => nameOf(m.to)).sort();
  const swapTo = (s: WeirdState, a: string, b: string) => {
    const v = playWeird(s, { from: c(a), to: c(b), via: 'swap' });
    if (!v || v === 'forbidden') throw Error(`swap ${a}→${b}`);
    return v;
  };
  const right = flip ? 'bk' : 'wk';
  const sq = (...list: string[]) => list.map(c).sort();

  it('đổi chỗ Mã với Tượng cách 2 ô: tiêu kỹ năng, không ăn, halfmove + 1', () => {
    const s = build('4k3/p7/8/8/8/8/8/1N1BK2R w - - 0 1', { b1: ['swap'] });
    expect(swaps(s, 'b1')).toEqual(sq('d1'));
    const r = swapTo(s, 'b1', 'd1');
    expect(at(r.state, 'd1')).toMatchObject({ type: 'n', spent: ['swap'], shown: ['swap'], moved: true });
    expect(at(r.state, 'b1')).toMatchObject({ type: 'b', moved: true });
    expect(r.state.halfmove).toBe(1);
    expect(r.events.some((e) => e.type === 'capture')).toBe(false);
    expect(r.events[0]).toMatchObject({ type: 'ability', ability: 'swap' });
    expect(r.notation).toContain('[Dịch Chuyển]');
    // Chỉ một lần mỗi ván.
    const again = playWeird({ ...r.state, turn: s.turn }, { from: c('d1'), to: c('b1'), via: 'swap' });
    expect(again).toBeNull();
  });

  it('đổi với quân kề (khoảng cách 1), không với quân địch, không quá 2 ô', () => {
    const s = build('4k3/p7/8/8/8/2n5/1N1P4/2BBK2R w - - 0 1', { b2: ['swap'] });
    // c1 (1), d1 (2), d2 (2); c3 là quân địch, e1 là Vua ở xa 3 ô.
    expect(swaps(s, 'b2')).toEqual(sq('c1', 'd1', 'd2'));
  });

  it('không đổi chỗ với Vua', () => {
    const s = build('4k3/p7/8/8/8/8/8/2N1KB1R w - - 0 1', { c1: ['swap'] });
    expect(swaps(s, 'c1')).toEqual([]);
    const t = build('4k3/p7/8/8/8/8/8/3NK2R w - - 0 1', { d1: ['swap'] });
    expect(swaps(t, 'd1')).toEqual([]);
  });

  it('không đổi Tốt vào hàng cuối (cả hai chiều)', () => {
    const s = build('1N5k/1P6/8/8/8/8/8/K7 w - - 0 1', { b8: ['swap'], b7: ['swap'] });
    expect(swaps(s, 'b8')).toEqual([]);
    expect(swaps(s, 'b7')).toEqual([]);
    // Tốt đổi ở hàng thường thì được.
    const t = build('7k/8/8/3N4/8/1P6/8/K7 w - - 0 1', { b3: ['swap'] });
    expect(swaps(t, 'b3')).toEqual(sq('d5'));
  });

  it('Xe góc bị đổi đi mất quyền nhập thành cánh đó, dù là quân mang hay quân bị đổi', () => {
    const carrier = build('4k3/p7/8/8/8/8/6N1/4K2R w K - 0 1', { h1: ['swap'] });
    expect(carrier.castling[right]).toBe(true);
    expect(swapTo(carrier, 'h1', 'g2').state.castling[right]).toBe(false);
    const partner = build('4k3/p7/8/8/8/8/6N1/4K2R w K - 0 1', { g2: ['swap'] });
    expect(swapTo(partner, 'g2', 'h1').state.castling[right]).toBe(false);
  });

  it('Xe đổi vào ô góc không có thêm quyền nhập thành', () => {
    const s = build('4k3/p7/8/8/8/8/8/4K1RN w - - 0 1', { h1: ['swap'] });
    const r = swapTo(s, 'h1', 'g1');
    expect(at(r.state, 'h1')).toMatchObject({ type: 'r' });
    expect(r.state.castling[right]).toBe(false);
  });

  it('đổi xong tạo chiếu cho Vua địch: hợp lệ, có dấu +', () => {
    const s = build('4k3/p7/8/8/8/8/4N3/K1R5 w - - 0 1', { c1: ['swap'] });
    const r = swapTo(s, 'c1', 'e2');
    expect(at(r.state, 'e2')).toMatchObject({ type: 'r' });
    expect(weirdInCheck(r.state)).toBe(true);
    expect(r.notation).toContain('+');
  });

  it('bị chiếu thì không có nước đổi chỗ nào (đổi chỗ không giải được chiếu)', () => {
    // Xe đen e8 chiếu Vua trắng e1; hai Mã trắng ở xa không chắn được.
    const s = build('4r2k/p7/8/8/8/8/8/1N1BK3 w - - 0 1', { b1: ['swap'] });
    expect(weirdInCheck(s)).toBe(true);
    expect(swaps(s, 'b1')).toEqual([]);
  });

  it('chiếu hết vẫn là chiếu hết dù còn kỹ năng đổi chỗ', () => {
    // Vua a1 bị Xe đen a8 chiếu, b1 và b2 bị Xe đen b8 khống chế; hai Mã xa không chắn được nhưng có thể đổi chỗ.
    const s = build('rr5k/8/8/8/8/8/8/K5NN w - - 0 1', { g1: ['swap'] });
    expect(weirdInCheck(s)).toBe(true);
    expect(legalMoves(s).some((m) => m.kind === 'swap')).toBe(false);
    expect(weirdStatus(s)).toMatchObject({ over: true, reason: 'checkmate', winner: flip ? 'w' : 'b' });
  });

  it('chỉ còn Dịch Chuyển là nước đi duy nhất: không bị xử hoà bí', () => {
    const fen = '7k/1r6/8/3b4/8/2p1p3/2P1P3/K7 w - - 0 1';
    const withSkill = build(fen, { c2: ['swap'] });
    expect(weirdInCheck(withSkill)).toBe(false);
    expect(legalMoves(withSkill).map((m) => `${nameOf(m.from)}${nameOf(m.to)}${m.kind}`)).toEqual([`${c('c2')}${c('e2')}swap`]);
    expect(weirdStatus(withSkill).over).toBe(false);
    // Không kỹ năng, hoặc ngoài ruleset 4: hết nước, hoà bí.
    expect(weirdStatus(build(fen, {})).over).toBe(true);
    const legacy = build(fen, { c2: ['swap'] }, {}, 'legacy');
    expect(legalMoves(legacy)).toEqual([]);
    expect(weirdStatus(legacy)).toMatchObject({ over: true, reason: 'stalemate' });
  });

  it('không đổi quân đóng băng hay quân đứng trên ô tường', () => {
    const frozen = build('4k3/p7/8/8/8/8/8/1N1BK2R w - - 0 1', { b1: ['swap'] }, { d1: { snowFrozen: true } });
    expect(swaps(frozen, 'b1')).toEqual([]);
    const base = build('4k3/p7/8/8/8/8/8/1N1BK2R w - - 0 1', { b1: ['swap'] });
    const walled = withWeather(base, { kind: 'ice', tiles: [{ skill: 'wall', squares: [idx(c('d1'))], left: 6 }] });
    expect(swaps({ ...walled, ruleset: 4 }, 'b1')).toEqual([]);
  });

  it('thời tiết: cả hai quân chịu hiệu ứng như vừa đi vào ô mới (Băng Lạnh cộng dồn)', () => {
    // Xe b4 và Mã d4 đều đang lạnh (snowRapid 1), cả hai ô đều là Băng Lạnh: đổi chỗ thì mỗi quân vào ô mới, lên 2.
    const base = build('7k/p7/8/8/1R1N4/8/8/K7 w - - 0 1', { b4: ['swap'] }, { b4: { snowRapid: 1 }, d4: { snowRapid: 1 } });
    const { seen: _seen, ...rest } = withWeather(base, {
      kind: 'ice', ply: 10, next: 99, rng: 7,
      tiles: [{ skill: 'chill', squares: [idx(c('b4')), idx(c('d4'))], left: 7 }],
    });
    const s = withSeen({ ...rest, ruleset: 4 });
    const r = swapTo(s, 'b4', 'd4');
    expect(at(r.state, 'd4')).toMatchObject({ type: 'r', snowRapid: 2 });
    expect(at(r.state, 'b4')).toMatchObject({ type: 'n', snowRapid: 2 });
    // Đối chứng: đứng yên ở ô lạnh thì không cộng thêm (xem chỉ số của quân chưa bị đổi).
    const quiet = playWeird(s, { from: c('a1'), to: c('a2') });
    expect(quiet && quiet !== 'forbidden' && at(quiet.state, 'b4')).toMatchObject({ snowRapid: 1 });
  });

  it('Khiên của quân bị đổi: không được đổi để quân đó chiếu hết (như nhập thành với Xe có Khiên)', () => {
    const fen = '7k/6N1/5K2/6Q1/8/8/8/8 w - - 0 1';
    const shielded = build(fen, { g7: ['swap'], g5: ['shield'] });
    expect(swaps(shielded, 'g7')).toEqual([]);
    expect(playWeird(shielded, { from: c('g7'), to: c('g5'), via: 'swap' })).toBeNull();
    const plain = build(fen, { g7: ['swap'] });
    expect(swaps(plain, 'g7')).toEqual(sq('g5'));
    const r = swapTo(plain, 'g7', 'g5');
    expect(weirdStatus(r.state)).toMatchObject({ over: true, reason: 'checkmate' });
  });

  it('en passant bị xoá sau một nước đổi chỗ', () => {
    const s0 = build('7k/p7/8/8/8/8/3P4/K1N1N3 w - - 0 1', { c1: ['swap'] });
    const d = playWeird(s0, { from: c('d2'), to: c('d4') }) as Exclude<ReturnType<typeof playWeird>, null | 'forbidden'>;
    expect(d.state.ep).not.toBeNull();
    const black = playWeird(d.state, { from: c('a7'), to: c('a6') }) as Exclude<ReturnType<typeof playWeird>, null | 'forbidden'>;
    const r = swapTo({ ...black.state, ep: d.state.ep }, 'c1', 'e1');
    expect(r.state.ep).toBeNull();
  });

  it('quân mang bị Suy yếu (tầm 1) không đổi được ở khoảng cách 2', () => {
    const s = build('7k/p7/8/8/8/8/8/1N1BK3 w - - 0 1', { b1: ['swap'] }, { b1: { weak: 1 } });
    expect(swaps(s, 'b1')).toEqual([]);
    const near = build('7k/p7/8/8/8/8/8/1NB1K3 w - - 0 1', { b1: ['swap'] }, { b1: { weak: 1 } });
    expect(swaps(near, 'b1')).toEqual(sq('c1'));
  });
});
