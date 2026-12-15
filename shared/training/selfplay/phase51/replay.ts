import assert from 'node:assert/strict';
import { parseSquare, type WeirdState } from '../../../src/weird/board';
import { CARD_INFO } from '../../../src/weird/cards/catalog';
import { REINFORCE_WAIT } from '../../../src/weird/cards/effects/reinforce';
import { legalMoves, playAction, weirdStatus } from '../../../src/weird/game';
import { digest, LIMIT, read, start, type Game51 } from './games';

function visible(s: WeirdState) {
  return !s.cards?.fog && !s.cards?.ghost && !s.cards?.pendingRevive && !s.board.some(p => p?.masked && !p.known);
}

function audit(game: Game51) {
  const { actions, rejected, reason, winner, hash, ...meta } = game;
  const { state: initial, info } = start(game.id);
  assert.deepEqual(meta, info);
  assert(actions.length <= LIMIT && Number.isInteger(rejected) && rejected >= 0);
  let state = initial;
  const events: Record<string, number> = {};
  const count = (key: string) => events[key] = (events[key] ?? 0) + 1;
  const samples: [string, string, number][] = [];
  for (const [i, action] of actions.entries()) {
    const before = state;
    const played = playAction(before, action);
    assert(played && played !== 'forbidden', 'invalid replay ' + game.id + '/' + i);
    state = played.state;
    for (const e of played.events) count(e.type === 'ability' ? 'ability.' + e.ability : e.type === 'skill'
      ? 'weather.' + e.skill : e.type === 'card' ? 'card.' + e.card : e.type);
    if (state.cards?.ghost?.paused && !before.cards?.ghost?.paused) count('pause');
    if (!state.cards?.ghost?.paused && state.cards?.ghost && before.cards?.ghost?.paused) count('resume');
    const sample = (kind: string) => samples.push([kind, before.turn, i]);
    if ('ghost' in action) {
      count('fake');
      sample('ghost');
    } else if ('revive' in action) {
      assert(before.cards?.pendingRevive && !state.cards?.pendingRevive);
      sample('choice');
    } else if ('card' in action) {
      const { card, targets } = action;
      if (!CARD_INFO[card].costsMove || card === 'reinforce') {
        assert.equal(before.weather!.ply, state.weather!.ply);
        assert.equal(state.turn, before.turn);
      }
      if (card === 'reinforce') {
        count('placed.' + action.piece);
        assert.equal(state.cards?.ghost?.turns, REINFORCE_WAIT[action.piece!]);
      }
      if (card === 'cool' && !played.events.some(e => e.type === 'ghostHit')) {
        const sq = parseSquare(targets![0])!, p = before.board[sq]!, q = state.board[sq]!;
        if (p.burn) {
          count('cool.burn');
          assert.equal(q.burn, Math.max(0, p.burn - 2));
        } else assert.equal(q.chill, Math.max(p.chill, 3));
      }
      if (card === 'cleanse') {
        const p = state.board[parseSquare(targets![0])!]!;
        assert.equal(p.stun + p.fear + p.burn + p.chill + p.weak, 0);
      }
      if (legalMoves(before).length) sample(card);
      else count('onlyCard');
    } else if ('from' in action) {
      if (visible(before) && i >= 10) {
        if (state.cards?.pendingRevive) sample('recapture');
        else if (before.cards?.skipTurns.w || before.cards?.skipTurns.b) sample('skip');
        else if (action.via === 'forceCastle') sample('castle');
        else if (i % 13 === 0) sample('board');
      } else if (before.cards?.ghost?.paused) sample('paused');
    }
  }
  const status = weirdStatus(state);
  assert.equal(digest(state), hash);
  assert.equal(status.over ? status.reason : actions.length === LIMIT ? 'cap' : 'blocked', reason);
  assert.equal(status.over ? status.winner : null, winner);
  return { id: game.id, events, samples };
}

const [path, first, stride] = process.argv.slice(2);
for (const game of read(path)) {
  if (game.id % Number(stride) === Number(first)) console.log(JSON.stringify(audit(game)));
}
