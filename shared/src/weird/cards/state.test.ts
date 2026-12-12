import { describe, expect, it } from 'vitest';
import type { WeirdState } from '../board';
import { newWeirdGame, playWeird, type Played, withSeen } from '../game';
import { PRESETS, presetFor } from '../loadout';
import { setup, withWeather } from '../test-utils';
import { DECK_PRESETS } from './catalog';
import { applySwap, bonusDraw, drawInto, gainEnergy, initCards, plyOf, refillFromQueue } from './state';
import type { CardSide, Cards } from './types';

const D = DECK_PRESETS[0].deck;
const LOADOUTS = { w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) };

const play = (...args: Parameters<typeof playWeird>) => {
  const r = playWeird(...args);
  if (!r || r === 'forbidden') throw new Error(`không đi được: ${JSON.stringify(args[1])} → ${r}`);
  return r as Played;
};

/** Gắn bài vào thế cờ test rồi tính lại khoá thế cờ. */
function withCards(state: WeirdState, patch: (c: Cards) => Cards = (c) => c): WeirdState {
  const { seen: _seen, ...rest } = state;
  return withSeen({ ...rest, cards: patch(initCards({ w: D, b: D }, 7)) });
}

describe('trạng thái bài', () => {
  it('đầu trận mỗi bên 3 lá, bộ còn 17, cùng hạt giống cho cùng tay bài', () => {
    const a = newWeirdGame(LOADOUTS, { seed: 7, decks: { w: D, b: D } });
    expect(a.cards!.w.hand).toHaveLength(3);
    expect(a.cards!.w.deck).toHaveLength(17);
    expect(a.cards!.b.hand).toHaveLength(3);
    expect(a.cards!.b.deck).toHaveLength(17);
    expect(a.cards!.bonusAt).toBe(100);
    expect(a.cards!.turnCard).toBe(false);
    expect(newWeirdGame(LOADOUTS, { seed: 7, decks: { w: D, b: D } }).cards).toEqual(a.cards);
    // Hạt giống khác thì xáo khác (ít nhất ở một bên).
    const other = newWeirdGame(LOADOUTS, { seed: 8, decks: { w: D, b: D } }).cards!;
    expect([...other.w.hand, ...other.w.deck, '|', ...other.b.hand, ...other.b.deck])
      .not.toEqual([...a.cards!.w.hand, ...a.cards!.w.deck, '|', ...a.cards!.b.hand, ...a.cards!.b.deck]);
  });

  it('có bộ bài mà không có hạt giống thì ném lỗi', () => {
    expect(() => newWeirdGame(LOADOUTS, { decks: { w: D, b: D } })).toThrow();
  });

  it('ăn Mã = 1,5 điểm, ăn tiếp Tốt + Tốt... đủ 3 điểm thì rút 1 lá, điểm thừa giữ lại', () => {
    let c = initCards({ w: D, b: D }, 7);
    c = gainEnergy(c, 'w', 3); expect(c.w.hand).toHaveLength(3); expect(c.w.energy).toBe(3);
    c = gainEnergy(c, 'w', 4); expect(c.w.hand).toHaveLength(4); expect(c.w.energy).toBe(1);
    expect(c.w.deck).toHaveLength(16);
    expect(c.b.hand).toHaveLength(3);
  });

  it('ăn Xe = 2 lá cùng lúc', () => {
    expect(gainEnergy(initCards({ w: D, b: D }, 7), 'w', 12).w.hand).toHaveLength(5);
  });

  it('tay đủ 5: lá mới vào hàng chờ; bộ còn 1 lá mà được 2 lá thì chỉ 1 vào chờ', () => {
    const side = { deck: ['stun'], hand: ['cool', 'cool', 'cool', 'fog', 'fog'], queue: [], played: 0, energy: 0 } as CardSide;
    const next = drawInto(side, 2);
    expect(next.queue).toEqual(['stun']); expect(next.deck).toEqual([]); expect(next.hand).toHaveLength(5);
  });

  it('tay 5 + ăn Xe khi bộ còn 1 lá: 1 lá vào chờ, bộ về 0, năng lượng dư 0', () => {
    let c = initCards({ w: D, b: D }, 7);
    c = { ...c, w: { ...c.w, deck: ['stun'], hand: ['cool', 'cool', 'cool', 'fog', 'fog'] } };
    c = gainEnergy(c, 'w', 12);
    expect(c.w.queue).toEqual(['stun']);
    expect(c.w.deck).toEqual([]);
    expect(c.w.hand).toHaveLength(5);
    expect(c.w.energy).toBe(0);
  });

  it('hàng chờ vào tay khi tay dưới 5, cũ nhất trước', () => {
    const side = { deck: [], hand: ['cool', 'cool', 'cool'], queue: ['stun', 'fog', 'ghost'], played: 0, energy: 0 } as CardSide;
    const next = refillFromQueue(side);
    expect(next.hand).toEqual(['cool', 'cool', 'cool', 'stun', 'fog']);
    expect(next.queue).toEqual(['ghost']);
  });

  it('đổi bài: bỏ lá ở vị trí 1, lá chờ vào tay; drop bỏ lá chờ; không đổi lượt', () => {
    const s = withCards(newWeirdGame(LOADOUTS, { seed: 7 }), (c) => ({
      ...c,
      turnCard: true,
      w: { ...c.w, hand: ['cool', 'shorten', 'weaken', 'cleanse', 'fog'], queue: ['stun', 'ghost'], played: 2 },
    }));
    const swapped = applySwap(s, { swap: 1 })!;
    expect(swapped.cards!.w.hand).toEqual(['cool', 'weaken', 'cleanse', 'fog', 'stun']);
    expect(swapped.cards!.w.queue).toEqual(['ghost']);
    expect(swapped.turn).toBe('w');
    expect(swapped.cards!.w.played).toBe(2);
    expect(swapped.cards!.turnCard).toBe(true);
    expect(swapped.seen).toHaveLength(s.seen.length);

    const dropped = applySwap(swapped, { swap: 'drop' })!;
    expect(dropped.cards!.w.hand).toEqual(swapped.cards!.w.hand);
    expect(dropped.cards!.w.queue).toEqual([]);
    expect(dropped.turn).toBe('w');

    // Hết lá chờ, hoặc sai vị trí: null.
    expect(applySwap(dropped, { swap: 'drop' })).toBeNull();
    expect(applySwap(dropped, { swap: 0 })).toBeNull();
    expect(applySwap(swapped, { swap: 5 })).toBeNull();
    expect(applySwap(swapped, { swap: -1 })).toBeNull();
    expect(applySwap(swapped, { swap: 1.5 })).toBeNull();
    expect(applySwap(newWeirdGame(LOADOUTS, { seed: 7 }), { swap: 'drop' })).toBeNull();
  });

  it('plyOf: dùng weather.ply nếu có, nếu không thì tính từ fullmove và lượt', () => {
    expect(plyOf(setup('7k/8/8/8/8/8/8/K7 w - - 0 1'))).toBe(0);
    expect(plyOf(setup('7k/8/8/8/8/8/8/K7 b - - 0 1'))).toBe(1);
    expect(plyOf(setup('7k/8/8/8/8/8/8/K7 w - - 0 51'))).toBe(100);
    expect(plyOf(withWeather(setup('7k/8/8/8/8/8/8/K7 w - - 0 1'), { kind: 'ice', ply: 37 }))).toBe(37);
  });

  it('nước 100, 120: mỗi bên thêm 1 lá', () => {
    const base = withCards(withWeather(newWeirdGame(LOADOUTS), { kind: 'ice', ply: 99 }));
    expect(bonusDraw(base)).toBe(base);
    const at100 = withCards(withWeather(newWeirdGame(LOADOUTS), { kind: 'ice', ply: 100 }));
    const after = bonusDraw(at100);
    expect(after.cards!.w.hand).toHaveLength(4);
    expect(after.cards!.b.hand).toHaveLength(4);
    expect(after.cards!.bonusAt).toBe(120);
    const at120 = bonusDraw({ ...after, weather: { ...after.weather!, ply: 120 } });
    expect(at120.cards!.w.hand).toHaveLength(5);
    expect(at120.cards!.bonusAt).toBe(140);
  });

  it('mốc nước 100 chạy trong advanceWeird khi lượt đổi', () => {
    // Không thời tiết: ply = (fullmove-1)*2 + (đen?1:0). Trắng đi ở nước 50 → ply 99 → sau nước của Đen ply 100.
    const s = withCards(setup('7k/7p/8/8/8/8/8/K7 b - - 0 50'));
    expect(plyOf(s)).toBe(99);
    const r = play(s, { from: 'h8', to: 'g8' });
    expect(plyOf(r.state)).toBe(100);
    expect(r.state.cards!.w.hand).toHaveLength(4);
    expect(r.state.cards!.b.hand).toHaveLength(4);
    expect(r.state.cards!.bonusAt).toBe(120);
  });

  it('đổi lượt thì turnCard về false', () => {
    const s = withCards(setup('7k/7p/8/8/8/8/8/K7 w - - 0 1'), (c) => ({ ...c, turnCard: true }));
    expect(play(s, { from: 'a1', to: 'a2' }).state.cards!.turnCard).toBe(false);
  });

  it('ăn trực tiếp cộng năng lượng cho bên vừa đi theo loại quân bị ăn', () => {
    const s = withCards(setup('7k/8/8/3r4/8/8/8/3QK3 w - - 0 1'));
    const r = play(s, { from: 'd1', to: 'd5' });
    // Xe = 12 nửa điểm = 2 lá.
    expect(r.state.cards!.w.hand).toHaveLength(5);
    expect(r.state.cards!.w.energy).toBe(0);
    expect(r.state.cards!.b.hand).toHaveLength(3);
    expect(r.state.cards!.b.energy).toBe(0);
  });

  it('ăn Zombie không có năng lượng', () => {
    const s = withCards(setup('7k/8/8/3p4/8/8/8/3QK3 w - - 0 1', {}, { d5: { type: 'z' } }));
    const r = play(s, { from: 'd1', to: 'd5' });
    expect(r.state.cards!.w.energy).toBe(0);
    expect(r.state.cards!.w.hand).toHaveLength(3);
  });

  it('chỉ ăn trực tiếp mới cộng năng lượng: Pawn Boom loại quân không cộng', () => {
    const s = withCards(setup('7k/8/8/3p4/2N1P3/8/8/3QK3 w - - 0 1', { d5: ['boom'] }));
    const r = play(s, { from: 'd1', to: 'd5' });
    // Boom loại Mã c4 và Tốt e4 của Trắng: Đen không được gì; Trắng chỉ được Tốt d5.
    expect(r.events).toContainEqual({ type: 'boom', piece: 'd5', removed: ['c4', 'e4'] });
    expect(r.state.cards!.w.energy).toBe(2);
    expect(r.state.cards!.b.energy).toBe(0);
    expect(r.state.cards!.b.hand).toHaveLength(3);
  });

  it('khoá thế cờ có phần bài: cùng bàn cờ khác tay bài thì khác khoá', () => {
    const a = withCards(setup('7k/8/8/8/8/8/8/K7 w - - 0 1'));
    const b = withCards(setup('7k/8/8/8/8/8/8/K7 w - - 0 1'), (c) => ({ ...c, w: { ...c.w, energy: 1 } }));
    const none = setup('7k/8/8/8/8/8/8/K7 w - - 0 1');
    expect(a.seen.at(-1)).not.toBe(b.seen.at(-1));
    expect(a.seen.at(-1)).not.toBe(none.seen.at(-1));
  });

  it('ván không có bộ bài: cards = null và nước đi như cũ', () => {
    const s = newWeirdGame(LOADOUTS, { seed: 7 });
    expect(s.cards).toBeNull();
    const r = play(s, { from: 'e2', to: 'e4' });
    expect(r.state.cards).toBeNull();
  });
});
