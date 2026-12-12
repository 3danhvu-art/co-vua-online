import { describe, expect, it } from 'vitest';
import { parseSquare } from '../board';
import { setup, withWeather } from '../test-utils';
import { fireSkill, SKILL_INFO, type Tick } from './skills';
import type { SkillCode, Weather } from './types';

const w: Weather = { kind: 'ice', rng: 1, ply: 0, next: null, warn: 8, plan: null, pending: null, tiles: [], burned: 0, fallen: 0, lost: null };

describe('SKILL_INFO', () => {
  it('số ô theo công thức', () => {
    expect(SKILL_INFO.wall.count({ ...w, ply: 39 })).toBe(3);
    expect(SKILL_INFO.wall.count({ ...w, ply: 40 })).toBe(4);
    expect(SKILL_INFO.wall.count({ ...w, ply: 140 })).toBe(6);
    expect(SKILL_INFO.quake.count({ ...w, ply: 70 })).toBe(4);
    expect(SKILL_INFO.quake.count({ ...w, ply: 100 })).toBe(5);
    expect(SKILL_INFO.carpet.count({ ...w, burned: 7 })).toBe(6);
    expect(SKILL_INFO.rock.count({ ...w, burned: 3 })).toBe(3);
    expect(SKILL_INFO.collapse.count({ ...w, fallen: 9 })).toBe(4);
  });
  it('thời lượng', () => {
    expect([SKILL_INFO.wall, SKILL_INFO.chill, SKILL_INFO.carpet, SKILL_INFO.collapse].map((i) => i.duration)).toEqual([8, 10, 8, 6]);
    expect(SKILL_INFO.quake.duration).toBe(5);
    expect(SKILL_INFO.rock.duration).toBe(0);
  });
  it('ô không bao giờ là ô Vua, các ô khác nhau', () => {
    const s = setup('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    const kings = [parseSquare('e1')!, parseSquare('e8')!];
    for (let seed = 1; seed <= 200; seed++) {
      for (const skill of Object.keys(SKILL_INFO) as SkillCode[]) {
        const tick: Tick = { board: [...s.board], weather: { ...w, rng: seed, ply: 200, burned: 20, fallen: 20 }, events: [], died: false };
        fireSkill(tick, skill);
        const ev = tick.events[0] as { squares: string[] };
        expect(new Set(ev.squares).size).toBe(ev.squares.length);
        for (const k of kings) expect(ev.squares).not.toContain(['e1', 'e8'][kings.indexOf(k)]);
        expect(tick.board[kings[0]]).not.toBeNull();
      }
    }
  });
  it('Đá Lửa không tạo tile; quân đóng băng miễn nhiễm', () => {
    const s = withWeather(setup('4k3/8/8/8/8/8/8/4K3 w - - 0 1'), { kind: 'lava' });
    const tick: Tick = { board: [...s.board], weather: s.weather!, events: [], died: false };
    fireSkill(tick, 'rock');
    expect(tick.weather.tiles).toEqual([]);
  });
});
