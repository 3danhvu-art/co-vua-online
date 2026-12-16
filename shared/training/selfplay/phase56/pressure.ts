import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { digest, start } from '../phase51/games';
import type { WeirdState } from '../../../src/weird/board';
import { toMoveInput } from '../../../src/weird/engine';
import { cardBlocked, isGhostActive, playAction, viewMoves, weirdStatus, withSeen, type WeirdAction } from '../../../src/weird/game';
import { reviewBoardMoves, reviewSpecialActions } from '../../../src/weird/reviewActions';
import { MAX_PLAYED } from '../../../src/weird/cards/catalog';
import { cardTargets } from '../../../src/weird/cards/play';
import { canShowWeirdPublicScore, stateFromHintSnapshot, weirdHintSnapshot } from '../../../src/weird/view';
import { load, replay, winningBoardReplies } from './common';

// Offline only. Defenders get the union of real and visible moves. A losing
// witness must use an opponent move available from the opponent's own view.
type Mode = 'defense' | 'reply' | 'sample';
function* choices(s: WeirdState, mode: Mode): Generator<WeirdAction> {
  const cards = s.cards!;
  if (cards.pendingRevive) {
    yield* reviewSpecialActions(s);
    return;
  }
  if (isGhostActive(s)) yield* reviewSpecialActions(s);
  else for (const m of mode === 'defense' ? reviewBoardMoves(s) : viewMoves(s)) yield toMoveInput(m);
  const {hand, queue} = cards[s.turn];
  if (!cards.turnCard) {
    for (const [index, card] of hand.entries()) {
      if (cardBlocked(s, card)) continue;
      for (const targets of cardTargets(s, card, true)) {
        if (card === 'reinforce') {
          for (const piece of ['p','n','b','r','q'] as const) yield {card, hand:index, targets, piece};
        } else yield {card, hand:index, targets};
      }
    }
  }
  if (queue.length) {
    // For screening only, follow one queue path. A hit is a real win,
    // a miss does not establish that no winning turn exists.
    if (mode === 'sample') {
      if (!cards.turnCard && cards[s.turn].played < MAX_PLAYED) yield {swap:0};
      return;
    }
    yield {swap:'drop'};
    for (const index of hand.keys()) yield {swap:index};
  }
}

type Line = { state: WeirdState; actions: WeirdAction[] };
type Budget = { left: number };

// A free card, a fake move after Reinforce, rook continuation or revival
// selection can all belong to the same turn. A skipped enemy turn cannot.
function* turns(s: WeirdState, mode: Mode, budget: Budget, path: WeirdAction[] = [],
               seen = new Set<string>()): Generator<Line> {
  let valid = false;
  for (const action of choices(s, mode)) {
    assert(--budget.left >= 0, 'Incomplete search, cannot classify this position');
    const step = playAction(s, action);
    if (!step || step === 'forbidden') continue;
    valid = true;
    const state = step.state, actions = [...path, action];
    if (state.turn !== s.turn || state.weather!.ply !== s.weather!.ply || weirdStatus(state).over) {
      yield {state, actions};
    } else {
      // Only collapse identical intermediate states, including history,
      // hand order, counters and weather RNG. Different swaps can converge.
      const key = digest(state);
      if (seen.has(key)) continue;
      seen.add(key);
      yield* turns(state, mode, budget, actions, seen);
    }
  }
  if (mode === 'defense') assert(valid, 'Unresolved defense');
}

function refute(root: WeirdState, s: WeirdState, budget: Budget, mode: 'reply' | 'sample') {
  const end = weirdStatus(s);
  if (end.over) return end.winner && end.winner !== root.turn ? [] : null;
  if (s.turn === root.turn) return null;
  for (const reply of turns(s, mode, budget)) {
    const outcome = weirdStatus(reply.state);
    if (outcome.over && outcome.winner === s.turn) return reply.actions;
  }
  return null;
}

function prove(root: WeirdState) {
  const budget = {left: 1200000};
  let tested = 0, selfLoss = 0, multi = 0;
  for (const line of turns(root, 'defense', budget)) {
    const reply = refute(root, line.state, budget, 'reply');
    if (!reply) return {kind:'escape', tested, actions:line.actions, end:weirdStatus(line.state)};
    if (reply.length === 0) selfLoss++;
    if (reply.length > 1) multi++;
    tested++;
  }
  assert(tested > 0);
  return {kind:'forced', tested, selfLoss, multi};
}

