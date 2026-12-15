import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { WeirdState } from '../../../src/weird/board';
import { PIECE_VALUE, positionFactors } from '../../../src/weird/evaluate';
import { balance, total } from '../../../src/weird/factors';
import { isGhostActive, playAction } from '../../../src/weird/game';
import { stateFromHintSnapshot, weirdPublicSnapshot } from '../../../src/weird/view';
import { digest, read, start } from '../phase51/games';

function material(state: WeirdState) {
  return state.board.reduce((sum, p) => p ? sum + (p.color === 'w' ? 1 : -1) * PIECE_VALUE[p.type] : sum, 0);
}

function features(state: WeirdState) {
  const f = positionFactors(state);
  const d = balance(f, 'w');
  const g = state.cards?.ghost;
  const active = isGhostActive(state);
  const dir = g?.color === 'w' ? -1 : 1;
  const debt = g && !g.paused ? dir * Math.max(0, g.turns - Number(active)) : 0;
  const skip = state.cards?.skipTurns;
  return [total(d), d.material, d.mobility, d.restriction, d.reserve, d.initiative, d.extra,
    d.tempo, d.risk, d.weather, active ? dir : 0, debt, Number(!!skip?.b) - Number(!!skip?.w)];
}

const [path, first, stride, plan] = process.argv.slice(2);
const selected = new Map<number, number>();
if (plan) {
  for (const { id, i, kind } of JSON.parse(readFileSync(plan, 'utf8'))) {
    if (['board', 'castle', 'recapture', 'skip'].includes(kind)) selected.set(id, i);
  }
}
for (const game of read(path)) {
  if (game.id % Number(stride) !== Number(first)) continue;
  if (plan && !selected.has(game.id)) continue;
  const states = [start(game.id).state];
  for (const action of game.actions) {
    const r = playAction(states.at(-1)!, action);
    assert(r && r !== 'forbidden');
    states.push(r.state);
  }
  assert.equal(digest(states.at(-1)!), game.hash);
  const winner = game.reason === 'cap' ? -1 : game.winner === 'w' ? 1 : game.winner === 'b' ? 0 : 0.5;
  for (let i = 1; i < game.actions.length; i++) {
    const s = states[i], cards = s.cards!;
    if (cards.pendingRevive || s.extra !== null) continue;
    const afterCard = 'card' in game.actions[i - 1];
    const skip = cards.skipTurns.w || cards.skipTurns.b;
    if (plan ? selected.get(game.id) !== i : !afterCard && !skip && (i + game.id) % 5) continue;
    const future = (plies: number) => {
      const ply = s.weather!.ply + plies;
      for (let j = i + 1; j < states.length; j++) {
        if (states[j].weather!.ply >= ply) return material(states[j]);
      }
      return 'NA'; // Neither an early ending nor a truncated history is a material label.
    };
    const labels = [game.id, i, Number(afterCard), winner, future(4), future(8)];
    console.log([...labels, 0, ...features(s)].join(','));
    if (!cards.ghost && !cards.fog && !s.board.some(p => p?.masked && !p.known)) {
      const projected = stateFromHintSnapshot(weirdPublicSnapshot(s));
      console.log([...labels, 1, ...features(projected)].join(','));
    }
  }
}
