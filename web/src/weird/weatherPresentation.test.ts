import { describe, expect, it } from 'vitest';
import { newWeirdGame, type Played, PRESETS, presetFor, type Weather } from 'shared';
import { forecastStage, skillTiles, weatherFeedbackOf } from './weatherPresentation';

const start = newWeirdGame({ w: presetFor('w', PRESETS[0]), b: presetFor('b', PRESETS[0]) }, { seed: 1 });
const base: Weather = {
  kind: 'lava', rng: 1, ply: 12, next: 16, warn: 8, plan: null, pending: null,
  tiles: [], burned: 0, fallen: 0, lost: null,
};
const after = (weather: Weather, events: Played['events'] = []) => ({ state: { ...start, weather }, events }) as Played;

describe('common weather presentation', () => {
  it('shows existing public predictions only, with three visual stages and no invented turns', () => {
    const rock = { skill: 'rock' as const, at: 16, squares: [27, 36] };
    expect(skillTiles({ ...base, plan: rock, pending: rock })[1]).toEqual({
      skill: 'rock', next: [{ at: 16, left: 4, squares: ['d4', 'e5'] }], active: 0,
    });
    expect(skillTiles({ ...base, plan: rock, ply: 16 })[1].next).toEqual([]);
    expect(skillTiles({ ...base, plan: rock, ply: 5 })[1].next).toEqual([]);
    expect([8, 4, 1].map(forecastStage)).toEqual(['early', 'near', 'imminent']);
  });
  it('groups actual activations; instant fire rock never receives an Active timer', () => {
    const state = { ...base, ply: 13, tiles: [{ skill: 'carpet' as const, left: 5, squares: [16, 17] }] };
    const events: Played['events'] = [
      { type: 'skill', skill: 'rock', squares: ['c4'] },
      { type: 'skill', skill: 'rock', squares: ['d4'] },
      { type: 'skill', skill: 'carpet', squares: ['a3', 'b3'] },
      { type: 'skill', skill: 'wall', squares: ['a3'] },
    ];
    expect(weatherFeedbackOf(base, [after(state, events)], 1, 0)?.activated).toEqual(['rock', 'carpet']);
    expect(skillTiles(state).map(x => x.active)).toEqual([5, 0]);
    expect(weatherFeedbackOf(base, [after(state)], 1, 0)).toBeNull();
  });
  it('labels natural final expiry, not a group that still has tiles or a tile removed early', () => {
    const previous = { ...base, tiles: [{ skill: 'carpet' as const, left: 1, squares: [8, 9] }] };
    expect(weatherFeedbackOf(previous, [after({ ...base, ply: 13 })], 4, 0)?.expired).toEqual(['carpet']);
    expect(weatherFeedbackOf(previous, [after(base)], 4, 0)).toBeNull();
    const single = { ...base, tiles: [{ skill: 'carpet' as const, left: 1, squares: [8] }] };
    const broken: Played['events'] = [{ type: 'card', card: 'breakTile', color: 'w', targets: ['a2'] }];
    expect(weatherFeedbackOf(single, [after({ ...base, ply: 13 }, broken)], 4, 0)).toBeNull();
    const longer = { ...previous, tiles: [{ skill: 'carpet' as const, left: 5, squares: [8, 9] }] };
    expect(weatherFeedbackOf(longer, [after({ ...base, ply: 13 })], 4, 0)).toBeNull();
    expect(weatherFeedbackOf(previous, [after({ ...previous, ply: 13 })], 4, 0)).toBeNull();
  });
});
