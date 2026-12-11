import { describe, expect, it } from 'vitest';
import { parseSquare, type WeirdState } from '../board';
import { playWeird, type Played, weirdInCheck, weirdTargets } from '../game';
import { at, setup, withWeather } from '../test-utils';
import { envOf, limitOf } from './env';
import { NO_ENV } from './types';

const sq = (name: string) => parseSquare(name)!;
const targets = (s: WeirdState, from: string) => weirdTargets(s, from).map((t) => t.to);

describe('envOf / limitOf', () => {
  it('không có thời tiết → NO_ENV', () => {
    expect(envOf({ weather: null })).toBe(NO_ENV);
  });
  it('limitOf lấy min', () => {
    const s = setup('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', {}, { a1: { fear: 1 } });
    expect(limitOf(at(s, 'a1')!, sq('a1'), NO_ENV)).toBe(5);
    expect(limitOf(at(s, 'a1')!, sq('a1'), { walls: new Set(), chill: new Set([sq('a1')]) })).toBe(2);
  });
});

describe('giới hạn thời tiết', () => {
  it('Tường Băng chặn đường trượt và đường chiếu', () => {
    const s = withWeather(setup('4k3/8/8/8/8/8/8/R3K3 w - - 0 1'), { kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('a5')], left: 6 }] });
    expect(targets(s, 'a1')).not.toContain('a5');
    expect(targets(s, 'a1')).not.toContain('a6');
    expect(targets(s, 'a1')).toContain('a4');
  });
  it('quân đóng băng không đi, không chiếu, không bị ăn', () => {
    const s = withWeather(setup('4k3/8/8/8/8/8/8/4RK2 b - - 0 1'), { kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('e1')], left: 6 }] });
    expect(weirdInCheck(s)).toBe(false);
    const w = withWeather(setup('4k3/8/8/8/8/8/8/6Kr w - - 0 1'), { kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('h1')], left: 6 }] });
    expect(weirdInCheck(w)).toBe(false);
    expect(targets(w, 'g1')).not.toContain('h1');
  });
  it('Mã nhảy qua tường; nhập thành không qua tường', () => {
    const s = withWeather(setup('4k3/8/8/8/8/8/3PPP2/R3K1NR w KQ - 0 1'), { kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('f2'), sq('b1')], left: 6 }] });
    expect(targets(s, 'g1')).toContain('f3');
    expect(targets(s, 'e1')).not.toContain('c1');
  });
  it('Băng Lạnh: tầm 2 theo khoảng cách vua, Mã và Tốt đi 2 vẫn được', () => {
    const s = withWeather(setup('4k3/8/8/8/8/8/P7/Q3K1N1 w - - 0 1'), { kind: 'ice', tiles: [{ skill: 'chill', squares: [sq('a1'), sq('g1'), sq('a2')], left: 6 }] });
    expect(targets(s, 'a1').sort()).toEqual(['b1', 'b2', 'c1', 'c3']);
    expect(targets(s, 'g1')).toContain('f3');
    expect(targets(s, 'a2')).toContain('a4');
  });
  it('Suy yếu: tầm 1, Mã không đi, Tốt không đi 2', () => {
    const s = withWeather(setup('4k3/8/8/8/8/8/P7/R3K1N1 w - - 0 1', {}, { a1: { weak: 1 }, g1: { weak: 1 }, a2: { weak: 1 } }), { kind: 'disaster' });
    expect(targets(s, 'a1')).toEqual(['b1']);
    expect(targets(s, 'g1')).toEqual([]);
    expect(targets(s, 'a2')).toEqual(['a3']);
  });
  it('Choáng: không đi nhưng vẫn chiếu', () => {
    const s = setup('4k3/8/8/8/8/8/8/4R1K1 b - - 0 1', {}, { e1: { stun: 1 } });
    expect(weirdInCheck(s)).toBe(true);
    const w = setup('4k3/8/8/8/8/8/8/4R1K1 w - - 0 1', {}, { e1: { stun: 1 } });
    expect(targets(w, 'e1')).toEqual([]);
  });
  it('Boom không nổ trúng quân đóng băng', () => {
    const s = withWeather(setup('7k/8/8/3p4/2P1N3/8/8/3Q3K w - - 0 1', { d5: ['boom'] }), { kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('e4')], left: 6 }] });
    const r = playWeird(s, { from: 'd1', to: 'd5' }) as Played;
    expect(at(r.state, 'c4')).toBeNull();
    expect(at(r.state, 'e4')?.type).toBe('n');
  });
  it('Bash không đẩy vào ô tường', () => {
    const s = withWeather(setup('7k/8/8/8/3p4/3P4/8/R6K w - - 0 1', { d3: ['bash'], a1: ['jump'] }), { kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('d5'), sq('c1')], left: 6 }] });
    expect(targets(s, 'd3')).not.toContain('d4');
  });
  it('Jump vượt qua tường nhưng không đáp xuống tường', () => {
    const s = withWeather(setup('7k/8/8/8/8/P7/8/R6K w - - 0 1', { a1: ['jump'] }), { kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('a5')], left: 6 }] });
    expect(targets(s, 'a1')).toContain('a6');
    expect(targets(s, 'a1')).not.toContain('a5');
  });
  it('Confident không buff quân đóng băng', () => {
    const s = withWeather(setup('7k/8/8/3p4/2P1P3/8/8/3Q3K w - - 0 1', { d1: ['confident'] }), { kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('c4')], left: 6 }] });
    const r = playWeird(s, { from: 'd1', to: 'd5' }) as Played;
    expect(at(r.state, 'e4')!.boost).toBe(3);
    expect(at(r.state, 'c4')!.boost).toBe(0);
  });
  it('Zombie không hiện lại trên ô tường', () => {
    const s = withWeather(setup('7k/8/8/3p4/8/8/Q7/7K w - - 0 1', { d5: ['zombie'] }), { kind: 'ice', tiles: [{ skill: 'wall', squares: [sq('d4')], left: 6 }] });
    const r = playWeird(s, { from: 'a2', to: 'd5' }) as Played;
    expect(at(r.state, 'd4')).toBeNull();
    expect(r.state.board.some((p) => p?.type === 'z')).toBe(true);
  });
});
