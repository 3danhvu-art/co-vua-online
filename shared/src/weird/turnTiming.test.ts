import { describe, expect, it } from 'vitest';
import { parseSquare, type WeirdState } from './board';
import { withCards, withHand } from './cards/test-utils';
import { playAction, type WeirdAction } from './game';
import { at, setup, withWeather } from './test-utils';
import { SKILL_INFO } from './weather/skills';

function play(state: WeirdState, action: WeirdAction) {
  const result = playAction(state, action);
  if (!result || result === 'forbidden') throw Error(JSON.stringify(action));
  return result.state;
}

const base = () => setup('7k/p7/8/8/8/8/P7/7K w - - 0 1');

describe('Thời hạn sau lượt kích hoạt', () => {
  it.each(['wall', 'chill', 'carpet', 'collapse', 'quake'] as const)('%s giữ nguyên số nước khi phát động', skill => {
    const { weather, duration } = SKILL_INFO[skill];
    const initial = withWeather(base(), { kind: weather, pending: { skill, at: 1, squares: [parseSquare('e5')!] } });
    const first = play(initial, { from: 'a2', to: 'a3' });
    expect(first.weather!.tiles[0].left).toBe(duration);
    const second = play(first, { from: 'a7', to: 'a6' });
    expect(second.weather!.tiles[0].left).toBe(duration - 1);
  });

  it('Đá Lửa trúng cả hai phe, mỗi bên chỉ giảm choáng sau lượt của mình', () => {
    const initial = withWeather(base(), { kind: 'lava', pending: { skill: 'rock', at: 1, squares: [8, 48] } });
    const hit = play(initial, { from: 'h1', to: 'g1' });
    for (const sq of ['a2', 'a7']) expect(at(hit, sq)).toMatchObject({ stun: 2, burn: 2 });
    const after = play(hit, { from: 'h8', to: 'g8' });
    expect(at(after, 'a2')?.stun).toBe(2);
    expect(at(after, 'a7')?.stun).toBe(1);
  });

  it('nước thêm của Xe cùng lượt, làm mới Băng Lạnh không dừng bộ đếm khác', () => {
    const pos = setup('4kr2/8/8/8/8/8/p7/4K2R w K - 0 1', { h1: ['castle'] }, { h1: { chill: 1, revive: 2 } });
    const s = withHand(withWeather(pos, { kind: 'ice', next: 50 }), 'w', ['cool']);
    const cast = play(s, { card: 'cool', targets: ['h1'], hand: 0 });
    const extra = play(cast, { from: 'e1', to: 'g1', via: 'forceCastle' });
    expect(extra.weather?.ply).toBe(0);
    expect(at(extra, 'f1')).toMatchObject({ chill: 3, revive: 2 });
    const after = play(extra, { from: 'f1', to: 'f3' });
    expect(after.weather?.ply).toBe(1);
    expect(at(after, 'f3')).toMatchObject({ chill: 3, revive: 1 });
    expect(at(after, 'f3')?.fresh).toBeUndefined();
  });

  it('Hạ Nhiệt vào đối thủ tính từ lượt đầu của đối thủ', () => {
    const s = withHand(base(), 'w', ['cool']);
    const cast = play(s, { card: 'cool', targets: ['a7'], hand: 0 });
    const black = play(cast, { from: 'a2', to: 'a3' });
    expect(at(black, 'a7')?.chill).toBe(3);
    expect(at(play(black, { from: 'a7', to: 'a6' }), 'a6')?.chill).toBe(2);
  });

  it('v2 giữ cách giảm sương theo nước, Băng Lạnh và dấu cũ', () => {
    const legacy = withCards(base(), cards => ({ ...cards, legacyTiming: true }));
    const fog = play(withHand(legacy, 'w', ['fog']), { card: 'fog', hand: 0 });
    expect(play(fog, { from: 'a7', to: 'a6' }).cards?.fog?.left).toBe(4);
    for (const card of ['cool', 'revive'] as const) {
      const cast = play(withHand(legacy, 'w', [card]), { card, hand: 0, targets: ['a2'] });
      const after = play(play(cast, { from: 'a2', to: 'a3' }), { from: 'a7', to: 'a6' });
      expect(at(after, 'a3')).toMatchObject(card === 'cool' ? { chill: 2 } : { revive: 1 });
    }
  });
});
