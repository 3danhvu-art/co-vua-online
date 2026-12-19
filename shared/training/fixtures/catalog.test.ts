import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEGACY_ABILITY_CODES } from '../../src/weird/catalog';
import { abilityCases } from './ability-v2';

const weather = JSON.parse(readFileSync(new URL('./weather-v2.json', import.meta.url), 'utf8')) as {
  status: string;
  effects: { id: string; weather: string; initialTiles: number; durationPlies: number; scale: { maximumTiles: number } }[];
  cases: { id: string; effects: string[]; ability?: string[] }[];
};

describe('Weird training catalog', () => {
  it('includes every Ability V2 mechanic in executable fixtures', () => {
    expect(abilityCases.map((test) => test.ability).sort()).toEqual([...LEGACY_ABILITY_CODES].sort());
  });

  it('separates weather specifications from replay-verified data', () => {
    expect(weather.status).toBe('specified-not-replayed');
    expect(new Set(weather.effects.map(({ weather }) => weather)).size).toBe(3);
    expect(weather.effects).toHaveLength(6);
    for (const effect of weather.effects) {
      expect(effect.initialTiles).toBeLessThanOrEqual(effect.scale.maximumTiles);
      expect(effect.durationPlies).toBeGreaterThanOrEqual(0);
      expect(weather.cases.some((test) => test.effects.includes(effect.id))).toBe(true);
    }
    expect(new Set(weather.cases.map(({ id }) => id)).size).toBe(weather.cases.length);
    for (const test of weather.cases) {
      expect(test.effects.every((id) => weather.effects.some((effect) => effect.id === id))).toBe(true);
      expect((test.ability ?? []).every((id) => LEGACY_ABILITY_CODES.some((ability) => ability === id))).toBe(true);
    }
  });
});
