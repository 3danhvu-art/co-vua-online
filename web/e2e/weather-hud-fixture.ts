import { viewMoves, nameOf, newWeirdGame, playAction, PRESETS, presetFor, weirdStatus, type MoveInput, type Played } from 'shared';

const w = presetFor('w', PRESETS[0]);
const b = presetFor('b', PRESETS[0]);

/** Pick a reproducible unmodified Dung Nham game with both a persistent and instant event. */
export function weatherHudFixture() {
  for (let seed = 1; seed < 100; seed++) {
    let state = newWeirdGame({ w, b }, { seed });
    if (state.weather?.kind !== 'lava') continue;
    let rng = seed + 7919;
    const moves: MoveInput[] = [];
    const trace: Played[] = [];
    for (let i = 0; i < 45; i++) {
      if (weirdStatus(state).over) break;
      const choices = viewMoves(state);
      const candidates = choices.filter(m =>
        (m.kind === 'normal' || m.kind === 'double') && !m.promotion && !state.board[m.to] &&
        choices.filter(p => p.from === m.from && p.to === m.to).length === 1);
      if (!candidates.length) break;
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      const next = candidates[rng % candidates.length];
      const action = { from: nameOf(next.from), to: nameOf(next.to) };
      const result = playAction(state, action);
      if (!result || result === 'forbidden') break;
      trace.push(result);
      moves.push(action);
      state = result.state;
    }
    const at = (skill: string) => trace.findIndex(p => p.events.some(e => e.type === 'skill' && e.skill === skill));
    const rock = at('rock'), carpet = at('carpet');
    const expiry = trace.findIndex((p, i) => i > carpet &&
      !p.state.weather?.tiles.some(tile => tile.skill === 'carpet') &&
      trace[i - 1].state.weather?.tiles.some(tile => tile.skill === 'carpet'));
    if (carpet < 8 || rock < 0 || expiry < 0 || trace[carpet - 1].state.weather?.plan?.skill !== 'carpet') continue;
    const pre = trace[carpet - 4].state.weather?.plan;
    if (!pre || pre.at - trace[carpet - 4].state.weather!.ply !== 4) continue;
    return { save: { v: 3 as const, seed, white: w, black: b, moves }, trace, rock, carpet, expiry };
  }
  throw new Error('No seeded Dung Nham fixture');
}
