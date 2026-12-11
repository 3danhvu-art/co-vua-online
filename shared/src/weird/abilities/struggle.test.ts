import { describe, expect, it } from 'vitest';
import { nameOf } from '../board';
import { legalMoves, type MoveInput, type Played, playWeird, viewMoves, weirdStatus } from '../game';
import { at, setup } from '../test-utils';
import { crown } from './struggle';

const play = (state: ReturnType<typeof setup>, input: MoveInput) => {
  const r = playWeird(state, input);
  if (!r || r === 'forbidden') throw new Error(`không đi được: ${JSON.stringify(input)} → ${r}`);
  return r as Played;
};

// Chiếu hết hàng cuối: Xe a1-a8, Vua đen g8 bị ba Tốt chặn.
const MATE = '6k1/5ppp/8/3n4/8/8/8/R5K1 w kq - 0 1';

describe('Struggle Round', () => {
  it('Mã không bị tấn công lên làm Vua mới, Vua cũ bị bỏ, lượt về Trắng', () => {
    const s = setup(MATE, { d5: ['bash', 'struggle'] });
    const r = play(s, { from: 'a1', to: 'a8' });
    expect(at(r.state, 'g8')).toBeNull();
    const king = at(r.state, 'd5')!;
    expect(king.type).toBe('k');
    expect(king.id).toBe('d5');
    // Bash (attack) bị bỏ vì Vua không được mang.
    expect(king.abilities).toEqual(['struggle']);
    expect(king.spent).toEqual(['struggle']);
    expect(king.shown).toEqual(['struggle']);
    expect(r.state.board.filter((p) => p?.color === 'b' && p.type === 'k')).toHaveLength(1);
    expect(r.state.castling.bk).toBe(false);
    expect(r.state.castling.bq).toBe(false);
    expect(r.state.turn).toBe('w');
    expect(weirdStatus(r.state).over).toBe(false);
    expect(r.events.slice(-2)).toEqual([
      { type: 'ability', ability: 'struggle', piece: 'd5', square: 'd5' },
      { type: 'crown', piece: 'd5', square: 'd5' },
    ]);
    expect(r.notation).toBe('Ra1-a8+');
  });

  it('ability nhóm buff / range được giữ khi lên ngôi', () => {
    const r = play(setup(MATE, { d5: ['quick', 'struggle'] }), { from: 'a1', to: 'a8' });
    expect(at(r.state, 'd5')!.abilities).toEqual(['quick', 'struggle']);
  });

  it('quân mang Struggle bị tấn công: chiếu hết vẫn đứng', () => {
    const s = setup('6k1/5ppp/8/3n4/4P3/8/8/R5K1 w - - 0 1', { d5: ['struggle'] });
    const r = play(s, { from: 'a1', to: 'a8' });
    expect(weirdStatus(r.state)).toEqual({ over: true, winner: 'w', reason: 'checkmate' });
    expect(at(r.state, 'g8')!.type).toBe('k');
    expect(r.notation).toBe('Ra1-a8#');
  });

  it('Vua mới bị chiếu ngay khi Vua cũ rời bàn: không lên ngôi', () => {
    const s = setup('6kn/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { h8: ['struggle'] });
    const r = play(s, { from: 'a1', to: 'a8' });
    expect(crown(r.state)).toBeNull();
    expect(weirdStatus(r.state)).toEqual({ over: true, winner: 'w', reason: 'checkmate' });
    expect(at(r.state, 'h8')!.type).toBe('n');
  });
});

describe('Kết thúc theo luật thật (không treo ván)', () => {
  it('nước duy nhất trong góc nhìn là nước ăn bị cấm, không bị chiếu: hết nước', () => {
    const s = setup('7k/8/1p6/2ppp3/K1P1P2r/8/8/1rb5 w - - 0 1', { d5: ['boom'] });
    expect(viewMoves(s).length).toBeGreaterThan(0);
    expect(viewMoves(s).every((m) => nameOf(m.to) === 'd5')).toBe(true);
    expect(legalMoves(s)).toEqual([]);
    expect(weirdStatus(s)).toEqual({ over: true, winner: null, reason: 'stalemate' });
  });

  // Đen đi b6-b5 chiếu; Trắng chỉ còn Nxb5 trong góc nhìn, nhưng Pawn Boom loại c4 làm lộ Vua.
  const CHECK = '3b3k/8/1pp5/2p5/K1P4r/N7/8/2n5 b - - 0 1';

  it('bị chiếu: chiếu hết', () => {
    const r = play(setup(CHECK, { b6: ['boom'] }), { from: 'b6', to: 'b5' });
    expect(viewMoves(r.state).map((m) => `${nameOf(m.from)}${nameOf(m.to)}`)).toEqual(['a3b5']);
    expect(legalMoves(r.state)).toEqual([]);
    expect(weirdStatus(r.state)).toEqual({ over: true, winner: 'b', reason: 'checkmate' });
    expect(r.notation).toBe('b6-b5#');
    expect(playWeird(r.state, { from: 'a3', to: 'b5' })).toBeNull();
  });

  it('cùng thế cờ, có Struggle: lên ngôi thay vì thua', () => {
    const r = play(setup(CHECK, { b6: ['boom'], a3: ['struggle'] }), { from: 'b6', to: 'b5' });
    expect(at(r.state, 'a4')).toBeNull();
    expect(at(r.state, 'a3')!.type).toBe('k');
    expect(r.state.turn).toBe('b');
    expect(weirdStatus(r.state).over).toBe(false);
  });
});

describe('Ký hiệu nước đi', () => {
  it('nước Jump có [Jump]', () => {
    const s = setup('4k3/8/8/8/8/3P4/8/3RK3 w - - 0 1', { d1: ['jump'] });
    expect(play(s, { from: 'd1', to: 'd4', via: 'jump' }).notation).toBe('Rd1-d4 [Jump]');
  });

  it('Force Castle mà Xe chiếu: O-O+ [Force Castle]; pass là …', () => {
    const s = setup('5k2/8/8/8/8/7b/8/4K2R w K - 0 1', { h1: ['castle'] });
    const r = play(s, { from: 'e1', to: 'g1' });
    expect(r.notation).toBe('O-O+ [Force Castle]');
    expect(play(r.state, { from: 'f1', to: 'f1', via: 'pass' }).notation).toBe('…+');
  });

  it('nước ăn bị Shield chặn: (bị chặn), không lộ ability của quân ăn', () => {
    const s = setup('4k3/8/8/3n4/8/2N5/8/4K3 w - - 0 1', { d5: ['shield'] });
    expect(play(s, { from: 'c3', to: 'd5' }).notation).toBe('Nc3xd5 (bị chặn)');
  });
});
