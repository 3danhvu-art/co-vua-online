import { describe, expect, it } from 'vitest';
import { type AbilityCode, nameOf, parseSquare, type Piece, type WeirdState } from '../board';
import { legalMoves, newWeirdGame, playWeird, weirdFromFen, weirdInCheck, weirdStatus, withSeen } from '../game';
import { weirdView } from '../view';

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

describe.each([false, true])('Trinh Thám (ruleset 4) • đảo màu %s', (flip) => {
  const c = (s: string) => (flip ? mirrorSquare(s) : s);
  const build = (fen: string, abilities: Record<string, AbilityCode[]>, patch: Record<string, Partial<Piece>> = {}): WeirdState => {
    const { seen: _seen, ...raw } = weirdFromFen(flip ? mirrorFen(fen) : fen);
    const board = raw.board.map((p, i) => {
      if (!p) return p;
      const key = Object.keys({ ...abilities, ...patch }).find((k) => c(k) === nameOf(i));
      return key ? { ...p, abilities: abilities[key] ?? p.abilities, ...patch[key] } : p;
    });
    return withSeen({ ...raw, board, ruleset: 4 });
  };
  const targets = (s: WeirdState, from: string) =>
    legalMoves(s).filter((m) => m.from === idx(c(from)) && !m.promotion).map((m) => nameOf(m.to)).sort();
  const sq = (...list: string[]) => list.map(c).sort();

  it('Hậu mang Trinh Thám: ăn 4 ô kề, đi xa trên đường trống, không ăn xa, không ăn chéo', () => {
    const s = build('7k/8/8/3p4/3Q4/8/8/K7 w - - 0 1', { d4: ['scout'] });
    const t = targets(s, 'd4');
    expect(t).toContain(c('d5')); // ăn Tốt kề trên
    expect(t).toContain(c('f4')); // đi xa
    expect(t).toContain(c('g7')); // chéo xa, trống
    expect(t).not.toContain(c('h8'));
    // Có quân địch ở f4: không ăn được, cũng không xuyên.
    const blocked = build('7k/8/8/8/3Q1p2/8/8/K7 w - - 0 1', { d4: ['scout'] });
    expect(targets(blocked, 'd4')).toContain(c('e4'));
    expect(targets(blocked, 'd4')).not.toContain(c('f4'));
    expect(targets(blocked, 'd4')).not.toContain(c('g4'));
    // Quân địch ở e5 (chéo kề): không ăn được.
    const diag = build('7k/8/8/4p3/3Q4/8/8/K7 w - - 0 1', { d4: ['scout'] });
    expect(targets(diag, 'd4')).not.toContain(c('e5'));
    expect(targets(diag, 'd4')).not.toContain(c('f6'));
    // Quân địch ở d6, cách 2 ô: không ăn được.
    const far = build('7k/8/3p4/8/3Q4/8/8/K7 w - - 0 1', { d4: ['scout'] });
    expect(targets(far, 'd4')).not.toContain(c('d6'));
    expect(targets(far, 'd4')).toContain(c('d5'));
  });

  it('Mã và Tốt mang Trinh Thám cũng đi theo cách thám hiểm', () => {
    const n = build('7k/8/8/8/3N4/8/8/K7 w - - 0 1', { d4: ['scout'] });
    expect(targets(n, 'd4')).toContain(c('d8'));
    expect(targets(n, 'd4')).not.toContain(c('e6'));
    const p = build('7k/8/8/8/8/8/3P4/K7 w - - 0 1', { d2: ['scout'] });
    expect(targets(p, 'd2')).toContain(c('d1'));
    expect(targets(p, 'd2')).toContain(c('h2'));
    expect(targets(p, 'd2')).toContain(c('d7'));
  });

  it('attacks chỉ 4 ô kề: chiếu Vua ở ô kề dọc/ngang, không chiếu chéo hay xa', () => {
    // Xe trắng mang Trinh Thám ở d4; Vua đen d5 → chiếu. Lượt đen.
    expect(weirdInCheck(build('8/8/8/3k4/3R4/8/8/K7 b - - 0 1', { d4: ['scout'] }))).toBe(true);
    expect(weirdInCheck(build('8/8/8/3k4/3R4/8/8/K7 b - - 0 1', {}))).toBe(true); // đối chứng: Xe thường cũng chiếu
    expect(weirdInCheck(build('8/8/4k3/8/3R4/8/8/K7 b - - 0 1', { d4: ['scout'] }))).toBe(false);
    expect(weirdInCheck(build('8/8/3k4/8/3R4/8/8/K7 b - - 0 1', { d4: ['scout'] }))).toBe(false); // cách 2 ô
    expect(weirdInCheck(build('8/8/3k4/8/3R4/8/8/K7 b - - 0 1', {}))).toBe(true); // đối chứng
    expect(weirdInCheck(build('8/8/8/4k3/3Q4/8/8/K7 b - - 0 1', { d4: ['scout'] }))).toBe(false); // chéo kề
  });

  it('nước Trinh Thám để Vua mình bị chiếu bị bác (Review Focus 2)', () => {
    // Xe đen a8 chiếu dọc cột a; Vua trắng a1; Hậu trắng b4 (scout) đang chắn? Đặt Hậu ở a4 chắn; rời cột a thì lộ chiếu.
    const s = build('r6k/8/8/8/Q7/8/8/K7 w - - 0 1', { a4: ['scout'] });
    const t = targets(s, 'a4');
    expect(t).not.toContain(c('d4'));
    expect(t).not.toContain(c('d7'));
    expect(t).toContain(c('a5')); // vẫn trên cột a
    expect(t).toContain(c('a8') === 'a8' ? 'a7' : 'a2');
    expect(playWeird(s, { from: c('a4'), to: c('d4') })).toBeNull();
  });

  it('chỉ còn lối thoát bằng nước Trinh Thám thì chưa chiếu hết (Review Focus 3)', () => {
    // Vua a1 bị Xe đen h1 chiếu, Xe đen h2 giữ hàng 2. Mã d5 thường không chắn được hàng 1; Mã mang Trinh Thám đi d5→d1 chắn.
    const fen = '7k/8/8/3N4/8/8/7r/K6r w - - 0 1';
    const plain = build(fen, {});
    expect(weirdStatus(plain)).toMatchObject({ over: true, reason: 'checkmate' });
    const withScout = build(fen, { d5: ['scout'] });
    expect(weirdStatus(withScout)).toMatchObject({ over: false });
    expect(targets(withScout, 'd5')).toEqual(sq('d1'));
    expect(playWeird(withScout, { from: c('d5'), to: c('d1') })).not.toBeNull();
  });

  it('Vua kề quân Trinh Thám địch chỉ bị chiếu ở 4 ô kề (Vua không vào ô bị khống chế)', () => {
    const s = build('8/8/8/8/3k4/8/8/K2R4 b - - 0 1', { d1: ['scout'] });
    // Xe d1 chỉ khống chế d2: Vua đen d4 đi được d3 (xa), không bị chiếu.
    expect(weirdInCheck(s)).toBe(false);
    const k = build('8/8/8/8/8/3k4/8/K2R4 b - - 0 1', { d1: ['scout'] });
    const t = targets(k, 'd3');
    expect(t).not.toContain(c('d2')); // kề trên Xe, bị ăn
    expect(t).toContain(c('c2')); // chéo của Xe, không bị khống chế
  });

  it('weak: giới hạn tầm 1 ô; labQuiet: luật hồi phục thắng (1 ô trống dấu cộng, không ăn)', () => {
    const w = build('7k/8/8/3p4/3Q4/8/8/K7 w - - 0 1', { d4: ['scout'] }, { d4: { weak: 1 } });
    expect(targets(w, 'd4')).toEqual(sq('c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5'));
    const q = build('7k/8/8/3p4/3Q4/8/8/K7 w - - 0 1', { d4: ['scout'] }, { d4: { labQuiet: true } });
    expect(targets(q, 'd4')).toEqual(sq('c4', 'd3', 'e4'));
  });

  it('Tốt Trinh Thám tới hàng cuối thì phong như Tốt thường', () => {
    const s = build('7k/8/8/8/8/8/3P4/K7 w - - 0 1', { d2: ['scout'] });
    const promos = legalMoves(s).filter((m) => m.from === idx(c('d2')) && m.to === idx(c('d8')));
    expect(promos.map((m) => m.promotion).sort()).toEqual(['b', 'n', 'q', 'r']);
    const r = playWeird(s, { from: c('d2'), to: c('d8'), promotion: 'q' });
    expect(r).not.toBeNull();
    if (!r || r === 'forbidden') throw Error('promo');
    expect(r.state.board[idx(c('d8'))]).toMatchObject({ type: 'q', color: s.turn });
  });

  it('không có ép đôi: Trinh Thám không bị tiêu sau nước đi và Tốt không đi 2 ô kiểu double', () => {
    const s = build('7k/8/8/8/8/8/3P4/K7 w - - 0 1', { d2: ['scout'] });
    const m = legalMoves(s).filter((x) => x.from === idx(c('d2')));
    expect(m.some((x) => x.kind === 'double' || x.kind === 'enpassant')).toBe(false);
    const r = playWeird(s, { from: c('d2'), to: c('d4') });
    if (!r || r === 'forbidden') throw Error('move');
    expect(r.state.board[idx(c('d4'))]?.spent).toEqual([]);
    expect(r.state.ep).toBeNull();
  });
});

