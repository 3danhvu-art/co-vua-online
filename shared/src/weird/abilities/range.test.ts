import { describe, expect, it } from 'vitest';
import { nameOf } from '../board';
import { legalMoves, type Played, playWeird, weirdInCheck } from '../game';
import { at, names, setup } from '../test-utils';

const kind = (state: ReturnType<typeof setup>, from: string, k: string) =>
  [...new Set(names(legalMoves(state).filter((m) => nameOf(m.from) === from && m.kind === k).map((m) => m.to)))];

describe('Jump', () => {
  it('trượt qua đúng 1 quân của mình rồi đi tiếp', () => {
    const s = setup('4k3/8/8/8/8/3P4/8/3RK3 w - - 0 1', { d1: ['jump'] });
    expect(kind(s, 'd1', 'jump')).toEqual(['d4', 'd5', 'd6', 'd7', 'd8']);
  });
  it('ăn quân địch đầu tiên phía sau và không đi xa hơn', () => {
    const s = setup('4k3/8/3p4/8/8/3P4/8/3RK3 w - - 0 1', { d1: ['jump'] });
    expect(kind(s, 'd1', 'jump')).toEqual(['d4', 'd5', 'd6']);
    const r = playWeird(s, { from: 'd1', to: 'd6', via: 'jump' }) as Played;
    expect(at(r.state, 'd6')!.id).toBe('d1');
    expect(r.events.some((e) => e.type === 'capture')).toBe(true);
  });
  it('không nhảy qua 2 quân, không nhảy qua Vua, không ăn Vua', () => {
    expect(kind(setup('4k3/8/8/8/3P4/3P4/8/3RK3 w - - 0 1', { d1: ['jump'] }), 'd1', 'jump')).toEqual([]);
    expect(kind(setup('7k/8/8/8/8/3K4/8/3R4 w - - 0 1', { d1: ['jump'] }), 'd1', 'jump')).toEqual([]);
    expect(kind(setup('8/8/8/3k4/8/8/3P4/3RK3 w - - 0 1', { d1: ['jump'] }), 'd1', 'jump')).toEqual(['d3', 'd4']);
  });
  it('Mã mang Jump không có nước jump', () => {
    expect(kind(setup('4k3/8/8/8/8/8/8/N3K3 w - - 0 1', { a1: ['jump'] }), 'a1', 'jump')).toEqual([]);
  });
  it('dùng xong thì spent, shown, có sự kiện ability và không được dùng lần hai', () => {
    const s = setup('4k3/8/8/8/8/3P4/8/3RK3 w - - 0 1', { d1: ['jump'] });
    const r = playWeird(s, { from: 'd1', to: 'd4', via: 'jump' }) as Played;
    const rook = at(r.state, 'd4')!;
    expect(rook.spent).toContain('jump');
    expect(rook.shown).toContain('jump');
    expect(r.events[0]).toEqual({ type: 'ability', ability: 'jump', piece: 'd1', square: 'd1' });
    const b = playWeird(r.state, { from: 'e8', to: 'f8' }) as Played;
    expect(kind(b.state, 'd4', 'jump')).toEqual([]);
  });
  it('R3: không via thì đi thường và giữ ability', () => {
    const s = setup('4k3/8/8/8/8/3P4/8/3RK3 w - - 0 1', { d1: ['jump'] });
    const r = playWeird(s, { from: 'd1', to: 'd2' }) as Played;
    expect(at(r.state, 'd2')!.spent).toEqual([]);
    const q = setup('4k3/8/8/8/8/8/8/3RK3 w - - 0 1', { d1: ['quick'] });
    expect(legalMoves(q).filter((m) => nameOf(m.from) === 'd1' && nameOf(m.to) === 'd2').map((m) => m.kind)).toEqual(['normal']);
  });
});

describe('Quick Feet', () => {
  it('Tượng đi sang ô kề thẳng và ăn ở đó', () => {
    const s = setup('4k3/8/8/8/8/8/2p5/2B1K3 w - - 0 1', { c1: ['quick'] });
    expect(kind(s, 'c1', 'quick')).toEqual(['b1', 'c2', 'd1']);
    const r = playWeird(s, { from: 'c1', to: 'c2', via: 'quick' }) as Played;
    expect(r.events.some((e) => e.type === 'capture')).toBe(true);
    expect(at(r.state, 'c2')!.spent).toEqual(['quick']);
  });
  it('không bước lên Vua', () => {
    const s = setup('8/8/8/8/8/8/2k5/2B1K3 w - - 0 1', { c1: ['quick'] });
    expect(kind(s, 'c1', 'quick')).toEqual(['b1', 'd1']);
  });
});

