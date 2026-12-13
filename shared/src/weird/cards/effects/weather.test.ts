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
  it('cháy 3 → 1, không tính nước; không nhắm quân không cháy, quân địch, quân trên Tường Băng', () => {
    const s = world('k7/8/8/8/8/8/PP6/4K2r w - - 0 1', 'cool', 'lava', [], { a2: { burn: 3 }, b2: { burn: 1 }, h1: { burn: 2 } });
    expect(cardTargets(s, 'cool').map((t) => t[0]).sort()).toEqual(['a2', 'b2']);
    const r = ok(s, { card: 'cool', hand: 0, targets: ['a2'] });
    expect(at(r.state, 'a2')!.burn).toBe(1);
    expect(r.state.turn).toBe('w');
    const walled = world('k7/8/8/8/8/8/PP6/4K3 w - - 0 1', 'cool', 'ice', [tile('wall', ['a2'], 3)], { a2: { burn: 3 }, b2: { burn: 1 } });
    expect(cardTargets(walled, 'cool')).toEqual([['b2']]);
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
  it('xoá choáng/suy yếu/Fear/cháy, giữ wait; vẫn lượt Trắng', () => {
    const s = world('k7/8/8/8/8/8/P7/4K3 w - - 0 1', 'cleanse', 'lava', [], { a2: { stun: 1, weak: 2, fear: 3, burn: 4, wait: 2 } });
    const r = ok(s, { card: 'cleanse', hand: 0, targets: ['a2'] });
    expect(at(r.state, 'a2')).toMatchObject({ stun: 0, weak: 0, fear: 0, burn: 0, wait: 2 });
    expect(r.state.turn).toBe('w');
  });
  it('chỉ nhắm quân mình có hiệu ứng, không nhắm quân trên Tường Băng', () => {
    const s = world('k7/8/8/8/8/8/PP6/4K3 w - - 0 1', 'cleanse', 'ice', [tile('wall', ['b2'], 3)], { a2: { weak: 1 }, b2: { stun: 1 } });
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
