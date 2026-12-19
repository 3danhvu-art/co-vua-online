import { describe, expect, it } from 'vitest';
import type { WeirdState } from '../../board';
import { cardBlocked, playAction, type Played, type WeirdAction } from '../../game';
import { at, setup } from '../../test-utils';
import { cardTargets } from '../play';
import { withHand } from '../test-utils';

const ok = (state: WeirdState, action: WeirdAction): Played => {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`không làm được: ${JSON.stringify(action)} → ${r}`);
  return r;
};

describe('Suy Giảm', () => {
  it('boost 2→1, revive 3→1, stun 1→2, chill 3→4, cháy 4 giữ 4 (không thiêu), quân không hiệu ứng giữ nguyên; tính nước', () => {
    const s = withHand(
      setup('k7/pppp4/8/8/8/8/8/4K3 w - - 0 1', {}, { a7: { boost: 2, revive: 3 }, b7: { stun: 1, weak: 1 }, c7: { burn: 4, fear: 2, chill: 3 } }),
      'w',
      ['weaken'],
    );
    const r = ok(s, { card: 'weaken', hand: 0, targets: [] });
    expect(at(r.state, 'a7')).toMatchObject({ boost: 1, revive: 1, stun: 0 });
    expect(at(r.state, 'b7')).toMatchObject({ stun: 2, weak: 2 });
    expect(at(r.state, 'c7')).toMatchObject({ burn: 4, fear: 3, chill: 4 });
    expect(at(r.state, 'd7')).toMatchObject({ boost: 0, revive: 0, stun: 0, weak: 0, fear: 0, burn: 0, chill: 0 });
    expect(r.state.turn).toBe('b');
  });
  it('khi phe địch không có hiệu ứng nào: noTarget', () => {
    const s = withHand(setup('k7/pppp4/8/8/8/8/8/4K3 w - - 0 1', {}, { e1: { boost: 1 } }), 'w', ['weaken']);
    expect(cardBlocked(s, 'weaken')).toBe('noTarget');
  });
});

describe('Lộ Diện', () => {
  const fen = 'k7/p7/8/8/8/8/8/4K3 w - - 0 1';
  it('2 quân địch: mọi ability chưa lộ thành shown, không spent; vẫn lượt mình', () => {
    const s = withHand(setup('kb6/8/8/8/8/8/P7/4K3 w - - 0 1', { a8: ['shield', 'quick'], b8: [] }), 'w', ['expose']);
    const r = ok(s, { card: 'expose', hand: 0, targets: ['a8', 'b8'] });
    expect(at(r.state, 'a8')).toMatchObject({ shown: ['shield', 'quick'], spent: [] });
    expect(r.state.turn).toBe('w');
    expect(r.events.filter((e) => e.type === 'expose')).toEqual([
      { type: 'expose', piece: at(r.state, 'a8')!.id, square: 'a8', abilities: ['shield', 'quick'] },
      { type: 'expose', piece: at(r.state, 'b8')!.id, square: 'b8', abilities: [] },
    ]);
  });
  it('không nhắm quân mình, không nhắm cùng một quân hai lần', () => {
    const s = withHand(setup(fen), 'w', ['expose']);
    expect(cardTargets(s, 'expose')).toEqual([['a7', 'a8']]); // chỉ hai quân địch, không có Vua mình (e1)
    const t = withHand(setup('kb6/p7/8/8/8/8/8/4K3 w - - 0 1'), 'w', ['expose']);
    expect(cardTargets(t, 'expose')).toEqual([['a7', 'a8'], ['a7', 'b8'], ['a8', 'b8']]);
  });
});

describe('Choáng', () => {
  it('choáng 2 lượt phe bị nhắm ngay cả khi không bật thời tiết', () => {
    let s = withHand(setup('k6n/7p/8/8/8/8/P7/4K3 w - - 0 1'), 'w', ['stun']);
    const hit = ok(s, { card: 'stun', hand: 0, targets: ['h8'] });
    expect(hit.events).toContainEqual({ type: 'stunned', piece: 'h8', turns: 2 });
    expect(at(hit.state, 'h8')!.stun).toBe(2);
    // Lượt 1 của Đen: Mã h8 không đi được, đi Tốt thì choáng giảm 2→1.
    s = ok(hit.state, { from: 'a8', to: 'b8' }).state;
    expect(at(s, 'h8')!.stun).toBe(1);
    s = ok(s, { from: 'a2', to: 'a3' }).state;
    // Lượt 2 của Đen: Mã h8 vẫn bị choáng (stun=1), hết lượt giảm 1→0.
    expect(at(s, 'h8')!.stun).toBe(1);
    s = ok(s, { from: 'b8', to: 'a8' }).state;
    expect(at(s, 'h8')!.stun).toBe(0);
  });
});
