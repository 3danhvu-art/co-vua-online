import { describe, expect, it } from 'vitest';
import type { Color } from '../../rules';
import { parseSquare, type WeirdState } from '../board';
import { cardBlocked, playAction, type Played, type WeirdAction, weirdCheckHidden, weirdForbiddenReason } from '../game';
import { at, setup, withWeather } from '../test-utils';
import type { Tile, WeatherKind } from '../weather/types';
import { cardTargets } from './play';
import { withCards, withHand } from './test-utils';
import type { CardCode } from './types';

const sq = (name: string) => parseSquare(name)!;
const ok = (state: WeirdState, action: WeirdAction): Played => {
  const r = playAction(state, action);
  if (!r || r === 'forbidden') throw new Error(`không làm được: ${JSON.stringify(action)} → ${r}`);
  return r;
};
const tile = (skill: Tile['skill'], squares: string[], left: number): Tile => ({ skill, squares: squares.map(sq), left });
const weather = (state: WeirdState, kind: WeatherKind, tiles: Tile[]) => withWeather(state, { kind, next: 99, tiles });
const fogged = (state: WeirdState, color: Color = 'w', left = 6) => withCards(state, (c) => ({ ...c, fog: { color, left } }));
const hand = (state: WeirdState, cards: CardCode[]) => withHand(state, 'w', cards);

describe('Phán quyết U: lá chiếu Vua bị ẩn với người đánh', () => {
  // Xe Trắng e2 đứng trên Tường Băng (không chiếu); Phá Ô e2 thả Xe ra, chiếu Vua Đen e8.
  const fen = '4k3/p7/8/8/8/8/4R3/K7 w - - 0 1';
  it('Vua thấy được: mục tiêu bị loại như cũ', () => {
    const s = hand(weather(setup(fen), 'ice', [tile('wall', ['e2'], 3)]), ['breakTile']);
    expect(cardTargets(s, 'breakTile')).toEqual([]);
  });
  it('Vua trong sương của Đen: mục tiêu vẫn hiện (không dò được), đánh thì bị cấm, lá còn trên tay', () => {
    const s = hand(fogged(weather(setup(fen), 'ice', [tile('wall', ['e2'], 3)]), 'b'), ['breakTile']);
    expect(cardTargets(s, 'breakTile')).toEqual([['e2']]);
    expect(cardBlocked(s, 'breakTile')).toBeNull();
    const action = { card: 'breakTile' as const, hand: 0, targets: ['e2'] };
    expect(playAction(s, action)).toBe('forbidden');
    expect(weirdForbiddenReason(s, action)).toBe('controlled');
  });
});

describe('§3.4.1: lý do bị cấm', () => {
  it('Vua vào ô bị quân ẩn khống chế, ghim bởi quân ẩn: controlled', () => {
    const king = fogged(setup('8/8/4k3/8/3P4/8/8/7K b - - 0 1'));
    expect(playAction(king, { from: 'e6', to: 'e5' })).toBe('forbidden');
    expect(weirdForbiddenReason(king, { from: 'e6', to: 'e5' })).toBe('controlled');
    const pin = fogged(setup('4k3/4r3/8/8/8/8/4R3/7K b - - 0 1'));
    expect(weirdForbiddenReason(pin, { from: 'e7', to: 'a7' })).toBe('controlled');
  });
  it('hiệu ứng của quân bị ăn làm lộ Vua (Pawn Boom): effect', () => {
    const s = setup('7k/8/8/3p4/K1N1P2r/8/8/8 w - - 0 1', { d5: ['boom'] });
    expect(playAction(s, { from: 'e4', to: 'd5' })).toBe('forbidden');
    expect(weirdForbiddenReason(s, { from: 'e4', to: 'd5' })).toBe('effect');
  });
});

describe('Phán quyết V: Dời Ô vào ô thật có Vua (Vua bị ẩn)', () => {
  it('không có tác dụng nhưng lá vẫn tính là đã đánh', () => {
    const s = hand(fogged(weather(setup('8/p7/3k4/8/8/8/7P/4K3 w - - 0 1'), 'ice', [tile('wall', ['d4'], 3)]), 'b'), ['shiftTile']);
    expect(cardTargets(s, 'shiftTile')).toContainEqual(['d4', 'd6']);
    const r = ok(s, { card: 'shiftTile', hand: 0, targets: ['d4', 'd6'] });
    expect(r.state.weather!.tiles.map((t) => t.squares)).toEqual([[sq('d4')]]);
    expect(r.state.cards!.w.played).toBe(s.cards!.w.played + 1);
    expect(r.state.cards!.w.hand).not.toContain('shiftTile');
    expect(r.state.turn).toBe('b');
    expect(at(r.state, 'd6')).toMatchObject({ type: 'k', color: 'b' });
  });
});

describe('§2.4: Lộ Diện không nhắm quân trên Tường Băng', () => {
  it('quân Đen trên tường bị loại', () => {
    const s = hand(weather(setup('kb6/p7/8/8/8/8/P7/4K3 w - - 0 1'), 'ice', [tile('wall', ['b8'], 3)]), ['expose']);
    const targets = cardTargets(s, 'expose');
    expect(targets.length).toBeGreaterThan(0);
    expect(targets.flat()).not.toContain('b8');
  });
});

describe('Jump qua bóng giả', () => {
  it('đích trống cả trong góc nhìn lẫn thật: đi thật, không bị cấm, bóng giả còn nguyên', () => {
    const s = withHand(withHand(setup('k7/7p/8/8/8/r7/7P/1N2K3 w - - 0 1', { a3: ['jump'] }), 'w', ['reinforce']), 'b', []);
    const placed = ok(s, { card: 'reinforce', hand: 0, targets: ['a1'], piece: 'n' });
    const ghosted = ok(placed.state, { ghost: { from: 'b1', to: 'c3' } });
    // Đen thấy Mã ở c3: Xe a3 nhảy qua c3 tới d3 (trống thật).
    const r = playAction(ghosted.state, { from: 'a3', to: 'd3', via: 'jump' });
    if (!r || r === 'forbidden') throw new Error(`jump: ${r}`);
    expect(at(r.state, 'd3')).toMatchObject({ id: 'a3', type: 'r' });
    expect(at(r.state, 'b1')).toMatchObject({ id: 'b1', type: 'n' });
    expect(r.state.cards!.ghost!.at).toEqual({ b1: sq('c3') });
    expect(r.state.turn).toBe('w');
  });
});

describe('chiếu Vua bị ẩn với viewer', () => {
  it('Vua Đen trong sương bị chiếu: ẩn với Trắng, không ẩn với Đen; Vua thấy được thì không ẩn', () => {
    const s = fogged(setup('4k3/p7/8/8/8/8/8/K3R3 b - - 0 1'), 'b');
    expect(weirdCheckHidden(s, 'w')).toBe(true);
    expect(weirdCheckHidden(s, 'b')).toBe(false);
    expect(weirdCheckHidden(withCards(setup('4k3/p7/8/8/8/8/8/K3R3 b - - 0 1')), 'w')).toBe(false);
  });
});