// Is a draw available by swaps alone? A swap can also remove the only
// check evasion. Stop at the first terminal state on each queue path.
function swapDraw(s: WeirdState): WeirdAction[] | null {
  const status = weirdStatus(s);
  if (status.over) return status.winner === null ? [] : null;
  const side = s.cards![s.turn];
  if (!side.queue.length) return null;
  for (const swap of [...side.hand.keys(), 'drop' as const]) {
    const step = playAction(s, {swap});
    assert(step && step !== 'forbidden');
    const rest = swapDraw(step.state);
    if (rest) return [{swap}, ...rest];
  }
  return null;
}

type Probe = {id: number; rows: {current:string; deep: WeirdAction[]}[]};
type Clock = {id:number; budget:number; actions:WeirdAction[]; winning:WeirdAction[]};
const [path, probePath, clockPath] = process.argv.slice(2);
const pairs = load(path).filter(p => !['opening','fog','reinforce'].includes(p.group));
assert.equal(pairs.length, 304);
assert.equal(new Set(pairs.map(p => p.id)).size, 304);

// Fast regression checks for swapping away the last playable card. The bot
// must be able to distinguish a draw from checkmate without the real hand
// of the opponent. Check both the masked snapshot and the actual position.
const cardOnly = pairs.filter(p => p.group === 'cardOnly');
assert.equal(cardOnly.length, 13);
const draws: number[] = [];
for (const {id,prefix} of cardOnly) {
  const root = replay(start(id,3).state, prefix);
  if (swapDraw(root)) draws.push(id);
  if (id !== 12946 && id !== 12301) continue;
  const view = withSeen(stateFromHintSnapshot(weirdHintSnapshot(root)));
  for (const state of [root, view]) {
    if (id === 12301) {
      assert.deepEqual(weirdStatus(replay(state,[{swap:1}])), {over:true, winner:'w', reason:'checkmate'});
      continue;
    }
    const budget = {left:50000};
    let losses = 0;
    const escapes = [];
    for (const line of turns(state, 'defense', budget)) {
      if (refute(state, line.state, budget, 'reply')) losses++;
      else escapes.push({actions:line.actions, end:weirdStatus(line.state)});
    }
    assert.equal(losses,15);
    assert.deepEqual(escapes,[{actions:[{swap:4}], end:{over:true, winner:null, reason:'stalemate'}}]);
  }
}
assert.deepEqual(draws, [12946]);
if (probePath === '--swaps') process.exit(0);

const probes: Probe[] = gunzipSync(readFileSync(probePath)).toString().trim().split('\n').map(l => JSON.parse(l));
const clock: Clock[] = readFileSync(clockPath,'utf8').trim().split('\n').map(l => JSON.parse(l));
assert.equal(clock.length, 61);
let measured = 0;
for (const {id, group, games, prefix, rootHash} of pairs) {
  const root = replay(start(id,3).state, prefix);
  assert.equal(digest(root), rootHash);
  const visible = canShowWeirdPublicScore(root);
  const game = games.find(g => g.current === root.turn)!;
  const regular = game.actions.slice(0, game.lengths[0]);
  const deep = probes.find(p => p.id === id)!.rows.find(r => r.current === root.turn)!.deep;
  const after = replay(root, regular);
  const reply = winningBoardReplies(root, after)[0];
  const deeper = winningBoardReplies(root, replay(root, deep))[0];
  const sample = clock.find(c => c.id === id);
  assert.equal(!!sample, !!reply || !visible || group === 'cardOnly');
  if (sample) {
    measured++;
    assert.equal(sample.budget, 2800);
    const timed = replay(root, sample.actions);
    assert(timed.weather!.ply > root.weather!.ply || weirdStatus(timed).over);
    assert.deepEqual(winningBoardReplies(root, timed), sample.winning);
  }
  const screen = reply ? [reply] : refute(root, after, {left:Infinity}, 'sample');
  if (!screen) continue;
  const end = weirdStatus(replay(after, screen));
  assert(end.over && end.winner && end.winner !== root.turn);
  const proof = prove(root);
  if (proof.kind === 'escape') {
    assert(proof.actions);
    const saved = replay(root, proof.actions);
    assert.deepEqual(weirdStatus(saved), proof.end);
    assert(canShowWeirdPublicScore(root) && canShowWeirdPublicScore(saved));
  }
  console.log(JSON.stringify({id, group, visible, regular, screen, reason:end.reason,
    deep, deeper:deeper ?? null, proof}));
}
assert.equal(measured, clock.length);
