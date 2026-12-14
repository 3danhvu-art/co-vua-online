import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parseSquare } from '../../../src/weird/board';
import { toMoveInput } from '../../../src/weird/engine';
import { newWeirdGame, playWeird, viewMoves, weirdStatus, type MoveInput } from '../../../src/weird/game';
import { initWeather } from '../../../src/weird/weather';
import { nextInt } from '../../../src/weird/weather/rng';
import { equipment, type Game } from '../games';

export type Group = 'control' | 'mobility' | 'boom' | 'early';
export type Pair = {
  pair: number; seed: number; group: Group; climate: Game['climate']; split: 'train' | 'validation' | 'test';
  a: number; b: number; opening: MoveInput[];
};

function openingFor(a: number, b: number, seed: number, central: boolean) {
  const opening: MoveInput[] = [];
  let state = newWeirdGame(equipment(a, b), { seed });
  let rng = (seed ^ 0xa59c3167) >>> 0;
  for (let ply = 0; ply < 4; ply++) {
    const candidates = viewMoves(state).map(toMoveInput).filter(m =>
      (m.via === 'normal' || m.via === 'double') && !state.board[parseSquare(m.to)!]);
    if (!candidates.length) return null;
    const [index, next] = nextInt(rng, 0, candidates.length - 1);
    rng = next;
    const move = central && ply < 2 ? candidates.find(m => m.to === (ply === 0 ? 'e4' : 'e5')) : candidates[index];
    assert(move);
    const played = playWeird(state, move);
    if (!played || played === 'forbidden' || weirdStatus(played.state).over) return null;
    state = played.state;
    opening.push(move);
  }
  return opening;
}

export function schedule(pilotFile: string) {
  const previous = gunzipSync(readFileSync(pilotFile)).toString().trim().split('\n').map(l => JSON.parse(l) as Game);
  const key = (moves: MoveInput[]) => moves.slice(0, 4).map(m => m.from + m.to).join(' ');
  const openings = new Set(previous.map(g => key(g.moves)));
  const pairs: Pair[] = [];
  const groups: Group[] = ['control', 'boom', 'control', 'early', 'mobility'];
  const presetPairs = [[0,1], [0,2], [1,2]];
  for (let pair = 0; pair < 1000; pair++) {
    const group = groups[pair % 5];
    const climate = (['ice', 'lava', 'disaster'] as const)[pair % 3];
    const batch = Math.floor(pair / 5);
    const split = batch < 120 ? 'train' : batch < 160 ? 'validation' : 'test';
    const [a,b] = group === 'mobility' ? [3,4] : group === 'boom' ? [1,2]
      : presetPairs[(Math.floor(batch / 3) + pair % 5) % 3];
    const start = 1000000 + 1000 * pair;
    for (let seed = start; seed < start + 1000; seed++) {
      const weather = initWeather(seed);
      if (weather.kind !== climate || (group === 'early' && weather.next! > 15)) continue;
      const opening = openingFor(a, b, seed, group === 'boom');
      if (!opening || openings.has(key(opening))) continue;
      pairs.push({ pair, group, seed, split, a, b, climate, opening });
      openings.add(key(opening));
      break;
    }
    assert.equal(pairs.length, pair + 1);
  }
  return pairs;
}
