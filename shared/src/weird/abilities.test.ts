import { describe, expect, it } from 'vitest';
import type { AbilityCode, WeirdState } from './board';
import { parseSquare } from './board';
import { playWeird, weirdFromFen, weirdStatus, weirdTargets } from './game';
import { loadoutErrors, mirrorLoadout, PRESETS, presetFor } from './loadout';

/** Thế cờ từ FEN, gắn ability cho các quân theo ô đang đứng. */
function setup(fen: string, abilities: Record<string, AbilityCode[]>): WeirdState {
  const state = weirdFromFen(fen);
  const board = state.board.map((p, i) => {
    const codes = Object.entries(abilities).find(([sq]) => parseSquare(sq) === i)?.[1];
    return p && codes ? { ...p, abilities: codes } : p;
  });
  return { ...state, board };
}
const at = (state: WeirdState, square: string) => state.board[parseSquare(square)!];
const play = (state: WeirdState, from: string, to: string) => {
  const result = playWeird(state, { from, to });
  if (!result) throw new Error(`không đi được ${from}-${to}`);
  return result;
};
const sorted = (list: string[]) => [...list].sort();

describe('Range', () => {
  it('mỗi loại quân được thêm kiểu đi riêng', () => {
    const s = setup('4k3/8/8/8/3N4/8/8/4K3 w - - 0 1', { d4: ['range'] });
    expect(weirdTargets(s, 'd4')).toEqual(expect.arrayContaining(['d5', 'd3', 'c4', 'e4']));
    const rook = setup('4k3/8/8/8/3R4/8/8/4K3 w - - 0 1', { d4: ['range'] });
    expect(weirdTargets(rook, 'd4')).toEqual(expect.arrayContaining(['c5', 'e5', 'c3', 'e3']));
    const bishop = setup('4k3/8/8/8/3B4/8/8/4K3 w - - 0 1', { d4: ['range'] });
    expect(weirdTargets(bishop, 'd4')).toEqual(expect.arrayContaining(['d5', 'c4']));
  });
  it('tốt ăn thẳng, nhưng không đi thẳng vào quân', () => {
    const s = setup('4k3/8/8/3p4/3P4/8/8/4K3 w - - 0 1', { d4: ['range'] });
    const result = play(s, 'd4', 'd5');
    expect(result.events.map((e) => e.type)).toEqual(['move', 'capture']);
    const plain = setup('4k3/8/8/3p4/3P4/8/8/4K3 w - - 0 1', {});
    expect(weirdTargets(plain, 'd4')).toEqual([]);
  });
  it('hậu nhảy kiểu Mã chỉ để đi, không ăn', () => {
    const s = setup('4k3/8/8/2p5/8/3Q4/8/4K3 w - - 0 1', { d3: ['range'] });
    const targets = weirdTargets(s, 'd3');
    expect(targets).toContain('b4');
    expect(targets).not.toContain('c5'); // c5 là ô nhảy Mã: không được ăn
    expect(play(s, 'd3', 'b2').state.board[parseSquare('b2')!]?.type).toBe('q');
  });
  it('vua đi thẳng 2 ô, không qua ô bị khống chế', () => {
    const s = setup('4k3/8/8/8/8/8/8/4K3 w - - 0 1', { e1: ['range'] });
    expect(weirdTargets(s, 'e1')).toContain('e3');
    const guarded = setup('4k3/8/8/8/8/8/8/r3K3 w - - 0 1', { e1: ['range'] });
    expect(weirdTargets(guarded, 'e1')).not.toContain('e3');
    const covered = setup('4k3/8/8/8/8/8/8/4K3 w - - 0 1', { e1: ['range'] });
    // e2 bị xe đen ở a2 khống chế thì không đi qua được.
    const withRook = setup('4k3/8/8/8/8/8/r7/4K3 w - - 0 1', { e1: ['range'] });
    expect(weirdTargets(covered, 'e1')).toContain('e3');
    expect(weirdTargets(withRook, 'e1')).not.toContain('e3');
  });
  it('ô ăn thêm tính là chiếu', () => {
    // Xe trắng có Range ở d4 khống chế chéo e5: vua đen không được vào e5.
    const s = setup('8/8/8/4k3/3R4/8/8/4K3 b - - 0 1', { d4: ['range'] });
    expect(weirdStatus(s)).toMatchObject({ over: false, check: true });
  });
  it('phong cấp giữ ability và đổi kiểu Range', () => {
    const s = setup('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', { a7: ['range', 'block'] });
    const promoted = playWeird(s, { from: 'a7', to: 'a8', promotion: 'n' })!.state;
    expect(at(promoted, 'a8')).toMatchObject({ type: 'n', abilities: ['range', 'block'], id: 'a7' });
    expect(weirdTargets({ ...promoted, turn: 'w' }, 'a8')).toContain('b8');
  });
});

