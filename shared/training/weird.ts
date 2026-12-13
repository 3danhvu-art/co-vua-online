import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import type { Color } from '../src/rules';
import { fileOf, live, nameOf, other, rankOf, type AbilityCode, type WeirdState } from '../src/weird/board';
import { analyseWeird, evaluateWeirdBaseline, type WeirdEvaluator } from '../src/weird/engine';
import { legalMoves, newWeirdGame, playWeird, replayWeird, weirdStatus, type MoveInput } from '../src/weird/game';
import { loadoutErrors, PRESETS, presetFor } from '../src/weird/loadout';
import { attacks, inCheck, type WeirdMove } from '../src/weird/moves';

const features = ['baseline', 'pieceReach', 'kingPressure', 'passedPawns', 'rookFiles', 'activeShield', 'crownReserve'] as const;
const base = [1, 0, 0, 0, 0, 0, 0];
const values = { k: 0, p: 100, z: 65, n: 310, b: 330, r: 500, q: 900 };
type Pair = { values: number[]; baselineMargin: number };
type Loadouts = Parameters<typeof newWeirdGame>[0];

function featureVector(state: WeirdState, perspective: Color): number[] {
  let activity = 0, passed = 0, rookFiles = 0, shield = 0, crown = 0;
  const pawns = state.board.flatMap((piece, square) => piece?.type === 'p' ? [{ side: piece.color, square }] : []);
  for (const [square, piece] of state.board.entries()) {
    if (!piece) continue;
    const sign = piece.color === perspective ? 1 : -1;
    const direction = piece.color === 'w' ? 1 : -1;
    const file = fileOf(square), rank = rankOf(square);
    if (piece.type !== 'k') activity += sign * attacks(state.board, square).filter((target) => state.board[target]?.color !== piece.color).length;
    if (piece.type === 'p' && !pawns.some((pawn) => pawn.side !== piece.color && Math.abs(fileOf(pawn.square) - file) <= 1
      && (rankOf(pawn.square) - rank) * direction > 0)) passed += sign * (piece.color === 'w' ? rank : 7 - rank);
    if (piece.type === 'r' && !pawns.some((pawn) => fileOf(pawn.square) === file)) rookFiles += sign;
    if (live(piece, 'shield')) shield += sign * values[piece.type] / 100;
    if (live(piece, 'struggle') && piece.type !== 'k') crown += sign;
  }
  const kingPressure = Number(inCheck(state.board, other(perspective))) - Number(inCheck(state.board, perspective));
  return [evaluateWeirdBaseline(state, perspective) / 100, activity / 10, kingPressure, passed / 4, rookFiles, shield / 4, crown];
}

const dot = (weights: readonly number[], values: readonly number[]) => values.reduce((n, x, i) => n + x * weights[i], 0);

function evaluate(weights: readonly number[]): WeirdEvaluator {
  return (state, side) => dot(weights, featureVector(state, side)) * 100;
}

function action(move: WeirdMove): MoveInput {
  return { from: nameOf(move.from), to: nameOf(move.to), via: move.kind, ...(move.promotion && { promotion: move.promotion }) };
}

function key(move: MoveInput) {
  return [move.from, move.to, move.via, move.promotion].join(':');
}

function advance(state: WeirdState, move: MoveInput) {
  const next = playWeird(state, move);
  assert.ok(next && next !== 'forbidden');
  return next;
}

function random(seed: number) {
  return (length: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 9) % length;
  };
}

// Hold out entire games with preset matchups absent from training.
function lineup(index: number, test: boolean): Loadouts {
  const picks = test ? [[0, 2], [1, 2], [2, 0], [2, 1]] : [[0, 0], [1, 1], [2, 2], [0, 1]];
  const [white, black] = picks[index % picks.length];
  return { w: presetFor('w', PRESETS[white]), b: presetFor('b', PRESETS[black]) };
}

