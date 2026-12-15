import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { parseSquare } from '../../src/weird/board';
import { analyseWeird, toMoveInput } from '../../src/weird/engine';
import { newWeirdGame, playWeird, replayWeird, viewMoves, weirdStatus, type MoveInput } from '../../src/weird/game';
import { loadoutErrors, presetFor } from '../../src/weird/loadout';
import { kits } from './kits';
import { initWeather } from '../../src/weird/weather';
import { nextInt } from '../../src/weird/weather/rng';

const climates = ['ice', 'lava', 'disaster'] as const;
const pairs = [[0, 1], [0, 2], [1, 2]];
const repeats = 20;
export const standardPairs = climates.length * pairs.length * repeats;
export const pairCount = standardPairs + 36;
const cap = 192;

export function plan(i: number) {
  assert(Number.isInteger(i) && i >= 0 && i < pairCount);
  const climate = climates[i % climates.length];
  const challenge = i >= standardPairs;
  const [a, b] = challenge ? [3, 4] : pairs[Math.floor(i / climates.length) % pairs.length];
  const repeat = Math.floor(i / (pairs.length * climates.length));
  const split = challenge ? 'challenge' : repeat < 12 ? 'train' : repeat < 16 ? 'validation' : 'test';
  let seed = 10000 + 1000 * i;
  while (initWeather(seed).kind !== climate) seed++;
  assert(seed < 11000 + 1000 * i);
  return { climate, a, b, seed, split };
}

export function equipment(w: number, b: number) {
  const loadouts = { w: presetFor('w', kits[w]), b: presetFor('b', kits[b]) };
  for (const side of ['w', 'b'] as const) assert.deepEqual(loadoutErrors(side, loadouts[side]), []);
  return loadouts;
}

// Giữ định dạng băm của kho tự đấu không thẻ trước v2, gồm cả khóa lặp trong seen.
export function digest(value: unknown) {
  const legacy = value && typeof value === 'object' && 'cards' in value && value.cards === null && 'board' in value;
  const serialized = legacy ? JSON.stringify(value, (key, field) => {
    if ((key === 'chill' || key === 'revive') && field === 0) return undefined;
    if (key === 'seen') return field.map((entry: string) => entry.replace(
      /(\d+\.\d+\.\d+\.\d+\.\d+\.\d+)\.0\.0(?=,| )/g, '$1'));
    return field;
  }) : JSON.stringify(value);
  return createHash('sha256').update(serialized).digest('hex');
}

export function generate(i: number, swap: boolean) {
  return playPairSide(i, swap, plan(i));
}

export function playPairSide(i: number, swap: boolean, config: ReturnType<typeof plan>, opening?: MoveInput[]) {
  const { climate, a, b, seed, split } = config;
  const white = swap ? b : a, black = swap ? a : b;
  const loadouts = equipment(white, black);
  let state = newWeirdGame(loadouts, { seed });
  let rng = (seed ^ 0xa59c3167) >>> 0;
  const moves: MoveInput[] = [];
  const fallback: number[] = [], rejected: number[] = [];
  while (moves.length < cap && !weirdStatus(state).over) {
    const ply = moves.length;
    const choices = viewMoves(state).map(toMoveInput);
    let input: MoveInput | null;
    if (opening && ply < opening.length) {
      input = opening[ply];
    } else if (ply < 4) {
      // Cùng khai cuộc ngẫu nhiên ở cả hai ván, không chọn nước đặc biệt hay bắt quân.
      const quiet = choices.filter(m => m.via === 'normal' || m.via === 'double')
        .filter(m => !state.board[parseSquare(m.to)!]);
      const [idx, next] = nextInt(rng, 0, quiet.length - 1);
      rng = next;
      input = quiet[idx];
    } else {
      const result = analyseWeird(state, { phase4Corpus: true, mode: 'hint', maxDepth: 1, maxNodes: 384 });
      assert(Number.isFinite(result.score) && result.nodes <= 384);
      input = result.best;
      if (!input) fallback.push(ply);
    }
    let played = input && playWeird(state, input);
    if (input && (!played || played === 'forbidden')) rejected.push(ply);
    if (!played || played === 'forbidden') {
      for (const candidate of choices) {
        input = candidate;
        played = playWeird(state, candidate);
        if (played && played !== 'forbidden') break;
      }
    }
    assert(input && played && played !== 'forbidden', 'No valid move from the player view');
    state = played.state;
    moves.push(input);
  }
  const status = weirdStatus(state);
  const outcome = status.over ? { reason: status.reason, winner: status.winner } : { reason: 'cap', winner: null };
  return { id: 2 * i + Number(swap), split, climate, seed, white, black, moves, fallback, rejected, ...outcome, hash: digest(state) };
}

export type Game = ReturnType<typeof generate>;

export function replay(game: Game) {
  const loadouts = equipment(game.white, game.black);
  const { state, played } = replayWeird(loadouts, game.moves, game.seed);
  assert.equal(digest(state), game.hash);
  const status = weirdStatus(state);
  assert.equal(status.over ? status.reason : 'cap', game.reason);
  assert.equal(status.over ? status.winner : null, game.winner);
  assert(status.over || game.moves.length === cap);
  return { start: newWeirdGame(loadouts, { seed: game.seed }), played };
}
