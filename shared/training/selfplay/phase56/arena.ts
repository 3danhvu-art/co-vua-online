import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { start, digest } from '../phase51/games';
import { planBotTurn } from '../../../src/weird/bot/levels';
import { weirdStatus, type WeirdAction } from '../../../src/weird/game';
import { plan, replay } from './common';
import type { WeirdState } from '../../../src/weird/board';

const { planBotTurn: baseline } = require('./baseline.cjs') as { planBotTurn: typeof planBotTurn };
export type Root = { id: number; group: string; prefix: WeirdAction[]; nodes: number };
const [source, folder, first, stride] = process.argv.slice(2);

function game(initial: WeirdState, seed: number, current: 'w' | 'b', maxNodes: number) {
  let state = initial;
  const actions: WeirdAction[] = [];
  const lengths: number[] = [];
  for (let i = 0; i < 192 && !weirdStatus(state).over; i++) {
    const played = plan(state, state.turn === current ? planBotTurn : baseline, seed, i, maxNodes);
    lengths.push(played.actions.length);
    actions.push(...played.actions);
    state = played.state;
  }
  const status = weirdStatus(state);
  const hash = digest(state);
  assert.equal(digest(replay(initial, actions)), hash);
  return { current, actions, lengths, hash,
    outcome: !status.over ? 'cap' : status.winner === null ? 'draw' : status.winner === current ? 'win' : 'loss',
    reason: status.over ? status.reason : 'cap' };
}

function run(root: Root) {
  const { info, state } = start(root.id, 3);
  const initial = replay(state, root.prefix);
  assert(!weirdStatus(initial).over);
  const games = (['w', 'b'] as const).map(side => game(initial, info.seed, side, root.nodes));
  return { ...root, ...info, rootHash: digest(initial), games };
}
export type Pair = ReturnType<typeof run>;
const roots: Root[] = JSON.parse(readFileSync(source, 'utf8'));
for (let i = Number(first); i < roots.length; i += Number(stride)) {
  const root = roots[i];
  const path = join(folder, root.id + '.json');
  if (existsSync(path)) {
    const prior = JSON.parse(readFileSync(path, 'utf8'));
    for (const [key,value] of Object.entries(root)) assert.deepEqual(prior[key], value);
    continue;
  }
  console.error('start', root.id, root.group);
  const pair = run(root);
  writeFileSync(path + '.tmp', JSON.stringify(pair));
  renameSync(path + '.tmp', path);
  console.error('done', root.id, pair.games.map(g => g.outcome).join('/'));
}
