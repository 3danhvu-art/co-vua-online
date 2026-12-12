import { nextInt } from './rng';
import type { Weather, WeatherKind } from './types';

const KINDS: readonly WeatherKind[] = ['ice', 'lava', 'disaster'];

export function initWeather(seed: number): Weather {
  let rng = seed >>> 0;
  const [k, r1] = nextInt(rng, 0, 2);
  const [next, r2] = nextInt(r1, 14, 21);
  const [warn, r3] = nextInt(r2, 8, 10);
  rng = r3;
  return { kind: KINDS[k], rng, ply: 0, next, warn, plan: null, pending: null, tiles: [], burned: 0, fallen: 0, lost: null };
}
