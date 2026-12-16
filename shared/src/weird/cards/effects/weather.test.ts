import { describe, expect, it } from 'vitest';
import { nameOf, parseSquare, type WeirdState } from '../../board';
import { cardBlocked, legalMoves, playAction, type Played, type WeirdAction } from '../../game';
import { at, setup, withWeather } from '../../test-utils';
import type { Tile, WeatherKind } from '../../weather/types';
import { cardTargets } from '../play';
import { withHand } from '../test-utils';

const sq = (name: string) => parseSquare(name)!;
const ok = (state: WeirdState, action: WeirdAction): Played => {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`không làm được: ${JSON.stringify(action)} → ${r}`);
  return r;
};
const tile = (skill: Tile['skill'], squares: string[], left: number): Tile => ({ skill, squares: squares.map(sq), left });
const world = (fen: string, card: Parameters<typeof withHand>[2][number], kind: WeatherKind, tiles: Tile[], patch = {}) =>
  withHand(withWeather(setup(fen, {}, patch), { kind, next: 99, tiles }), 'w', [card]);
/** Hai Vua cùng hai Tốt xa nhau (đủ quân để ván không hoà vì thiếu quân). */
const KINGS = 'k7/7p/8/8/8/8/7P/4K3 w - - 0 1';

describe('Hạ Nhiệt', () => {
  it('đang cháy giảm 2 cháy bỏng (không dính lạnh); không cháy gắn Băng Lạnh 3 lượt cho cả hai phe kể cả Vua, trừ trên Tường Băng', () => {
    const s = world('k7/8/8/8/8/8/PP6/4K2r w - - 0 1', 'cool', 'lava', [], { a2: { burn: 3 }, h1: { burn: 2 } });
    expect(cardTargets(s, 'cool').map((t) => t[0]).sort()).toEqual(['a2', 'a8', 'b2', 'e1', 'h1']);
    const cooledBurn = ok(s, { card: 'cool', hand: 0, targets: ['a2'] });
    expect(at(cooledBurn.state, 'a2')).toMatchObject({ burn: 1, chill: 0 });
    expect(cooledBurn.state.turn).toBe('w');

    // Không cháy ở quân địch (h1 đã có burn=2 → đổi lại test b2, h1 burn=0 và Vua a8).
    const chilledEnemy = ok(
      world('k7/8/8/8/8/8/8/3QK2r w - - 0 1', 'cool', 'lava', [], {}),
      { card: 'cool', hand: 0, targets: ['h1'] },
    );
    expect(at(chilledEnemy.state, 'h1')).toMatchObject({ chill: 3, burn: 0 });
    expect(chilledEnemy.events).toContainEqual({ type: 'chilled', piece: 'h1', turns: 3 });

    // Nhắm được cả Vua.
    const chilledKing = ok(world('k7/8/8/8/8/8/7P/4K3 w - - 0 1', 'cool', 'ice', []), { card: 'cool', hand: 0, targets: ['a8'] });
    expect(at(chilledKing.state, 'a8')!.chill).toBe(3);

    // Quân trên Tường Băng không bị nhắm.
    const walled = world('k7/8/8/8/8/8/PP6/4K3 w - - 0 1', 'cool', 'ice', [tile('wall', ['a2'], 3)], { a2: { burn: 3 }, b2: { burn: 1 } });
    expect(cardTargets(walled, 'cool').map((t) => t[0])).not.toContain('a2');
    expect(cardTargets(walled, 'cool').map((t) => t[0])).toContain('b2');
  });

  it('Băng Lạnh từ Hạ Nhiệt giới hạn tầm đi/chiếu tối đa 2 ô dù không có thời tiết và duy trì 3 lượt', () => {
    let s = withHand(setup('k7/7p/8/8/8/8/8/R3K3 w - - 0 1'), 'w', ['cool']);
    // Đặt lạnh lên Xe Trắng a1 (trước nước đi).
    s = ok(s, { card: 'cool', hand: 0, targets: ['a1'] }).state;
    expect(at(s, 'a1')!.chill).toBe(3);
    const reach = legalMoves(s).filter((m) => nameOf(m.from) === 'a1').map((m) => nameOf(m.to));
    expect(reach).toContain('a3');
    expect(reach).not.toContain('a4');

    // Hết lượt kích hoạt vẫn còn đủ 3 lượt.
    s = ok(s, { from: 'a1', to: 'a3' }).state;
    expect(at(s, 'a3')!.chill).toBe(3);
    s = ok(s, { from: 'h7', to: 'h6' }).state;
    // Lượt kế đầu tiên giảm từ 3 còn 2.
    expect(legalMoves(s).filter((m) => nameOf(m.from) === 'a3').map((m) => nameOf(m.to))).not.toContain('a6');
    s = ok(s, { from: 'a3', to: 'a5' }).state;
    expect(at(s, 'a5')!.chill).toBe(2);
    s = ok(s, { from: 'h6', to: 'h5' }).state;
    // Lượt kế thứ hai giảm từ 2 còn 1.
    expect(legalMoves(s).filter((m) => nameOf(m.from) === 'a5').map((m) => nameOf(m.to))).not.toContain('h5');
    s = ok(s, { from: 'a5', to: 'b5' }).state;
    expect(at(s, 'b5')!.chill).toBe(1);
    s = ok(s, { from: 'h5', to: 'h4' }).state;
    s = ok(s, { from: 'b5', to: 'b4' }).state;
    expect(at(s, 'b4')!.chill).toBe(0);
  });
});

