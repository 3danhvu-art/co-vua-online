import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare } from '../board';
import { legalMoves, playWeird, type Played, viewMoves } from '../game';
import { applyMove } from '../moves';
import { at, setup } from '../test-utils';
import { weirdView } from '../view';

const play = (...args: Parameters<typeof playWeird>) => {
  const r = playWeird(...args);
  if (!r || r === 'forbidden') throw new Error(`không đi được: ${JSON.stringify(args[1])} → ${r}`);
  return r as Played;
};
const has = (state: ReturnType<typeof setup>, from: string, to: string) =>
  legalMoves(state).some((m) => nameOf(m.from) === from && nameOf(m.to) === to);

describe('Shield', () => {
  const fen = '4k3/8/8/3n4/8/2N5/8/4K3 w - - 0 1';

  it('chặn một lần: quân ăn về ô cũ, mất lượt, Shield spent và shown', () => {
    const s = setup(fen, { d5: ['shield'] });
    const r = play(s, { from: 'c3', to: 'd5' });
    expect(at(r.state, 'c3')!.id).toBe('c3');
    expect(at(r.state, 'd5')!.id).toBe('d5');
    expect(at(r.state, 'd5')!.spent).toEqual(['shield']);
    expect(at(r.state, 'd5')!.shown).toEqual(['shield']);
    expect(r.state.turn).toBe('b');
    expect(r.state.halfmove).toBe(1);
    expect(r.events).toEqual([
      { type: 'ability', ability: 'shield', piece: 'd5', square: 'd5' },
      { type: 'shield', piece: 'd5', by: 'c3', square: 'd5', against: 'capture' },
    ]);
    // Lần ăn thứ hai thành công.
    const b = play(r.state, { from: 'e8', to: 'e7' });
    const c = play(b.state, { from: 'c3', to: 'd5' });
    expect(at(c.state, 'd5')!.id).toBe('c3');
    expect(c.events.some((e) => e.type === 'capture')).toBe(true);
  });

  it('luật 2026-12-12: quân mang Shield đứng yên ở lượt kế của chủ, quân khác vẫn đi', () => {
    const r = play(setup(fen, { d5: ['shield'] }), { from: 'c3', to: 'd5' });
    expect(at(r.state, 'd5')!.wait).toBe(1);
    const black = legalMoves(r.state).map((m) => nameOf(m.from));
    expect(black).not.toContain('d5');
    expect(black).toContain('e8');
    // Hết lượt đó thì Mã d5 đi lại được.
    const b = play(r.state, { from: 'e8', to: 'e7' });
    const w = play(b.state, { from: 'e1', to: 'e2' });
    expect(legalMoves(w.state).map((m) => nameOf(m.from))).toContain('d5');
  });

  it('chặn thì xoá ô qua đường', () => {
    const s = setup('4k3/8/8/3np3/8/2N5/8/4K3 w - e6 0 1', { d5: ['shield'] });
    expect(s.ep).not.toBeNull();
    expect(play(s, { from: 'c3', to: 'd5' }).state.ep).toBeNull();
  });

  it('chặn nước ăn bằng Quick Feet: quick bị tiêu và lộ, quân ăn đứng yên', () => {
    const s = setup('4k3/8/8/8/8/8/2p5/2B1K3 w - - 0 1', { c1: ['quick'], c2: ['shield'] });
    const r = play(s, { from: 'c1', to: 'c2', via: 'quick' });
    expect(at(r.state, 'c1')!.id).toBe('c1');
    expect(at(r.state, 'c1')!.spent).toEqual(['quick']);
    expect(at(r.state, 'c1')!.shown).toEqual(['quick']);
    expect(at(r.state, 'c2')!.spent).toEqual(['shield']);
    expect(r.events).toEqual([
      { type: 'ability', ability: 'quick', piece: 'c1', square: 'c1' },
      { type: 'ability', ability: 'shield', piece: 'c2', square: 'c2' },
      { type: 'shield', piece: 'c2', by: 'c1', square: 'c2', against: 'capture' },
    ]);
    expect(r.notation).toBe('Bc1xc2 (bị chặn) [Quick Feet]');
  });

  it('không chặn khi người ăn đang bị chiếu', () => {
    const s = setup('4k3/8/8/8/1N6/3n4/8/4K3 w - - 0 1', { d3: ['shield'] });
    const r = play(s, { from: 'b4', to: 'd3' });
    expect(at(r.state, 'd3')!.id).toBe('b4');
    expect(r.events.some((e) => e.type === 'shield')).toBe(false);
  });

  it('Tượng bị ghim không được ăn quân có Shield', () => {
    const s = setup('4r2k/8/8/8/8/3p4/4B3/4K3 w - - 0 1', { d3: ['shield'] });
    expect(has(s, 'e2', 'd3')).toBe(false);
  });

  it('Vua không được ăn quân có Shield đang được bảo vệ', () => {
    const s = setup('4k3/8/8/8/8/2b5/3n4/4K3 w - - 0 1', { d2: ['shield'] });
    expect(has(s, 'e1', 'd2')).toBe(false);
  });
});