describe('Trinh Thám lộ từ đầu ván', () => {
  const loadout = (extra: Record<string, AbilityCode[]>) => extra;
  it('newWeirdGame ruleset 4: đối thủ thấy scout trong shown ngay nước 1', () => {
    const white = loadout({ d2: ['scout'], a2: ['shield'], b2: ['quick'], c2: ['jump'], e2: ['boom'], f2: ['bash'], g2: ['fear'], h2: ['break'] });
    const black = loadout({ d7: ['scout'], a7: ['shield'], b7: ['quick'], c7: ['jump'], e7: ['boom'], f7: ['bash'], g7: ['fear'], h7: ['break'] });
    const g = newWeirdGame({ w: white, b: black }, { ruleset: 4 });
    expect(g.board[idx('d2')]!.shown).toContain('scout');
    expect(g.board[idx('d2')]!.spent).toEqual([]);
    expect(g.board[idx('a2')]!.shown).toEqual([]);
    const seenByBlack = weirdView(g, 'b');
    expect(seenByBlack.board[idx('d2')]!.abilities).toEqual(['scout']);
    // Ván cũ: không tự lộ.
    const legacy = newWeirdGame({ w: white, b: black });
    expect(legacy.board[idx('d2')]!.shown).toEqual([]);
  });
});