describe('Rút Ngắn', () => {
  it('Thảm Lửa còn 6 → 2; còn 3 → hết hạn ngay, tile bị gỡ', () => {
    const s = world(KINGS, 'shorten', 'lava', [tile('carpet', ['d4', 'd5'], 6), tile('carpet', ['g4'], 3)]);
    const a = ok(s, { card: 'shorten', hand: 0, targets: ['d5'] });
    expect(a.state.weather!.tiles.map((t) => t.left)).toEqual([2, 3]);
    expect(a.state.turn).toBe('w');
    const b = ok(s, { card: 'shorten', hand: 0, targets: ['g4'] });
    expect(b.state.weather!.tiles).toEqual([tile('carpet', ['d4', 'd5'], 6)]);
  });
  it('trên hố Sụp Đổ còn 4: hết hạn, hố được lấp; nhắm được Tường Băng; không nhắm Đá', () => {
    const s = world(KINGS, 'shorten', 'disaster', [tile('collapse', ['d4'], 4)]);
    expect(ok(s, { card: 'shorten', hand: 0, targets: ['d4'] }).state.weather!.tiles).toEqual([]);
    const mixed = world(KINGS, 'shorten', 'ice', [tile('wall', ['d4'], 5), tile('rock', ['f6'], 1)]);
    expect(cardTargets(mixed, 'shorten')).toEqual([['d4']]);
    const none = world(KINGS, 'shorten', 'ice', []);
    expect(cardBlocked(none, 'shorten')).toBe('noTarget');
  });
});

describe('Thanh Tẩy', () => {
  it('xoá choáng/suy yếu/Fear/cháy/Băng Lạnh, giữ wait và revive; vẫn lượt Trắng', () => {
    const s = world('k7/8/8/8/8/8/P7/4K3 w - - 0 1', 'cleanse', 'lava', [], {
      a2: { stun: 1, weak: 2, fear: 3, burn: 4, chill: 3, wait: 2, revive: 2 },
    });
    const r = ok(s, { card: 'cleanse', hand: 0, targets: ['a2'] });
    expect(at(r.state, 'a2')).toMatchObject({ stun: 0, weak: 0, fear: 0, burn: 0, chill: 0, wait: 2, revive: 2 });
    expect(r.state.turn).toBe('w');
  });
  it('chỉ nhắm quân mình có hiệu ứng, không nhắm quân trên Tường Băng', () => {
    const s = world('k7/8/8/8/8/8/PP6/4K3 w - - 0 1', 'cleanse', 'ice', [tile('wall', ['b2'], 3)], { a2: { chill: 3 }, b2: { stun: 1 } });
    expect(cardTargets(s, 'cleanse')).toEqual([['a2']]);
  });
});