function sampleGames(count: number, test: boolean) {
  const samples: Pair[] = [];
  const positions: WeirdState[] = [];
  const abilities = new Set<AbilityCode>();
  let actions = 0;
  for (let index = 0; index < count; index++) {
    const loadouts = lineup(index, test);
    assert.deepEqual([...loadoutErrors('w', loadouts.w), ...loadoutErrors('b', loadouts.b)], []);
    const roll = random((test ? 6007 : 2027) + 73 * index);
    const played: MoveInput[] = [];
    let state = newWeirdGame(loadouts);
    for (let ply = 0; ply < 52 && !weirdStatus(state).over; ply++) {
      const legal = legalMoves(state).map(action);
      let choice = legal[roll(legal.length)];
      if (ply >= 8 && ply % 5 === 0 && legal.length > 1) {
        const teacher = analyseWeird(state, { mode: 'review', maxDepth: 4, maxNodes: 2048, evaluate: evaluateWeirdBaseline });
        const student = analyseWeird(state, { mode: 'review', evaluate: evaluateWeirdBaseline });
        if (teacher.depth >= 3 && teacher.best && student.best) {
          choice = teacher.best;
          const after = advance(state, choice).state;
          // The terminal cases are adjudicated by the rules, so fitting a heuristic to mate scores is unnecessary.
          if (!weirdStatus(after).over) {
            const preferred = featureVector(after, state.turn);
            const opponents = key(student.best) !== key(choice) ? [student.best] : [];
            const alternatives = legal.filter((move) => key(move) !== key(choice));
            const alternative = alternatives[roll(alternatives.length)];
            if (!opponents.some((move) => key(move) === key(alternative))) opponents.push(alternative);
            for (const opponent of opponents) {
              const rejected = advance(state, opponent).state;
              if (weirdStatus(rejected).over) continue;
              const vector = featureVector(rejected, state.turn);
              const values = preferred.map((x, i) => x - vector[i]);
              if (values.some((value) => value !== 0)) samples.push({ values, baselineMargin: dot(base, values) });
            }
            if (test) positions.push(state);
          }
        }
      }
      const next = advance(state, choice);
      for (const event of next.events) if (event.type === 'ability') abilities.add(event.ability);
      played.push(choice);
      state = next.state;
      actions++;
    }
    assert.deepEqual(replayWeird(loadouts, played).state, state);
  }
  return { samples, positions, actions, abilities: [...abilities].sort() };
}

function train(samples: readonly Pair[]) {
  let weights = [...base];
  for (let step = 0; step < 240; step++) {
    const gradient = weights.map(() => 0);
    for (const { values } of samples) {
      const slope = 1 / (1 + Math.exp(Math.max(-40, Math.min(40, dot(weights, values)))));
      values.forEach((value, i) => { gradient[i] += slope * value; });
    }
    weights = weights.map((weight, i) =>
      Math.max(-2, Math.min(3, weight + 0.12 * (gradient[i] / samples.length - 0.15 * (weight - base[i])))),
    );
  }
  return weights;
}

function pairScore(samples: readonly Pair[], predict: (sample: Pair) => number) {
  return samples.reduce((sum, sample) => {
    const score = predict(sample);
    return sum + (score === 0 ? 0.5 : score > 0 ? 1 : 0);
  }, 0) / samples.length;
}

function searchScore(positions: readonly WeirdState[], evaluator: WeirdEvaluator = evaluateWeirdBaseline) {
  let matched = 0, ms = 0;
  for (const state of positions) {
    const teacher = analyseWeird(state, { mode: 'review', maxDepth: 4, maxNodes: 2048, evaluate: evaluateWeirdBaseline });
    const start = performance.now();
    const candidate = analyseWeird(state, { mode: 'review', evaluate: evaluator });
    ms += performance.now() - start;
    assert.ok(candidate.best && teacher.best);
    advance(state, candidate.best);
    if (key(candidate.best) === key(teacher.best)) matched++;
  }
  return { matched, positions: positions.length, meanMs: ms / positions.length };
}

function duels(positions: readonly WeirdState[], fitted: WeirdEvaluator) {
  let wins = 0, losses = 0, draws = 0, unfinished = 0;
  for (let i = 0; i < 4; i++) {
    const root = positions[Math.floor((i + 0.5) * positions.length / 4)];
    for (const side of ['w', 'b'] as const) {
      let state = root;
      for (let ply = 0; ply < 36 && !weirdStatus(state).over; ply++) {
        const result = analyseWeird(state, { mode: 'review', evaluate: state.turn === side ? fitted : evaluateWeirdBaseline });
        assert.ok(result.best);
        state = advance(state, result.best).state;
      }
      const status = weirdStatus(state);
      if (!status.over) unfinished++;
      else if (!status.winner) draws++;
      else if (status.winner === side) wins++;
      else losses++;
    }
  }
  return { wins, losses, draws, unfinished };
}

const trainSet = sampleGames(12, false);
const testSet = sampleGames(8, true);
assert.ok(trainSet.samples.length > 20 && testSet.samples.length > 10);
const weights = train(trainSet.samples);
const fitted = evaluate(weights);
console.log(JSON.stringify({
  rules: 'Ability V2',
  games: { train: 12, test: 8 },
  actions: { train: trainSet.actions, test: testSet.actions },
  abilities: { train: trainSet.abilities, test: testSet.abilities },
  features: Object.fromEntries(features.map((name, i) => [name, weights[i]])),
  train: { pairs: trainSet.samples.length, baseline: pairScore(trainSet.samples, (s) => s.baselineMargin), fitted: pairScore(trainSet.samples, (s) => dot(weights, s.values)) },
  test: { pairs: testSet.samples.length, baseline: pairScore(testSet.samples, (s) => s.baselineMargin), fitted: pairScore(testSet.samples, (s) => dot(weights, s.values)) },
  search: { baseline: searchScore(testSet.positions), fitted: searchScore(testSet.positions, fitted) },
  ...(process.argv.includes('--duels') && { duels: duels(testSet.positions, fitted) }),
}, null, 2));
