import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from '../../board';
import { cardBlocked, playAction, weirdInCheck, type Played, type WeirdAction } from '../../game';
import { at, setup, withWeather } from '../../test-utils';
import { weirdHintSnapshot, weirdView } from '../../view';
import { cardTargets } from '../play';
import { withHand } from '../test-utils';

const sq = (name: string) => parseSquare(name)!;
const ok = (state: WeirdState, action: WeirdAction): Played => {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`không làm được: ${JSON.stringify(action)} → ${r}`);
  return r;
};

describe('Phục Sinh', () => {
  it('không tính nước, chỉ nhắm quân mình trừ Vua và không trên Tường Băng; hiệu ứng tồn tại 2 lượt phe ta', () => {
    const s = withHand(
      withWeather(setup('k7/7p/8/8/8/8/P7/3QK3 w - - 0 1'), { kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('a2')], left: 4 }] }),
      'w',
      ['revive'],
    );
    expect(cardTargets(s, 'revive')).toEqual([['d1']]);
    const cast = ok(s, { card: 'revive', hand: 0, targets: ['d1'] });
    expect(cast.state.turn).toBe('w');
    expect(at(cast.state, 'd1')!.revive).toBe(2);

    // Lượt 1 Trắng đi, Đen đi → tới đầu lượt 2 Trắng còn 2.
    const t2w = ok(ok(cast.state, { from: 'e1', to: 'e2' }).state, { from: 'a8', to: 'b8' }).state;
    expect(at(t2w, 'd1')!.revive).toBe(2);
    // Lượt 2 Trắng đi, Đen đi → đầu lượt 3 Trắng còn 1.
    const t3w = ok(ok(t2w, { from: 'e2', to: 'e1' }).state, { from: 'b8', to: 'a8' }).state;
    expect(at(t3w, 'd1')!.revive).toBe(1);
    const expired = ok(t3w, { from: 'e1', to: 'e2' }).state;
    expect(at(expired, 'd1')!.revive).toBe(0);
  });

  it('ăn lại ĐÚNG quân địch vừa giết quân mang dấu trong 3 lượt → mở pendingRevive quanh ô chết, loại ô có quân/ô thời tiết/Tốt hàng 1&8/ô chiếu Vua địch, phục sinh và mất lượt', () => {
    // Trắng: Xe a4, Hậu d4 (có quick + jump); Đen: Vua c6, Xe d7, Tốt h7.
    const base = setup('8/3r3p/2k5/8/R2Q4/8/8/4K3 w - - 0 1', { d4: ['quick', 'jump'] });
    let cur = ok(withHand(base, 'w', ['revive']), { card: 'revive', hand: 0, targets: ['d4'] }).state;
    cur = ok(cur, { from: 'a4', to: 'a3' }).state;
    // Xe d7 ăn Hậu d4!
    cur = ok(cur, { from: 'd7', to: 'd4' }).state;
    expect(cur.cards!.reviveWatches).toEqual([
      { color: 'w', type: 'q', victimId: 'd4', killerId: 'd7', square: sq('d4'), turns: 3 },
    ]);
    // Trắng đi 2 lượt trước khi ăn lại ở lượt thứ 3 (trong vòng 3 lượt).
    cur = ok(cur, { from: 'e1', to: 'f1' }).state;
    cur = ok(cur, { from: 'h7', to: 'h6' }).state;
    cur = ok(cur, { from: 'a3', to: 'a4' }).state;
    cur = ok(cur, { from: 'h6', to: 'h5' }).state;
    expect(cur.cards!.reviveWatches[0].turns).toBe(1);
    const avenge = ok(cur, { from: 'a4', to: 'd4' }).state;
    const pending = avenge.cards!.pendingRevive!;
    expect(pending).toBeTruthy();
    expect(pending.color).toBe('w');
    expect(pending.origin).toBe(sq('d4'));
    expect(cardBlocked(avenge, 'revive')).toBe('pendingRevive');
    const sqNames = pending.squares.map(nameOf);
    expect(sqNames).not.toContain('c5'); // c5 kề Vua c6 → chiếu → bị loại!
    expect(sqNames).not.toContain('d4');
    expect(sqNames).toContain('e3');
    // Phục sinh Hậu ở e3: mất toàn bộ ability (quick, jump), sau lượt Đen sẽ mất 1 lượt Trắng!
    const revived = ok(avenge, { revive: 'e3' });
    expect(revived.events).toContainEqual({ type: 'revive', piece: 'Vwq1', square: 'e3', kind: 'q' });
    expect(at(revived.state, 'e3')).toMatchObject({ id: 'Vwq1', type: 'q', color: 'w', abilities: [], spent: [] });
    expect(revived.state.cards!.skipTurns).toEqual({ w: true, b: false });
    expect(revived.state.turn).toBe('b');

    // Đen đi h5-h4 → Trắng bị bỏ qua lượt → sang thẳng lượt Đen (skipTurn event)!
    const blackTurn = ok(revived.state, { from: 'h5', to: 'h4' });
    expect(blackTurn.events).toContainEqual({ type: 'skipTurn', color: 'w' });
    expect(blackTurn.state.turn).toBe('b');
    expect(blackTurn.state.cards!.skipTurns).toEqual({ w: false, b: false });
  });

  it('ăn quân khác (không phải quân đã giết quân mang dấu) KHÔNG kích hoạt Phục Sinh', () => {
    const base = setup('8/3r3p/2k5/8/R2Q4/8/8/4K3 w - - 0 1');
    let cur = ok(withHand(base, 'w', ['revive']), { card: 'revive', hand: 0, targets: ['d4'] }).state;
    cur = ok(cur, { from: 'a4', to: 'a7' }).state;
    cur = ok(cur, { from: 'd7', to: 'd4' }).state;
    const captureOther = ok(cur, { from: 'a7', to: 'h7' }).state;
    expect(captureOther.cards!.pendingRevive).toBeNull();
    expect(captureOther.turn).toBe('b');
  });

  it('nếu đến lượt bị bỏ qua mà Vua phe ta đang bị chiếu thì KHÔNG mất lượt', () => {
    const setup3 = setup('6k1/8/8/5n2/3Q4/R6r/8/3K4 w - - 0 1');
    let s3 = ok(withHand(setup3, 'w', ['revive']), { card: 'revive', hand: 0, targets: ['d4'] }).state;
    s3 = ok(s3, { from: 'a3', to: 'a4' }).state;
    s3 = ok(s3, { from: 'f5', to: 'd4' }).state; // Mã f5 ăn Hậu d4
    const av = ok(s3, { from: 'a4', to: 'd4' }).state;
    const rev = ok(av, { revive: 'e3' }).state;
    expect(rev.cards!.skipTurns).toEqual({ w: true, b: false });
    // Đen Rh3→h1 chiếu Vua d1! Trắng không mất lượt.
    const checkedReal = ok(rev, { from: 'h3', to: 'h1' }).state;
    expect(checkedReal.turn).toBe('w');
    expect(checkedReal.cards!.skipTurns).toEqual({ w: false, b: false });
  });

  it('bỏ qua phục sinh (revive: null) thì không mất lượt kế; quá 3 lượt thì mốc chờ hết hạn; Tốt không phục sinh ở hàng 1/8 và né ô thời tiết', () => {
    const pBase = setup('1k6/r7/8/8/8/8/P7/R3K3 w - - 0 1');
    let ps = ok(
      withHand(withWeather(pBase, { kind: 'ice', next: 99, tiles: [{ skill: 'wall', squares: [sq('b2')], left: 8 }] }), 'w', ['revive']),
      { card: 'revive', hand: 0, targets: ['a2'] },
    ).state;
    ps = ok(ps, { from: 'e1', to: 'f1' }).state;
    ps = ok(ps, { from: 'a7', to: 'a2' }).state; // Xe a7 ăn Tốt a2
    const av = ok(ps, { from: 'a1', to: 'a2' }).state;
    const choices = av.cards!.pendingRevive!.squares.map(nameOf);
    // Hàng 1 (a1, b1) bị cấm với Tốt; b2 đang Tường Băng bị cấm; a2 đang có Xe Trắng; còn lại a3, b3!
    expect(choices).not.toContain('a1');
    expect(choices).not.toContain('b1');
    expect(choices).not.toContain('b2');
    expect(choices).toEqual(['a3', 'b3']);
    // Chọn bỏ qua phục sinh → không mất lượt kế.
    const declined = ok(av, { revive: null });
    expect(declined.state.cards!.skipTurns).toEqual({ w: false, b: false });
    const back = ok(declined.state, { from: 'b8', to: 'c8' }).state;
    expect(back.turn).toBe('w');

    // Quá 3 lượt phe ta không ăn lại → hết hạn watch.
    let expired = ps;
    for (let i = 0; i < 3; i++) {
      expired = ok(expired, { from: i % 2 === 0 ? 'f1' : 'e1', to: i % 2 === 0 ? 'e1' : 'f1' }).state;
      if (i < 2) expired = ok(expired, { from: i % 2 === 0 ? 'b8' : 'c8', to: i % 2 === 0 ? 'c8' : 'b8' }).state;
    }
    expect(expired.cards!.reviveWatches).toEqual([]);
  });

  it('mỗi bên đều bỏ lượt khi hai bên Phục Sinh liên tiếp, không ghi đè nợ của bên trước', () => {
    let state = withHand(withHand(setup('3r2k1/3r3p/8/8/R2Q4/8/8/4K3 w - - 0 1'), 'w', ['revive']), 'b', ['revive']);
    for (const action of [
      { card: 'revive', hand: 0, targets: ['d4'] }, { from: 'e1', to: 'f1' },
      { card: 'revive', hand: 0, targets: ['d7'] }, { from: 'd7', to: 'd4' },
      { from: 'a4', to: 'd4' }, { revive: 'e3' },
      { from: 'd8', to: 'd4' },
    ] satisfies WeirdAction[]) state = ok(state, action).state;
    expect(state.cards!.skipTurns).toEqual({ w: true, b: false });
    expect(state.cards!.pendingRevive?.color).toBe('b');

    const secondRevive = ok(state, { revive: 'c5' });
    expect(secondRevive.events.filter((event) => event.type === 'skipTurn')).toEqual([
      { type: 'skipTurn', color: 'w' },
      { type: 'skipTurn', color: 'b' },
    ]);
    expect(secondRevive.state.turn).toBe('w');
    expect(secondRevive.state.fullmove).toBe(4);
    expect(weirdInCheck(secondRevive.state)).toBe(false);
    expect(secondRevive.state.cards!.skipTurns).toEqual({ w: false, b: false });
  });

  it('ô phục sinh dưới Sương Mù theo góc nhìn, chọn ô có quân ẩn chỉ kết thúc như bỏ qua', () => {
    const pending = (rankFive: string) => {
      let state = withHand(withHand(
        setup(`6k1/3r3p/8/${rankFive}/R2Q4/8/7P/4K3 w - - 0 1`),
        'w', ['revive'],
      ), 'b', ['fog']);
      for (const action of [
        { card: 'revive', hand: 0, targets: ['d4'] }, { from: 'e1', to: 'f1' },
        { from: 'd7', to: 'd4' }, { from: 'h2', to: 'h3' }, { card: 'fog', hand: 0 },
        { from: 'a4', to: 'd4' },
      ] satisfies WeirdAction[]) state = ok(state, action).state;
      return state;
    };
    const empty = pending('8');
    const occupied = pending('2n5');
    expect(weirdView(empty, 'w').board).toEqual(weirdView(occupied, 'w').board);
    expect(empty.cards!.pendingRevive!.squares).toEqual(occupied.cards!.pendingRevive!.squares);
    expect(occupied.cards!.pendingRevive!.squares.map(nameOf)).toContain('c5');
    expect(weirdHintSnapshot(empty).cards!.pendingRevive!.squares).toEqual(weirdHintSnapshot(occupied).cards!.pendingRevive!.squares);
    expect(weirdView(occupied, 'b').cards!.pendingRevive!.squares).toEqual([]);

    expect(at(ok(empty, { revive: 'c5' }).state, 'c5')?.type).toBe('q');
    const attempted = ok(occupied, { revive: 'c5' });
    expect(at(attempted.state, 'c5')?.type).toBe('n');
    expect(attempted).toEqual(ok(occupied, { revive: null }));
    expect(attempted.state.turn).toBe('b');
    expect(playAction(attempted.state, { revive: 'e3' })).toBeNull();
  });

});
