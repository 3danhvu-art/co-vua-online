import { describe, expect, it } from 'vitest';
import { mirrorLoadout, newWeirdGame, playAction, type Loadout, type WeirdAction } from 'shared';
import { isPlayable } from './gameView';

const white: Loadout = { a2: ['rebound'], b2: ['rest'], c2: ['swap'], f2: ['bless'], b1: ['scout'], g1: ['gambler'], d1: ['shield'], a1: ['castle'] };
const black = mirrorLoadout(white);

describe('isPlayable với ruleset 4', () => {
  // Ban Phước là hành động chỉ có ở luật 4: phát lại thiếu ruleset sẽ bác nó.
  const seed = 7;
  const moves: WeirdAction[] = [{ bless: 'f2' }];
  it('hành động mẫu hợp lệ ở ván luật 4', () => {
    const r = playAction(newWeirdGame({ w: white, b: black }, { ruleset: 4, seed }), moves[0]);
    expect(r && r !== 'forbidden').toBeTruthy();
  });

  it('nhận bản lưu luật 4', () => {
    expect(isPlayable({ ruleset: 4, white, black, seed, moves })).toBe(true);
  });

  it('bản lưu thiếu ruleset thì kỹ năng luật 4 không hợp lệ', () => {
    expect(isPlayable({ white, black, seed, moves })).toBe(false);
  });

  it('ruleset lạ thì không nhận', () => {
    expect(isPlayable({ ruleset: 5 as unknown as 4, white, black, seed, moves: [] })).toBe(false);
  });
});
