import { describe, expect, it } from 'vitest';
import type { SkillCode } from 'shared';
import { WEIRD_SFX_NAMES } from '../audio/themes';
import { ONE_SHOT_NAMES } from '../vfx';
import { shotTiming, turnSounds } from './weirdSfx';

describe('Weird SFX', () => {
  it('maps the complete audition to the live effects without a second burnout sound', () => {
    const fromShots = ONE_SHOT_NAMES.filter((name) => name !== 'ability.break.recoil').flatMap((name) => shotTiming(name).sound ?? []);
    const weather: SkillCode[] = ['wall', 'chill', 'carpet', 'quake', 'collapse', 'rock'];
    const fromWeather = turnSounds(weather.map((skill) => ({ type: 'skill', skill, squares: ['a1', 'a2'] })), false);
    const skippedTurn = [{ type: 'pass', piece: 'e1' }] as const;
    expect([...fromShots, ...fromWeather, ...turnSounds(skippedTurn, true), ...turnSounds(skippedTurn, false)].sort())
      .toEqual([...WEIRD_SFX_NAMES].sort());
    expect(shotTiming('status.burnout').sound).toBeUndefined();
    expect(shotTiming('ability.break.recoil')).toEqual(shotTiming('ability.break'));
  });

  it('keeps each audio impact on its live animation frame', () => {
    for (const { shot, anchor, frame } of [
      { shot: 'ability.shield', anchor: 160, frame: 2 },
      { shot: 'ability.break', anchor: 551, frame: 5 },
      { shot: 'ability.bash', anchor: 261, frame: 0 },
      { shot: 'ability.boom', anchor: 505, frame: 3 },
      { shot: 'weather.rock', anchor: 560, frame: 6 },
    ]) {
      const timing = shotTiming(shot);
      expect(timing.audioDelay).toBeGreaterThanOrEqual(0);
      expect(timing.audioDelay! + anchor).toBeCloseTo(timing.visualDelay + frame * 1000 / 12);
    }
  });

  it('queues one activation sound for multiple tiles and distinguishes the two pass cases', () => {
    expect(turnSounds([
      { type: 'skill', skill: 'wall', squares: ['a1', 'a2', 'a3'] },
      { type: 'skill', skill: 'wall', squares: ['b2'] },
      { type: 'pass', piece: 'e1' },
    ], false)).toEqual(['weird-wall', 'weird-pass-stunned']);
    expect(turnSounds([{ type: 'pass', piece: 'a1' }], true)).toEqual(['weird-pass-extra']);
  });
});