describe('Phá Ô', () => {
  it('chỉ ô đó mất, ô khác còn; quân trên ô tường hết đóng băng; tile hết ô thì gỡ', () => {
    const s = world('k7/8/8/8/8/8/8/4K2R w - - 0 1', 'breakTile', 'ice', [tile('wall', ['h1', 'h2'], 3)]);
    expect(legalMoves(s).some((m) => nameOf(m.from) === 'h1')).toBe(false);
    const r = ok(s, { card: 'breakTile', hand: 0, targets: ['h1'] });
    // Lá tính nước: thời tiết chạy một nhịp nên left giảm 1.
    expect(r.state.weather!.tiles).toEqual([tile('wall', ['h2'], 2)]);
    expect(r.state.turn).toBe('b');
    const last = world(KINGS, 'breakTile', 'ice', [tile('wall', ['d4'], 3)]);
    expect(ok(last, { card: 'breakTile', hand: 0, targets: ['d4'] }).state.weather!.tiles).toEqual([]);
  });
  it('mở đường Xe chiếu Vua đối thủ: không có trong cardTargets', () => {
    const s = world('k7/8/8/8/8/8/8/R3K3 w - - 0 1', 'breakTile', 'ice', [tile('wall', ['a1'], 3), tile('chill', ['h8'], 3)]);
    // Xe a1 đang đóng băng; phá ô tường không tạo chiếu vì Xe tới a8 không bị cản... kiểm cả hai ô.
    expect(cardTargets(s, 'breakTile').map((t) => t[0])).toEqual(['h8']);
  });
});

describe('Dời Ô', () => {
  const s = world(KINGS, 'shiftTile', 'ice', [tile('wall', ['d4'], 3)]);
  it('cách 2 được, cách 3 không, ô có Vua không, left giữ nguyên (chỉ giảm nhịp thường)', () => {
    const to = cardTargets(s, 'shiftTile').map((t) => t[1]);
    expect(to).toContain('d6');
    expect(to).toContain('e5');
    expect(to).not.toContain('d7');
    expect(to).not.toContain('d4');
    const near = world(KINGS, 'shiftTile', 'ice', [tile('wall', ['c2'], 3)]);
    expect(cardTargets(near, 'shiftTile').map((t) => t[1])).not.toContain('e1');
    const r = ok(s, { card: 'shiftTile', hand: 0, targets: ['d4', 'd6'] });
    expect(r.state.weather!.tiles).toEqual([tile('wall', ['d6'], 2)]);
    expect(r.state.turn).toBe('b');
  });
  it('không dời sang ô đang thuộc tile cùng kỹ năng; không dời hố hay Đá', () => {
    const two = world(KINGS, 'shiftTile', 'ice', [tile('wall', ['d4', 'd5'], 3)]);
    expect(cardTargets(two, 'shiftTile').filter((t) => t[0] === 'd4').map((t) => t[1])).not.toContain('d5');
    const pit = world(KINGS, 'shiftTile', 'disaster', [tile('collapse', ['d4'], 3), tile('rock', ['f4'], 1)]);
    expect(cardTargets(pit, 'shiftTile')).toEqual([]);
  });
  it('tường dời vào ô có quân: quân đó bị đóng băng', () => {
    const r = world('k7/8/8/8/8/8/8/4K2R w - - 0 1', 'shiftTile', 'ice', [tile('wall', ['h3'], 3)]);
    expect(legalMoves(r).some((m) => nameOf(m.from) === 'h1')).toBe(true);
    const after = ok(r, { card: 'shiftTile', hand: 0, targets: ['h3', 'h1'] });
    const next = ok(after.state, { from: 'a8', to: 'a7' });
    expect(legalMoves(next.state).some((m) => nameOf(m.from) === 'h1')).toBe(false);
  });
});