describe('Pawn Boom', () => {
  it('loại quân của bên ăn ở 2 ô chéo phía trước của quân bị ăn', () => {
    const s = setup('7k/8/8/3p4/2N1P3/8/8/3QK3 w - - 0 1', { d5: ['boom'] });
    const r = play(s, { from: 'd1', to: 'd5' });
    expect(at(r.state, 'd5')!.id).toBe('d1');
    expect(at(r.state, 'c4')).toBeNull();
    expect(at(r.state, 'e4')).toBeNull();
    expect(r.events).toContainEqual({ type: 'ability', ability: 'boom', piece: 'd5', square: 'd5' });
    expect(r.events).toContainEqual({ type: 'boom', piece: 'd5', removed: ['c4', 'e4'] });
  });

  it('e4xd5: không loại quân ăn ở d5 và không loại Vua', () => {
    const s = setup('7k/8/8/3p4/2K1P3/8/8/8 w - - 0 1', { d5: ['boom'] });
    const r = play(s, { from: 'e4', to: 'd5' });
    expect(at(r.state, 'd5')!.id).toBe('e4');
    expect(at(r.state, 'c4')!.type).toBe('k');
    expect(r.events).toContainEqual({ type: 'boom', piece: 'd5', removed: [] });
  });

  it('bắt tốt qua đường: tâm nổ là ô của Tốt bị ăn', () => {
    const s = setup('7k/3p4/8/4P3/2N1B3/8/8/4K3 b - - 0 1', { d7: ['boom'] });
    const a = play(s, { from: 'd7', to: 'd5' });
    const r = play(a.state, { from: 'e5', to: 'd6' });
    expect(at(r.state, 'd6')!.id).toBe('e5');
    expect(at(r.state, 'd5')).toBeNull();
    expect(at(r.state, 'c4')).toBeNull();
    expect(at(r.state, 'e4')).toBeNull();
  });

  it('quân có Shield trong vùng nổ sống, Shield bị tiêu', () => {
    const s = setup('7k/8/8/3p4/2N1P3/8/8/3QK3 w - - 0 1', { d5: ['boom'], c4: ['shield'] });
    const r = play(s, { from: 'd1', to: 'd5' });
    expect(at(r.state, 'c4')!.id).toBe('c4');
    expect(at(r.state, 'c4')!.spent).toEqual(['shield']);
    expect(at(r.state, 'e4')).toBeNull();
    expect(r.events).toContainEqual({ type: 'shield', piece: 'c4', by: 'd5', square: 'c4', against: 'boom' });
    expect(r.events).toContainEqual({ type: 'boom', piece: 'd5', removed: ['e4'] });
  });

  it('quân bị nổ loại vẫn giữ kín ability', () => {
    const s = setup('7k/8/8/3p4/2N1P3/8/8/3QK3 w - - 0 1', { d5: ['boom'], e4: ['bash'] });
    const r = playWeird(s, { from: 'd1', to: 'd5' }) as Played;
    expect(r.events.some((e) => e.type === 'ability' && e.piece === 'e4')).toBe(false);
  });
});

