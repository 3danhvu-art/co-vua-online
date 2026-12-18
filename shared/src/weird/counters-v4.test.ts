import { describe, expect, it } from 'vitest';
import { type AbilityCode, nameOf, parseSquare, type WeirdState } from './board';
import { legalMoves, playWeird, weirdFromFen, withSeen } from './game';
import { withWeather } from './test-utils';

const mirrorSquare = (s: string) => s[0] + (9 - Number(s[1]));
function mirrorFen(s: string): string {
  const [board, turn, rights, ep, half, full] = s.split(' ');
  const flip = (v: string) => (v === v.toLowerCase() ? v.toUpperCase() : v.toLowerCase());
  const reversed = board.split('/').reverse().join('/').replace(/[a-z]/gi, flip);
  const swapped = (rights.match(/[kqKQ]/g) ?? []).map(flip);
  return [reversed, turn === 'w' ? 'b' : 'w', [...'KQkq'].filter((r) => swapped.includes(r)).join('') || '-',
    ep === '-' ? '-' : mirrorSquare(ep), half, full].join(' ');
}

describe.each([false, true])('Bộ đếm 50 nước và quyền đặc biệt khi quân chết (ruleset 4) • đảo màu %s', (flip) => {
  const c = (s: string) => (flip ? mirrorSquare(s) : s);
  const sq = (s: string) => parseSquare(c(s))!;
  const me = flip ? 'b' : 'w';
  type Opts = { abilities?: Record<string, AbilityCode[]>; legacy?: boolean; poison?: Record<string, number>; holes?: string[] };
  const build = (fen: string, o: Opts = {}): WeirdState => {
    const { seen: _s, ...raw } = weirdFromFen(flip ? mirrorFen(fen) : fen);
    const board = raw.board.map((p, i) => {
      if (!p) return p;
      const name = Object.keys(o.abilities ?? {}).find((k) => c(k) === nameOf(i));
      const poison = Object.keys(o.poison ?? {}).find((k) => c(k) === nameOf(i));
      return { ...p, ...(name ? { abilities: o.abilities![name] } : {}), ...(poison ? { labPoison: o.poison![poison] } : {}) };
    });
    let s = withSeen({ ...raw, board, ...(o.legacy ? {} : { ruleset: 4 as const }), ...(o.poison ? { labDisease: { ply: 0, tiles: [] } } : {}) });
    if (o.holes) s = withWeather(s, { kind: 'disaster', tiles: [{ skill: 'collapse', squares: o.holes.map(sq), left: 3 }] });
    return s;
  };
  const play = (s: WeirdState, from: string, to: string) => {
    const r = playWeird(s, { from: c(from), to: c(to) });
    if (!r || r === 'forbidden') throw Error('hành động bị bác');
    return r.state;
  };

  // Bên đi trước có Xe a1, h1 và Vua e1; đối phương Vua e8.
  const ROOKS = '4k3/8/8/8/8/8/8/R3K2R w KQ - 12 1';

  it('C8: quân (không phải Tốt) chết vì hố sập → halfmove về 0; hố trống thì vẫn +1', () => {
    const pawn = build('4k3/8/8/8/8/8/P7/4K3 w - - 12 1', { holes: ['a2'] });
    const r = play(pawn, 'e1', 'd1');
    expect(r.board[sq('a2')]).toBeNull();
    expect(r.halfmove).toBe(0);
    const quiet = build('4k3/8/8/8/8/8/P7/4K3 w - - 12 1', { holes: ['b5'] });
    expect(play(quiet, 'e1', 'd1').halfmove).toBe(13);
  });

  it('C8: nước Shield chặn nhưng Xe chết vì độc 100 cùng nhịp → halfmove về 0', () => {
    const f = 'r3k3/8/8/8/1n6/8/3B4/R3K3 b Qq - 12 1';
    const s = build(f, { abilities: { d2: ['shield'] }, poison: { a1: 100 } });
    const r = play(s, 'b4', 'd3');
    expect(r.board[sq('a1')]).toBeNull();
    expect(r.halfmove).toBe(0);
    expect(r.castling[`${me}q`]).toBe(false);
  });

  it('C9: Tốt vừa đi 2 ô chết vì hố sập → không còn nước ăn qua đường', () => {
    const s = build('4k3/8/8/8/3p4/8/4P3/4K3 w - - 5 1', { holes: ['e4'] });
    const r = play(s, 'e2', 'e4');
    expect(r.board[sq('e4')]).toBeNull();
    expect(r.ep).toBeNull();
    expect(legalMoves(withSeen(r)).some((m) => m.kind === 'enpassant')).toBe(false);
  });

  it('C10: Xe a1 chưa đi chết vì hố sập → mất quyền nhập thành cánh đó, giữ cánh kia', () => {
    const r = play(build(ROOKS, { holes: ['a1'] }), 'e1', 'd1');
    expect(r.board[sq('a1')]).toBeNull();
    expect(r.castling[`${me}q`]).toBe(false);
    expect(r.halfmove).toBe(0);
    // Giữ cánh kia: Vua đã đi nên mất cả hai; thử bằng nước của đối phương.
    const t = build('4k3/8/8/8/8/8/8/R3K2R b KQ - 12 1', { holes: ['a1'] });
    const u = play(t, 'e8', 'd8');
    expect(u.castling[`${me}q`]).toBe(false);
    expect(u.castling[`${me}k`]).toBe(true);
  });

  it('ván cũ: nhịp thời tiết thường không đụng tới quyền nhập thành (hành vi cũ giữ nguyên)', () => {
    const t = build('4k3/8/8/8/8/8/8/R3K2R b KQ - 12 1', { holes: ['a1'], legacy: true });
    const u = play(t, 'e8', 'd8');
    expect(u.castling[`${me}q`]).toBe(true);
  });

  it('Struggle lên ngôi bỏ Vua cũ → halfmove về 0 (ván cũ: không)', () => {
    const mate = '6k1/5ppp/8/3n4/8/8/8/R5K1 w kq - 12 1';
    const r = play(build(mate, { abilities: { d5: ['struggle'] } }), 'a1', 'a8');
    expect(r.board[sq('d5')]?.type).toBe('k');
    expect(r.halfmove).toBe(0);
    const old = play(build(mate, { abilities: { d5: ['struggle'] }, legacy: true }), 'a1', 'a8');
    expect(old.halfmove).toBe(13);
  });

  it('Pawn Boom: Xe góc của bên ăn bị nổ → mất quyền nhập thành cánh đó', () => {
    const s = build('4k3/8/8/3Q4/8/8/6p1/R3K2R w KQ - 12 1', { abilities: { g2: ['boom'] } });
    const r = play(s, 'd5', 'g2');
    expect(r.board[sq('h1')]).toBeNull();
    expect(r.castling[`${me}k`]).toBe(false);
    expect(r.castling[`${me}q`]).toBe(true);
    expect(r.halfmove).toBe(0);
  });
});
