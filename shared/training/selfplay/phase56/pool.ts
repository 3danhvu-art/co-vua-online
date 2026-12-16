import assert from 'node:assert/strict';
import { generate, start } from '../phase51/games';
import { isGhostActive, legalMoves, playAction, weirdStatus } from '../../../src/weird/game';
import { cardsCanAct } from '../../../src/weird/cards/play';
import { weatherEmergency } from '../../../src/weird/forcing';

const [first, stride, count] = process.argv.slice(2).map(Number);
for (let i = first; i < count; i += stride) {
  const id = 2 * (6000 + Math.floor(i/4)*6 + [0,1,2,5][i%4]) + Math.floor(i/4)%2;
  const { actions, climate } = generate(id, 3);
  let { state } = start(id, 3);
  const options = [];
  for (let j = 0; j < actions.length; j++) {
    const a = actions[j];
    const played = playAction(state, a);
    assert(played && played !== 'forbidden');
    state = played.state;
    if (state.extra !== null || state.cards?.pendingRevive || state.cards?.turnCard || isGhostActive(state)) continue;
    const status = weirdStatus(state);
    if (status.over || state.weather!.ply < 10) continue;
    const moves = legalMoves(state);
    const n = moves.length;
    const fog = 'card' in a && a.card === 'fog' && state.cards?.fog?.left === 5;
    const reinforce = 'ghost' in a && state.cards?.ghost && j > 0 && 'card' in actions[j - 1];
    const group = fog ? 'fog' : reinforce ? 'reinforce' : !n ? 'cardOnly'
      : status.check ? n === 1 ? 'single' : n <= 4 ? 'check' : null
      : n <= 4 && moves[0].kind !== 'pass' ? 'limited' : null;
    if (!group) continue;
    options.push({ group, cut: j + 1, turn: state.turn, n, check: status.check, pieces: state.board.filter(Boolean).length,
      ply: state.weather!.ply, card: cardsCanAct(state), hidden: !!(state.cards?.fog || state.cards?.ghost),
      weather: !!(state.weather!.tiles.length || state.weather!.pending || state.weather!.plan),
      emergency: weatherEmergency(state) });
  }
  console.log(JSON.stringify({id, climate, actions, options}));
}