describe('Nước ăn bị cấm', () => {
  const fen = '7k/8/8/3p4/K1N1P2r/8/8/8 w - - 0 1';

  it('Pawn Boom làm lộ Vua: forbidden, trạng thái giữ nguyên, không lộ ability', () => {
    const s = setup(fen, { d5: ['boom'] });
    const before = JSON.parse(JSON.stringify(s));
    expect(viewMoves(s).some((m) => nameOf(m.from) === 'e4' && nameOf(m.to) === 'd5')).toBe(true);
    expect(has(s, 'e4', 'd5')).toBe(false);
    expect(playWeird(s, { from: 'e4', to: 'd5' })).toBe('forbidden');
    expect(s).toEqual(before);
    expect(at(s, 'd5')!.shown).toEqual([]);
  });

  it('không via: biến thể chọn theo góc nhìn, nước thường bị cấm thì forbidden chứ không chuyển sang bash', () => {
    const s = setup(fen, { d5: ['boom'], e4: ['bash'] });
    const before = JSON.parse(JSON.stringify(s));
    const kinds = (list: ReturnType<typeof viewMoves>) =>
      list.filter((m) => nameOf(m.from) === 'e4' && nameOf(m.to) === 'd5').map((m) => m.kind);
    expect(kinds(viewMoves(s))).toEqual(['normal', 'bash']);
    expect(kinds(legalMoves(s))).toEqual(['bash']);
    expect(playWeird(s, { from: 'e4', to: 'd5' })).toBe('forbidden');
    expect(s).toEqual(before);
    const r = play(s, { from: 'e4', to: 'd5', via: 'bash' });
    expect(r.events.some((e) => e.type === 'push')).toBe(true);
    expect(at(r.state, 'c6')!.id).toBe('d5');
  });

  it('nước không có trong góc nhìn vẫn là null', () => {
    const s = setup(fen, { d5: ['boom'] });
    expect(playWeird(s, { from: 'e4', to: 'e6' })).toBeNull();
  });

  it('ăn bằng Break thì được', () => {
    const s = setup(fen, { d5: ['boom'], e4: ['break'] });
    const r = play(s, { from: 'e4', to: 'd5' });
    expect(at(r.state, 'c4')!.id).toBe('c4');
    expect(at(r.state, 'd5')!.spent).toEqual(['break']);
    expect(r.events).toContainEqual({ type: 'ignore', piece: 'e4', target: 'd5', abilities: ['boom'] });
  });
});

describe('Break', () => {
  const fen = '4k3/8/8/3n4/8/2N5/8/4K3 w - - 0 1';

  it('ăn quân không có hiệu ứng thì Break chưa dùng', () => {
    const s = setup(fen, { c3: ['break'] });
    const r = play(s, { from: 'c3', to: 'd5' });
    expect(at(r.state, 'd5')!.spent).toEqual([]);
    expect(r.events.some((e) => e.type === 'ignore')).toBe(false);
  });

  it('ăn xuyên Shield, ignore liệt kê shield', () => {
    const s = setup(fen, { c3: ['break'], d5: ['shield'] });
    const r = play(s, { from: 'c3', to: 'd5' });
    expect(at(r.state, 'd5')!.id).toBe('c3');
    expect(at(r.state, 'd5')!.spent).toEqual(['break']);
    expect(at(r.state, 'd5')!.shown).toEqual(['break']);
    // Sự kiện ability đứng đầu, như các nước ability.
    expect(r.events).toEqual([
      { type: 'ability', ability: 'break', piece: 'c3', square: 'c3' },
      { type: 'move', piece: 'c3', from: 'c3', to: 'd5', kind: 'normal' },
      { type: 'capture', piece: 'c3', target: 'd5', square: 'd5' },
      { type: 'ignore', piece: 'c3', target: 'd5', abilities: ['shield'] },
    ]);
  });

  it('đang bị chiếu thì Shield không áp dụng nên Break không bị tiêu', () => {
    const s = setup('4k3/8/8/8/1N6/3n4/8/4K3 w - - 0 1', { b4: ['break'], d3: ['shield'] });
    const r = play(s, { from: 'b4', to: 'd3' });
    expect(at(r.state, 'd3')!.id).toBe('b4');
    expect(at(r.state, 'd3')!.spent).toEqual([]);
    expect(at(r.state, 'd3')!.shown).toEqual([]);
    expect(r.events.some((e) => e.type === 'ability' || e.type === 'ignore')).toBe(false);
  });

  it('ability bị bỏ qua lộ trên quân bị ăn', () => {
    const s = setup(fen, { c3: ['break'], d5: ['shield', 'boom'] });
    const applied = applyMove(s, { from: parseSquare('c3')!, to: parseSquare('d5')!, kind: 'normal' });
    expect(applied.removed).toHaveLength(1);
    expect(applied.removed[0].id).toBe('d5');
    expect(applied.removed[0].shown).toEqual(['shield', 'boom']);
    expect(applied.removed[0].spent).toEqual([]);
  });
});

describe('Góc nhìn', () => {
  it('ẩn ability chưa lộ của đối thủ, giữ của mình', () => {
    const s = setup('4k3/8/8/3n4/8/2N5/8/4K3 w - - 0 1', { c3: ['break'], d5: ['shield', 'boom'] }, { d5: { shown: ['shield'] } });
    const v = weirdView(s, 'w');
    expect(at(v, 'c3')!.abilities).toEqual(['break']);
    expect(at(v, 'd5')!.abilities).toEqual(['shield']);
    expect(at(s, 'd5')!.abilities).toEqual(['shield', 'boom']);
  });
});