describe('Bash Push', () => {
  it('đẩy Mã lùi 1 ô, Tốt đứng vào, không có sự kiện capture', () => {
    const s = setup('4k3/8/8/4n3/4P3/8/8/4K3 w - - 0 1', { e4: ['bash'] });
    const r = playWeird(s, { from: 'e4', to: 'e5', via: 'bash' }) as Played;
    expect(at(r.state, 'e5')!.id).toBe('e4');
    expect(at(r.state, 'e6')!.id).toBe('e5');
    expect(at(r.state, 'e6')!.moved).toBe(true);
    expect(r.events.some((e) => e.type === 'push')).toBe(true);
    expect(r.events.some((e) => e.type === 'capture')).toBe(false);
  });
  it('bị chặn khi ô sau có quân, ngoài bàn hoặc mục tiêu là Vua', () => {
    expect(kind(setup('4k3/8/4p3/4n3/4P3/8/8/4K3 w - - 0 1', { e4: ['bash'] }), 'e4', 'bash')).toEqual(['d5', 'f5']);
    expect(kind(setup('4n2k/4P3/8/8/8/8/8/4K3 w - - 0 1', { e7: ['bash'] }), 'e7', 'bash')).toEqual(['d8', 'f8']);
    expect(kind(setup('8/8/8/4k3/4P3/8/8/4K3 w - - 0 1', { e4: ['bash'] }), 'e4', 'bash')).toEqual(['d5', 'f5']);
  });
  it('đẩy chéo theo đường chéo', () => {
    const s = setup('4k3/8/8/5n2/4P3/8/8/4K3 w - - 0 1', { e4: ['bash'] });
    const r = playWeird(s, { from: 'e4', to: 'f5', via: 'bash' }) as Played;
    expect(at(r.state, 'g6')!.id).toBe('f5');
  });
  it('Tốt đen bị đẩy về hàng 7 không đi 2 ô', () => {
    const s = setup('4k3/8/5p2/4P3/8/8/8/4K3 w - - 0 1', { e5: ['bash'] });
    const r = playWeird(s, { from: 'e5', to: 'f6', via: 'bash' }) as Played;
    expect(at(r.state, 'g7')!.id).toBe('f6');
    const dests = legalMoves(r.state).filter((m) => nameOf(m.from) === 'g7').map((m) => nameOf(m.to));
    expect(dests).toContain('g6');
    expect(dests).not.toContain('g5');
  });
});

describe('R3 thứ tự biến thể', () => {
  it('bash không chặn quick cùng đích; không via thì quick', () => {
    const s = setup('4k3/8/8/4n3/4P3/8/8/4K3 w - - 0 1', { e4: ['bash', 'quick'] });
    const kinds = legalMoves(s).filter((m) => nameOf(m.from) === 'e4' && nameOf(m.to) === 'e5').map((m) => m.kind);
    expect(kinds).toEqual(['quick', 'bash']);
    expect((playWeird(s, { from: 'e4', to: 'e5' }) as Played).events.some((e) => e.type === 'capture')).toBe(true);
    expect((playWeird(s, { from: 'e4', to: 'e5', via: 'bash' }) as Played).events.some((e) => e.type === 'push')).toBe(true);
  });
});

describe('Tầm với ẩn không tạo chiếu', () => {
  it('Jump chưa dùng không chiếu Vua', () => {
    const s = setup('3k4/8/8/8/8/3P4/8/3RK3 b - - 0 1', { d1: ['jump'] });
    expect(weirdInCheck(s)).toBe(false);
    expect(names(legalMoves(s).map((m) => m.to))).toContain('d7');
  });
});

describe('Phong cấp', () => {
  it('Tốt giữ Jump và Quick Feet chưa dùng khi lên Hậu', () => {
    const s = setup('k7/4P3/8/8/8/8/8/4K3 w - - 0 1', { e7: ['jump', 'quick'] });
    const r = playWeird(s, { from: 'e7', to: 'e8', promotion: 'q' }) as Played;
    const q = at(r.state, 'e8')!;
    expect(q.type).toBe('q');
    expect(q.abilities).toEqual(['jump', 'quick']);
    expect(q.spent).toEqual([]);
  });
});
