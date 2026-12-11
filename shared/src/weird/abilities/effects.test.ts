import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from '../board';
import { legalMoves, type MoveInput, type Played, playWeird, weirdInCheck } from '../game';
import { attacks, inCheck } from '../moves';
import { at, names, setup } from '../test-utils';

const play = (state: WeirdState, input: MoveInput) => {
  const r = playWeird(state, input);
  if (!r || r === 'forbidden') throw new Error(`không đi được: ${JSON.stringify(input)} → ${r}`);
  return r as Played;
};
/** Đi lần lượt các nước, trả về trạng thái cuối. */
const line = (state: WeirdState, ...moves: string[]) =>
  moves.reduce((s, m) => play(s, { from: m.slice(0, 2), to: m.slice(2, 4) }).state, state);
const targets = (state: WeirdState, from: string) =>
  [...new Set(names(legalMoves(state).filter((m) => nameOf(m.from) === from).map((m) => m.to)))];
const kind = (state: WeirdState, from: string, k: string) =>
  [...new Set(names(legalMoves(state).filter((m) => nameOf(m.from) === from && m.kind === k).map((m) => m.to)))];
const zombies = (state: WeirdState) => names(state.board.flatMap((p, i) => (p?.type === 'z' ? [i] : [])));

describe('Zombie', () => {
  it('hiện lại thẳng phía trước của chủ quân (Tốt đen: d4)', () => {
    const s = setup('7k/8/8/3p4/8/8/Q7/7K w - - 0 1', { d5: ['zombie'] });
    const r = play(s, { from: 'a2', to: 'd5' });
    expect(at(r.state, 'd5')!.id).toBe('a2');
    expect(at(r.state, 'd4')).toEqual({
      ...at(s, 'd5')!,
      type: 'z',
      abilities: [],
      spent: [],
      shown: [],
      boost: 0,
      fear: 0,
      wait: 1,
    });
    expect(r.events).toContainEqual({ type: 'ability', ability: 'zombie', piece: 'd5', square: 'd5' });
    expect(r.events).toContainEqual({ type: 'zombie', piece: 'd5', square: 'd4' });
  });
  it('theo thứ tự: trước bị chiếm thì chéo trước trái, rồi chéo trước phải (theo hướng quân đen)', () => {
    const b = play(setup('7k/8/8/3p4/3P4/8/Q7/7K w - - 0 1', { d5: ['zombie'] }), { from: 'a2', to: 'd5' });
    expect(zombies(b.state)).toEqual(['e4']);
    const c = play(setup('7k/8/8/3p4/3PP3/8/Q7/7K w - - 0 1', { d5: ['zombie'] }), { from: 'a2', to: 'd5' });
    expect(zombies(c.state)).toEqual(['c4']);
  });
  it('Tốt trắng: chéo trước trái là cột bên trái (c)', () => {
    const s = setup('7k/q7/8/3p4/3P4/8/8/7K b - - 0 1', { d4: ['zombie'] });
    // Đen ăn d4 từ a7; d5 (trước của trắng) đã có quân.
    const r = play(s, { from: 'a7', to: 'd4' });
    expect(zombies(r.state)).toEqual(['c5']);
  });
  it('bỏ qua ô làm Vua địch bị chiếu', () => {
    const s = setup('7k/8/8/3p4/8/3K4/Q7/8 w - - 0 1', { d5: ['zombie'] });
    const r = play(s, { from: 'a2', to: 'd5' });
    expect(zombies(r.state)).toEqual(['e4']);
    expect(inCheck(r.state.board, 'w')).toBe(false);
  });
  it('bị ăn en passant thì hiện lại quanh ô của Tốt bị ăn (d5), không phải ô đích (d6)', () => {
    const s = setup('7k/3p4/8/4P3/8/8/8/7K b - - 0 1', { d7: ['zombie'] });
    const a = play(s, { from: 'd7', to: 'd5' });
    const r = play(a.state, { from: 'e5', to: 'd6' });
    expect(at(r.state, 'd5')).toBeNull();
    expect(zombies(r.state)).toEqual(['d4']);
  });
  it('không còn ô trống thì không có Zombie', () => {
    const s = setup('7k/8/3ppp2/3PpP2/3PPP2/3N4/8/7K w - - 0 1', { e5: ['zombie'] });
    const r = play(s, { from: 'd3', to: 'e5' });
    expect(zombies(r.state)).toEqual([]);
    expect(r.events.some((e) => e.type === 'zombie')).toBe(false);
  });
  it('đứng yên ở nước kế của chủ, sau đó đi thẳng, trái, phải và ăn', () => {
    const s = setup('7k/8/8/3p4/4N3/8/Q7/7K w - - 0 1', { d5: ['zombie'] });
    const r = play(s, { from: 'a2', to: 'd5' });
    expect(zombies(r.state)).toEqual(['d4']);
    expect(targets(r.state, 'd4')).toEqual([]);
    const a = line(r.state, 'h8h7');
    expect(at(a, 'd4')!.wait).toBe(0);
    const b = line(a, 'h1g1');
    expect(targets(b, 'd4')).toEqual(['c4', 'd3', 'e4']);
    const c = play(b, { from: 'd4', to: 'e4' });
    expect(at(c.state, 'e4')!.id).toBe('d5');
    expect(at(c.state, 'e4')!.type).toBe('z');
    expect(c.events).toContainEqual({ type: 'capture', piece: 'd5', target: 'e4', square: 'e4' });
  });
  it('không phong cấp ở hàng cuối, ở hàng cuối chỉ đi ngang', () => {
    const s = setup('k7/4P3/8/8/8/8/8/4K3 w - - 0 1', {}, { e7: { type: 'z' } });
    const moves = legalMoves(s).filter((m) => nameOf(m.from) === 'e7');
    expect(names(moves.map((m) => m.to))).toEqual(['d7', 'e8', 'f7']);
    expect(moves.every((m) => !m.promotion)).toBe(true);
    const r = play(s, { from: 'e7', to: 'e8' });
    expect(at(r.state, 'e8')!.type).toBe('z');
    const b = line(r.state, 'a8a7');
    expect(targets(b, 'e8')).toEqual(['d8', 'f8']);
  });
  it('Break bỏ qua Zombie và Fear', () => {
    const s = setup('7k/8/8/3p4/8/2N5/8/7K w - - 0 1', { c3: ['break'], d5: ['zombie', 'fear'] });
    const r = play(s, { from: 'c3', to: 'd5' });
    expect(zombies(r.state)).toEqual([]);
    expect(at(r.state, 'd5')!.fear).toBe(0);
    expect(r.events).toContainEqual({ type: 'ignore', piece: 'c3', target: 'd5', abilities: ['zombie', 'fear'] });
  });
});

