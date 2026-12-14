/** Phát lại các ván thẻ 4.2 trên luật mô phỏng cũ với kiểm tra kẹt mới. */
import assert from 'node:assert/strict';
import { generate, read, replay, start, step } from './games';
import { toMoveInput } from '../../../src/weird/engine';
import { legalMoves, weirdHintPosition, weirdStatus } from '../../../src/weird/game';
import { digest } from '../games';

for (const g of read(process.argv[2])) {
  if (g.group !== 'cards' || g.id % Number(process.argv[4]) !== Number(process.argv[3])) continue;
  let s = start(g.id).state;
  const releases = [];
  let stopped = null;
  for (const [ply, a] of g.actions.entries()) {
    const played = step(s, a);
    if (!played) { stopped = ply; break; }
    s = played.state;
    if (played.events.some(e => e.type === 'ghostEnd')) releases.push(ply);
  }
  const same = digest(s) === g.hash;
  const blocked = g.reason === 'blocked';
  const allowed = blocked ? legalMoves(weirdHintPosition(s)).map(toMoveInput).filter(m => step(s,m)) : [];
  let resumed;
  if (blocked) {
    assert.equal(stopped, null);
    assert.equal(s.cards?.ghost, null);
    assert(!weirdStatus(s).over && allowed.length > 0);
    assert(releases.at(-1)! >= g.actions.length - 2);
    const rerun = generate(g.id);
    assert.deepEqual(rerun.actions.slice(0, g.actions.length), g.actions);
    assert(rerun.actions.length > g.actions.length && rerun.reason !== 'blocked');
    replay(rerun);
    resumed = { added: rerun.actions.length - g.actions.length, reason: rerun.reason,
      winner: rerun.winner, hash: rerun.hash };
  } else {
    assert(same && stopped === null);
  }
  console.log(JSON.stringify({ id: g.id, same, blocked, releases, allowed, resumed }));
}
