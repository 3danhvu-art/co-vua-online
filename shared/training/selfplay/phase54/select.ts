import assert from 'node:assert/strict';
import { parseSquare } from '../../../src/weird/board';
import { playAction } from '../../../src/weird/game';
import { canShowWeirdPublicScore } from '../../../src/weird/view';
import { imminent } from '../../../src/weird/forcing';
import { digest, read, start } from '../phase51/games';

const [path, first, stride] = process.argv.slice(2);
for (const game of read(path).slice(0, 1000)) {
  if (game.id % Number(stride) !== Number(first)) continue;
  let state = start(game.id).state;
  const seen = new Set<string>();
  let offer: string | undefined;
  for (const [i, action] of game.actions.entries()) {
    const before = state;
    const played = playAction(state, action);
    assert(played && played !== 'forbidden');
    state = played.state;
    function select(kind: string, index = i) {
      if (seen.has(kind)) return;
      console.log(JSON.stringify({ id: game.id, i: index, kind }));
      seen.add(kind);
    }
    if (offer && played.events.some(e => e.type === 'capture' && e.target === offer)) select('offered', i - 1);
    offer = undefined;
    if (!('from' in action) || !canShowWeirdPublicScore(before) || state.cards?.pendingRevive) continue;
    const from = parseSquare(action.from)!, to = parseSquare(action.to)!;
    const piece = before.board[from]!;
    if (played.events.some(e => e.type === 'skipTurn')) select('skip');
    if (played.events.some(e => (e.type === 'fell' || e.type === 'burned') &&
        before.board.some(p => p?.id === e.piece && p.color === before.turn))) select('loss');
    if (imminent(before)?.squares.includes(from) && state.board[to]?.id === piece.id && to !== from) select('escape');
    if ('nbrq'.includes(piece.type) && action.via === 'normal' && !before.board[to]
        && state.board[to]?.id === piece.id && state.turn !== before.turn) offer = piece.id;
  }
  assert.equal(digest(state), game.hash);
}