describe('Fear Sacrifice', () => {
  it('Hậu vừa ăn chỉ trượt tối đa 5 ô trong 2 nước kế của nó, rồi trở lại', () => {
    const s = setup('Q7/8/3k4/8/8/8/8/n6K w - - 0 1', { a1: ['fear'] });
    const r = play(s, { from: 'a8', to: 'a1' });
    expect(at(r.state, 'a1')!.fear).toBe(2);
    expect(r.events).toContainEqual({ type: 'ability', ability: 'fear', piece: 'a1', square: 'a1' });
    expect(r.events).toContainEqual({ type: 'fear', piece: 'a1', affected: ['a8'] });
    const a = line(r.state, 'd6d7');
    expect(targets(a, 'a1')).toEqual(names([
      ...['a2', 'a3', 'a4', 'a5', 'a6', 'b1', 'c1', 'd1', 'e1', 'f1', 'b2', 'c3', 'd4', 'e5', 'f6'].map((n) => parseSquare(n)!),
    ]));
    const b = line(a, 'a1a2', 'd7d6');
    expect(at(b, 'a2')!.fear).toBe(1);
    expect(targets(b, 'a2')).not.toContain('g2');
    expect(targets(b, 'a2')).toContain('f2');
    const c = line(b, 'a2a1', 'd6d7');
    expect(at(c, 'a1')!.fear).toBe(0);
    expect(targets(c, 'a1')).toEqual(expect.arrayContaining(['a8', 'g1', 'h8']));
  });
  it('Mã địch đứng kề chỉ đi 2 ô chéo phía trước', () => {
    const s = setup('7k/8/8/3p4/3N4/1B6/8/7K w - - 0 1', { d5: ['fear'] });
    const r = play(s, { from: 'b3', to: 'd5' });
    expect(at(r.state, 'd4')!.fear).toBe(2);
    expect(at(r.state, 'd5')!.fear).toBe(2);
    expect(names(attacks(r.state.board, parseSquare('d4')!))).toEqual(['c5', 'e5']);
    const a = line(r.state, 'h8h7');
    expect(targets(a, 'd4')).toEqual(['c5', 'e5']);
  });
  it('Tốt bị Fear không đi được, không có tầm với; sau 2 nước của chủ thì đi lại (R1)', () => {
    const s = setup('7k/8/8/3n4/4P3/8/8/K7 w - - 0 1', { d5: ['fear'] });
    const r = play(s, { from: 'e4', to: 'd5' });
    expect(at(r.state, 'd5')!.fear).toBe(2);
    expect(attacks(r.state.board, parseSquare('d5')!)).toEqual([]);
    const a = line(r.state, 'h8h7');
    expect(targets(a, 'd5')).toEqual([]);
    const b = line(a, 'a1b1');
    expect(at(b, 'd5')!.fear).toBe(1);
    const c = line(b, 'h7h8');
    expect(targets(c, 'd5')).toEqual([]);
    const d = line(c, 'b1a1');
    expect(at(d, 'd5')!.fear).toBe(0);
    expect(targets(line(d, 'h8h7'), 'd5')).toEqual(['d6']);
  });
  it('Vua đứng kề không bị ảnh hưởng', () => {
    const s = setup('7k/8/8/3n4/3KP3/8/8/8 w - - 0 1', { d5: ['fear'] });
    const r = play(s, { from: 'e4', to: 'd5' });
    expect(at(r.state, 'd4')!.fear).toBe(0);
    expect(r.events).toContainEqual({ type: 'fear', piece: 'd5', affected: ['e4'] });
  });
});

