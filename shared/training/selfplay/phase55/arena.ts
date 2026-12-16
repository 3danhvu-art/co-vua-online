import assert from 'node:assert/strict';
import { start, digest } from '../phase51/games';
import { planBotTurn } from '../../../src/weird/bot/levels';
import { playAction, weirdStatus, type WeirdAction } from '../../../src/weird/game';
import { weirdHintSnapshot } from '../../../src/weird/view';
import { applyBotActions } from '../../../../web/src/weird/useWeirdBot';

const { planBotTurn: baseline } = require('./baseline.cjs') as { planBotTurn: typeof planBotTurn };
const [first, stride, pairs, maxNodes] = process.argv.slice(2).map(Number);

function game(pair: number, current: 'w' | 'b') {
  // Mỗi cặp dùng đúng một thế xuất phát, chỉ đổi bên chạy hàm đánh giá mới.
  const id = 6000 + pair * 2 + (pair % 2);
  const { info, state: initial } = start(id, 3);
  let state = initial;
  const actions: WeirdAction[] = [];
  const times: Record<'w' | 'b', number[]> = { w: [], b: [] };
  for (let i = 0; i < 192 && !weirdStatus(state).over; i++) {
    const color = state.turn;
    const snapshot = weirdHintSnapshot(state);
    let rand = (info.seed ^ Math.imul(i + 1, 0x9e3779b9)) >>> 0;
    const random = () => ((rand = (Math.imul(rand, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    const plan = color === current ? planBotTurn : baseline;
    const before = performance.now();
    const result = plan(snapshot, 'hard', { random, now: () => 0, maxNodes });
    times[color].push(performance.now() - before);
    const played = applyBotActions(state, result.actions, result.candidates);
    assert(played.actions.length > 0);
    actions.push(...played.actions);
    state = played.state;
  }
  const status = weirdStatus(state);
  let replay = initial;
  for (const action of actions) {
    const step = playAction(replay, action);
    assert(step && step !== 'forbidden');
    replay = step.state;
  }
  assert.equal(digest(replay), digest(state));
  return { ...info, current, times, actions, hash: digest(state),
    outcome: !status.over ? 'cap' : status.winner === null ? 'draw' : status.winner === current ? 'win' : 'loss',
    reason: status.over ? status.reason : 'cap' };
}
for (let pair = first; pair < pairs; pair += stride) {
  for (const color of pair % 2 ? ['b', 'w'] as const : ['w', 'b'] as const) {
    const result = game(pair, color);
    console.log(JSON.stringify(result));
    console.error(result.id, color, result.outcome, result.actions.length);
  }
}
