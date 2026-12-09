import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare } from '../board';
import { legalMoves, type Played, playWeird, weirdCanPass, weirdInCheck } from '../game';
import { at, setup } from '../test-utils';

// Trắng nhập thành cánh Vua; ô f1 bị Xe đen ở f8 khống chế.
const FEN = '4kr2/8/8/8/8/8/8/4K2R w K - 0 1';
const targets = (s: ReturnType<typeof setup>, from: string) =>
  legalMoves(s).filter((m) => nameOf(m.from) === from).map((m) => `${nameOf(m.to)}:${m.kind}`).sort();

describe('Force Castle', () => {
  it('f1 bị khống chế: cấm nếu không có ability, được nếu Xe h1 có castle', () => {
    expect(targets(setup(FEN), 'e1')).not.toContain('g1:castle');
    expect(targets(setup(FEN), 'e1')).not.toContain('g1:forceCastle');
    const s = setup(FEN, { h1: ['castle'] });
    expect(targets(s, 'e1')).toContain('g1:forceCastle');
    const r = playWeird(s, { from: 'e1', to: 'g1' }) as Played;
    expect(r.state.turn).toBe('w');
    expect(r.state.extra).toBe(5);
    expect(at(r.state, 'f1')!.spent).toContain('castle');
    expect(at(r.state, 'f1')!.shown).toContain('castle');
    expect(r.events[0]).toEqual({ type: 'ability', ability: 'castle', piece: 'h1', square: 'h1' });
    expect(at(r.state, 'g1')!.type).toBe('k');
  });
  it('đang bị chiếu thì không Force Castle', () => {
    const s = setup('k7/8/8/4r3/8/8/8/4K2R w K - 0 1', { h1: ['castle'] });
    expect(weirdInCheck(s)).toBe(true);
    expect(targets(s, 'e1').filter((t) => t.endsWith('forceCastle'))).toEqual([]);
  });
  it('Vua không được đáp xuống ô bị chiếu', () => {
    const s = setup('4k1r1/8/8/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] });
    expect(targets(s, 'e1').filter((t) => t.endsWith('forceCastle'))).toEqual([]);
  });
  it('ability phải nằm trên Xe, và cần quyền nhập thành', () => {
    expect(targets(setup(FEN, { e1: ['quick'] }), 'e1')).not.toContain('g1:forceCastle');
    expect(targets(setup('4kr2/8/8/8/8/8/8/4K2R w - - 0 1', { h1: ['castle'] }), 'e1')).not.toContain('g1:forceCastle');
  });
  it('nước thêm: Xe đi không ăn, đi xong là lượt Đen', () => {
    const s = setup('4kr2/8/8/8/8/8/p7/4K2R w K - 0 1', { h1: ['castle'] });
    const a = playWeird(s, { from: 'e1', to: 'g1' }) as Played;
    const ts = targets(a.state, 'f1');
    expect(ts).toContain('f1:pass');
    expect(ts).toContain('f2:normal');
    expect(ts).not.toContain('f8:normal'); // ăn Xe đen: cấm
    expect(legalMoves(a.state).every((m) => nameOf(m.from) === 'f1')).toBe(true);
    const b = playWeird(a.state, { from: 'f1', to: 'f3' }) as Played;
    expect(b.state.turn).toBe('b');
    expect(b.state.extra).toBeNull();
    expect(at(b.state, 'f3')!.id).toBe('h1');
  });
  it('nước thêm không được chiếu Vua địch, kể cả chiếu mở', () => {
    const direct = setup('8/k7/8/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] });
    const a = playWeird(direct, { from: 'e1', to: 'g1', via: 'forceCastle' }) as Played;
    const ts = targets(a.state, 'f1');
    expect(ts).not.toContain('f7:normal');
    expect(ts).toContain('f6:normal');
  });
  it('chiếu mở cũng bị cấm (Xe che Hậu trắng trước Vua đen)', () => {
    const base = setup('3k4/8/8/8/3R4/8/8/3QK3 w - - 0 1');
    const s = { ...base, extra: parseSquare('d4')! };
    expect(targets(s, 'd4')).toEqual(['d4:pass']);
  });
  it('Vua trắng không được để lộ chiếu qua nước thêm', () => {
    const base = setup('4r1k1/8/8/8/4R3/8/8/4K3 w - - 0 1');
    const s = { ...base, extra: parseSquare('e4')! };
    expect(targets(s, 'e4')).toEqual(expect.arrayContaining(['e5:normal', 'e4:pass']));
    expect(targets(s, 'e4')).not.toContain('d4:normal');
  });
  it('pass hoạt động và phát sự kiện pass', () => {
    const s = setup(FEN, { h1: ['castle'] });
    const a = playWeird(s, { from: 'e1', to: 'g1' }) as Played;
    expect(weirdCanPass(a.state)).toBe(true);
    const b = playWeird(a.state, { from: 'f1', to: 'f1' }) as Played;
    expect(b.events).toEqual([{ type: 'pass', piece: 'h1' }]);
    expect(b.state.turn).toBe('b');
    expect(b.state.extra).toBeNull();
    expect(weirdCanPass(b.state)).toBe(false);
  });
  it('nhập thành thường hợp lệ: mặc định là castle và không tiêu ability', () => {
    const s = setup('4k3/8/8/8/8/8/8/4K2R w K - 0 1', { h1: ['castle'] });
    expect(targets(s, 'e1')).toEqual(expect.arrayContaining(['g1:castle', 'g1:forceCastle']));
    const a = playWeird(s, { from: 'e1', to: 'g1' }) as Played;
    expect(a.state.turn).toBe('b');
    expect(a.state.extra).toBeNull();
    expect(at(a.state, 'f1')!.spent).toEqual([]);
    const f = playWeird(s, { from: 'e1', to: 'g1', via: 'forceCastle' }) as Played;
    expect(f.state.turn).toBe('w');
    expect(f.state.extra).toBe(5);
  });
  it('bộ đếm chạy đúng một lần cho cả lượt (nước thêm và pass)', () => {
    const s = setup('4kr2/8/8/8/8/8/P7/4K2R w K - 0 1', { h1: ['castle'] }, { a2: { boost: 3 } });
    const a = playWeird(s, { from: 'e1', to: 'g1' }) as Played;
    expect(at(a.state, 'a2')!.boost).toBe(2);
    expect(a.state.halfmove).toBe(1);
    expect(a.state.fullmove).toBe(1);
    const b = playWeird(a.state, { from: 'f1', to: 'f2' }) as Played;
    expect(at(b.state, 'a2')!.boost).toBe(2);
    expect(b.state.halfmove).toBe(2);
    expect(b.state.fullmove).toBe(1);
    const c = playWeird(a.state, { from: 'f1', to: 'f1' }) as Played;
    expect(at(c.state, 'a2')!.boost).toBe(2);
    expect(c.state.halfmove).toBe(1);
  });
  it('Đen Force Castle: bộ đếm một lần, fullmove 7 sang 8 đúng một lần', () => {
    const s = setup('4k2r/p7/8/8/8/8/8/4KR2 b k - 3 7', { h8: ['castle'] }, { a7: { boost: 3 } });
    const a = playWeird(s, { from: 'e8', to: 'g8' }) as Played;
    expect(a.state.turn).toBe('b');
    expect(a.state.extra).toBe(61);
    expect(a.state.fullmove).toBe(7);
    expect(at(a.state, 'a7')!.boost).toBe(2);
    const b = playWeird(a.state, { from: 'f8', to: 'f7' }) as Played;
    expect(b.state.turn).toBe('w');
    expect(b.state.fullmove).toBe(8);
    expect(b.state.halfmove).toBe(5);
    expect(at(b.state, 'a7')!.boost).toBe(2);
    const c = playWeird(a.state, { from: 'f8', to: 'f8' }) as Played;
    expect(c.state.fullmove).toBe(8);
    expect(c.state.halfmove).toBe(4);
  });
  it('cánh Hậu: Force Castle khi d1 bị khống chế', () => {
    const s = setup('3rk3/8/8/8/8/8/8/R3K3 w Q - 0 1', { a1: ['castle'] });
    expect(targets(s, 'e1')).not.toContain('c1:castle');
    const a = playWeird(s, { from: 'e1', to: 'c1' }) as Played;
    expect(a.state.extra).toBe(3);
    expect(at(a.state, 'c1')!.type).toBe('k');
    expect(at(a.state, 'd1')!.spent).toContain('castle');
    expect(a.events[0]).toEqual({ type: 'ability', ability: 'castle', piece: 'a1', square: 'a1' });
  });
  it('Xe bị Fear: nước thêm tính là nước của nó, pass thì không', () => {
    const s = setup(FEN, { h1: ['castle'] }, { h1: { fear: 2 } });
    const a = playWeird(s, { from: 'e1', to: 'g1' }) as Played;
    expect(at(a.state, 'f1')!.fear).toBe(2);
    expect((playWeird(a.state, { from: 'f1', to: 'f2' }) as Played).state.board[13]!.fear).toBe(1);
    expect((playWeird(a.state, { from: 'f1', to: 'f1' }) as Played).state.board[5]!.fear).toBe(2);
  });
});