describe('Pushing Confident', () => {
  const fen = '7k/8/p7/3p4/2P5/2N5/8/7K w - - 0 1';
  it('ăn bằng nó: Tốt kề được đi thẳng 2 ô và ăn chéo xa 2 ô', () => {
    const s = setup(fen, { c3: ['confident'] });
    const r = play(s, { from: 'c3', to: 'd5' });
    expect(at(r.state, 'c4')!.boost).toBe(3);
    expect(at(r.state, 'd5')!.boost).toBe(0);
    expect(at(r.state, 'd5')!.spent).toEqual(['confident']);
    expect(r.events).toContainEqual({ type: 'ability', ability: 'confident', piece: 'c3', square: 'd5' });
    expect(r.events).toContainEqual({ type: 'boost', piece: 'c3', affected: ['c4'] });
    const a = line(r.state, 'h8h7');
    expect(kind(a, 'c4', 'boost')).toEqual(['a6', 'c6']);
    const b = play(a, { from: 'c4', to: 'a6' });
    expect(at(b.state, 'a6')!.id).toBe('c4');
    expect(at(b.state, 'a6')!.boost).toBe(0);
    expect(b.events[0]).toEqual({ type: 'move', piece: 'c4', from: 'c4', to: 'a6', kind: 'boost' });
    expect(b.events.some((e) => e.type === 'ability')).toBe(false);
  });
  it('Mã được nhảy (1,3)', () => {
    const s = setup('7k/8/8/3p4/2N1P3/8/8/7K w - - 0 1', { e4: ['confident'] });
    const r = play(s, { from: 'e4', to: 'd5' });
    expect(at(r.state, 'c4')!.boost).toBe(3);
    expect(kind(line(r.state, 'h8h7'), 'c4', 'boost')).toEqual(['b1', 'b7', 'd1', 'd7', 'f3', 'f5']);
  });
  it('Vua không đi 2 ô qua ô giữa bị khống chế', () => {
    const free = play(setup('7k/p7/8/8/8/1N6/3n4/4K3 w - - 0 1', { b3: ['confident'] }), { from: 'b3', to: 'd2' });
    expect(at(free.state, 'e1')!.boost).toBe(3);
    expect(kind(line(free.state, 'h8h7'), 'e1', 'boost')).toEqual(['c1', 'e3', 'g1', 'g3']);
    const r = play(setup('5r1k/8/8/8/8/1N6/3n4/4K3 w - - 0 1', { b3: ['confident'] }), { from: 'b3', to: 'd2' });
    expect(kind(line(r.state, 'h8h7'), 'e1', 'boost')).toEqual(['c1', 'e3']);
  });
  it('hết hạn sau 3 nước của bên mình nếu không dùng', () => {
    const r = play(setup(fen, { c3: ['confident'] }), { from: 'c3', to: 'd5' });
    const a = line(r.state, 'h8h7', 'h1g1');
    expect(at(a, 'c4')!.boost).toBe(2);
    const b = line(a, 'h7h8', 'g1h1');
    expect(at(b, 'c4')!.boost).toBe(1);
    expect(kind(line(b, 'h8h7'), 'c4', 'boost')).toEqual(['a6', 'c6']);
    const c = line(b, 'h8h7', 'h1g1', 'h7h8');
    expect(at(c, 'c4')!.boost).toBe(0);
    expect(kind(c, 'c4', 'boost')).toEqual([]);
  });
  it('đi thường thì giữ buff', () => {
    const r = play(setup(fen, { c3: ['confident'] }), { from: 'c3', to: 'd5' });
    const a = line(r.state, 'h8h7', 'c4c5');
    expect(at(a, 'c5')!.boost).toBe(2);
    expect(kind(line(a, 'h7h8'), 'c5', 'boost')).toEqual(['c7']);
  });
  it('nước buff không tạo chiếu và không ăn Vua (tầm với ẩn)', () => {
    const black = setup('8/3k4/8/8/2N5/8/8/7K b - - 0 1', {}, { c4: { boost: 3 } });
    expect(weirdInCheck(black)).toBe(false);
    const white = setup('8/3k4/8/8/2N5/8/8/7K w - - 0 1', {}, { c4: { boost: 3 } });
    expect(kind(white, 'c4', 'boost')).not.toContain('d7');
  });
});

describe('Bộ đếm khi mất lượt vì Shield (R7)', () => {
  it('boost giảm, Tốt bị Fear giảm, quân khác bị Fear giữ nguyên', () => {
    const s = setup(
      '4k3/8/8/3n4/2P5/2N5/1P6/4K2R w - - 0 1',
      { d5: ['shield'] },
      { c4: { boost: 3 }, b2: { fear: 2 }, h1: { fear: 2 } },
    );
    const r = play(s, { from: 'c3', to: 'd5' });
    expect(at(r.state, 'c3')!.id).toBe('c3');
    expect(at(r.state, 'c4')!.boost).toBe(2);
    expect(at(r.state, 'b2')!.fear).toBe(1);
    expect(at(r.state, 'h1')!.fear).toBe(2);
  });

  it('wait của Zombie giảm khi mất lượt vì Shield', () => {
    const s = setup('4k3/8/8/3n4/8/2N5/P7/4K3 w - - 0 1', { d5: ['shield'] }, { a2: { type: 'z', wait: 1 } });
    const r = play(s, { from: 'c3', to: 'd5' });
    expect(at(r.state, 'c3')!.id).toBe('c3');
    expect(at(r.state, 'a2')!.wait).toBe(0);
  });
});
