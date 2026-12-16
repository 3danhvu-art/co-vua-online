import assert from 'node:assert/strict';
import { join } from 'node:path';
import { digest, start } from '../phase51/games';
import { load, replay } from '../phase56/common';
import { weirdStatus } from '../../../src/weird/game';

const folder = process.argv[2] ?? 'shared/training/selfplay/phase571';
const original = load(join(process.argv[3] ?? 'shared/training/selfplay/phase56','games.jsonl.gz'));
const pairs = load(join(folder,'games.jsonl.gz'));
assert.equal(pairs.length, 400);
assert.equal(new Set(pairs.map(p => p.rootHash)).size, 400);
assert.equal(new Set(pairs.map(p => p.seed)).size, 400);
const differentLines: number[] = [], better: number[] = [], worse: number[] = [];
const tally = () => ({ win: 0, draw: 0, loss: 0 });
const overall = tally(), hard = tally();
const reasons: Record<string, number> = {};
let setup = 0, actions = 0, cards = 0;
for (const [index, pair] of pairs.entries()) {
  const { id, prefix, group, games, nodes, rootHash, ...info } = pair;
  const source = original[index];
  assert.deepEqual([id,prefix,group,nodes,rootHash], [source.id,source.prefix,source.group,96,source.rootHash]);
  const initial = start(id, 3);
  assert.deepEqual(initial.info, {id, ...info});
  const root = replay(initial.state, prefix);
  assert.equal(digest(root), rootHash);
  assert.deepEqual(games.map(g => g.current), ['w','b']);
  setup += prefix.length;
  let delta = 0;
  for (const game of games) {
    assert(game.lengths.every(n => n > 0));
    assert.equal(game.lengths.reduce((a,b) => a+b,0), game.actions.length);
    const final = replay(root,game.actions);
    const status = weirdStatus(final);
    assert.equal(digest(final), game.hash);
    assert(status.over);
    assert.equal(status.reason, game.reason);
    const outcome = !status.winner ? 'draw' : status.winner === game.current ? 'win' : 'loss';
    assert.equal(game.outcome, outcome);
    overall[outcome]++;
    if (!['opening','fog','reinforce'].includes(group)) hard[outcome]++;
    delta += outcome === 'win' ? 1 : outcome === 'loss' ? -1 : 0;
    reasons[status.reason] = (reasons[status.reason] ?? 0) + 1;
    actions += game.actions.length;
    cards += game.actions.filter(a => 'card' in a).length;
  }
  if (delta > 0) better.push(id);
  if (delta < 0) worse.push(id);
  if (JSON.stringify(games[0].actions) !== JSON.stringify(games[1].actions)) differentLines.push(id);
}
const points = overall.win + overall.draw / 2;
console.log(JSON.stringify({pairs:pairs.length,overall,hard,points,scorePct:100*points/(pairs.length*2),
  better,worse,tied:pairs.length-better.length-worse.length,differentLines,reasons,setup,actions,cards}, null, 2));