describe('Block', () => {
  it('chặn một lần: bàn cờ giữ nguyên, đổi lượt', () => {
    const s = setup('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', { d5: ['block'] });
    const first = play(s, 'e4', 'd5');
    expect(first.events.map((e) => e.type)).toEqual(['block']);
    expect(first.notation).toBe('e4xd5 (bị chặn)');
    expect(at(first.state, 'e4')?.type).toBe('p');
    expect(first.state.turn).toBe('b');
    const again = play({ ...first.state, turn: 'w' }, 'e4', 'd5');
    expect(again.events.map((e) => e.type)).toEqual(['move', 'capture']);
  });
  it('không có tác dụng khi người ăn đang giải chiếu', () => {
    // Mã đen ở d3 chiếu vua trắng; ăn nó bằng tốt e2 phải thành công.
    const s = setup('4k3/8/8/8/8/3n4/4P3/4K3 w - - 0 1', { d3: ['block'] });
    const result = play(s, 'e2', 'd3');
    expect(result.events.map((e) => e.type)).toEqual(['move', 'capture']);
  });
});

describe('Làm chậm', () => {
  it('quân ăn bị giảm tầm trong 4 lần đi', () => {
    const s = setup('4k3/8/8/8/8/8/p7/R3K3 w - - 0 1', { a2: ['slow'] });
    let state = play(s, 'a1', 'a2').state;
    expect(at(state, 'a2')?.slowed).toBe(4);
    expect(weirdTargets({ ...state, turn: 'w' }, 'a2')).toContain('a7');
    expect(weirdTargets({ ...state, turn: 'w' }, 'a2')).not.toContain('a8');
    for (const [from, to] of [['a2', 'a3'], ['a3', 'a4'], ['a4', 'a5'], ['a5', 'a6']]) {
      state = play({ ...state, turn: 'w' }, from, to).state;
    }
    expect(at(state, 'a6')?.slowed).toBe(0);
  });
  it('mã bị chậm không nhảy lùi, tốt bị chậm không đi 2 ô', () => {
    const knight = setup('4k2p/8/8/8/3N4/8/7P/4K3 w - - 0 1', {});
    const slowed = { ...knight, board: knight.board.map((p) => (p?.type === 'n' ? { ...p, slowed: 2 } : p)) };
    expect(sorted(weirdTargets(slowed, 'd4'))).toEqual(['b5', 'c6', 'e6', 'f5']);
    const pawn = setup('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', {});
    const slowPawn = { ...pawn, board: pawn.board.map((p) => (p?.type === 'p' ? { ...p, slowed: 1 } : p)) };
    expect(weirdTargets(slowPawn, 'e2')).toEqual(['e3']);
  });
});

describe('Kéo theo', () => {
  it('loại quân của người ăn ở 4 ô chéo kề, trừ vua', () => {
    const s = setup('4k3/8/8/8/3p4/2P1N3/8/4K3 w - - 0 1', { d4: ['drag'] });
    const result = play(s, 'c3', 'd4');
    expect(result.events.find((e) => e.type === 'drag')).toEqual({ type: 'drag', source: 'd4', removed: ['e3'] });
    expect(at(result.state, 'e3')).toBeNull();
    expect(at(result.state, 'd4')?.id).toBe('c3');
  });
  it('không hợp lệ nếu làm lộ vua của người ăn', () => {
    // Tượng e2 che vua e1 khỏi xe đen e8; ăn d3 sẽ kéo theo tượng e2.
    const fen = '4r1k1/8/8/8/8/3p4/2P1B3/4K3 w - - 0 1';
    expect(weirdTargets(setup(fen, { d3: ['drag'] }), 'c2')).not.toContain('d3');
    expect(weirdTargets(setup(fen, {}), 'c2')).toContain('d3');
  });
});

describe('Luật trang bị', () => {
  it('ba bộ mẫu hợp lệ cho cả hai bên', () => {
    for (const preset of PRESETS) {
      expect(loadoutErrors('w', presetFor('w', preset))).toEqual([]);
      expect(loadoutErrors('b', presetFor('b', preset))).toEqual([]);
    }
    expect(mirrorLoadout({ e2: ['block'], g1: ['range'] })).toEqual({ e7: ['block'], g8: ['range'] });
  });
  it('báo lỗi khi sai luật', () => {
    expect(loadoutErrors('w', { e2: ['block'] })).toContain('Cần ít nhất 4 tốt có ability (đang có 1).');
    expect(loadoutErrors('w', { e1: ['block'], a2: ['range'], b2: ['range'], c2: ['range'], d2: ['range'] })).toContain(
      'Vua chỉ lắp được ability nhóm Buff.',
    );
    expect(loadoutErrors('w', { a2: ['range', 'block', 'slow'], b2: ['range'], c2: ['range'], d2: ['range'] })).toContain(
      'Quân ở a2 có quá 2 ability.',
    );
    expect(loadoutErrors('w', { e7: ['range'] })[0]).toBe('Ô e7 không có quân của bạn lúc đầu ván.');
  });
});
