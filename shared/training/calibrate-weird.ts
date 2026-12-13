/**
 * Chạy bằng esbuild --bundle --platform=node. Dùng cùng bộ đánh giá tham chiếu
 * cho mọi trọng số, tách toàn bộ ván xác thực khỏi ván chọn trọng số.
 */
import { analyseWeird, MATE } from '../src/weird/engine';
import { positionFactors } from '../src/weird/evaluate';
import { balance, total } from '../src/weird/factors';
import { advanceWeird, legalMoves, newWeirdGame, playWeird, weirdHintPosition, weirdStatus } from '../src/weird/game';
import { PRESETS, presetFor } from '../src/weird/loadout';
import type { WeirdState } from '../src/weird/board';
import type { Color } from '../src/rules';

const weights = [0.25, 0.42, 0.55, 0.7, 0.85, 1];
const evaluate = (state: WeirdState, side: Color, weight: number) =>
  total(balance(positionFactors(state, undefined, weight), side));
const baseline = (state: WeirdState, side: Color) => evaluate(state, side, 0.42);

function sample(start: number, games: number) {
  const errors = weights.map(() => 0);
  let samples = 0, plies = 0, skipped = 0, changed = 0;
  for (let i = 0; i < games; i++) {
    const seed = start + i;
    const loadout = (side: Color, index: number) => presetFor(side, PRESETS[index % PRESETS.length]);
    let state = newWeirdGame({ w: loadout('w', seed), b: loadout('b', seed + 1 + i % 2) }, { seed });
    for (let ply = 0; ply < 32 && !weirdStatus(state).over; ply++) {
      const options = { mode: 'hint' as const, evaluate: baseline };
      if (ply >= 8 && ply % 3 === 0 && state.extra === null) {
        const target = analyseWeird(state, { ...options, maxDepth: 2, maxNodes: 1536 });
        if (target.depth === 2 && Math.abs(target.score) < MATE / 2) {
          const view = weirdHintPosition(state);
          const values = weights.map((weight) => evaluate(view, view.turn, weight));
          errors.forEach((_, j) => { errors[j] += Math.abs(values[j] - target.score); });
          samples++;
          if (values.some((value) => value !== values[0])) changed++;
        } else skipped++;
      }
      const best = analyseWeird(state, { ...options, maxDepth: 1, maxNodes: 384 }).best;
      const played = best && playWeird(state, best);
      state = played && played !== 'forbidden' ? played.state : advanceWeird(state, legalMoves(state)[0]).state;
      plies++;
    }
  }
  return { start, games, plies, samples, changed, skipped, mae: errors.map((sum) => +(sum / samples).toFixed(2)) };
}

const train = sample(11, 16);
const selected = weights[train.mae.indexOf(Math.min(...train.mae))];
console.log({ weights, train, selected });
const validation = sample(101, 8);
console.log({ validation, improves: validation.mae[weights.indexOf(selected)] < validation.mae[1] });
