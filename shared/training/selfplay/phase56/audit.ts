import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { digest, start } from '../phase51/games';
import { type WeirdState } from '../../../src/weird/board';
import { cardBlocked, legalMoves, viewMoves, playAction, weirdStatus, isGhostActive, type WeirdAction } from '../../../src/weird/game';
import { reviewBoardMoves } from '../../../src/weird/reviewActions';
import { ghostMoves } from '../../../src/weird/cards/effects/ghost';
import { cardTargets, cardsCanAct } from '../../../src/weird/cards/play';
import { REINFORCE_WAIT } from '../../../src/weird/cards/effects/reinforce';
import { canShowWeirdPublicScore } from '../../../src/weird/view';
import { toMoveInput } from '../../../src/weird/engine';
import { PIECE_VALUE } from '../../../src/weird/tactics';
import { load, replay } from './common';

type Probe = { id: number; rows: {current: string; deep?: WeirdAction[]; hold?: WeirdAction[] | null}[] };

// Offline only. Check actual board replies after the bot has committed to a
// decision. A safe reply here does not rule out cards, longer tactics or traps.
function threat(s: WeirdState, side: string, includeHidden = false) {
  const end = weirdStatus(s);
  if (end.over) return { kind: end.winner === side ? 'win' : end.winner ? 'loss' : 'draw' };
  if (s.turn === side || s.extra !== null || s.cards?.pendingRevive || isGhostActive(s)) return { kind: 'unknown' };
  // A visible winning response can prove a threat even in fog. Do not infer
  // safety from the absence of one on a partially hidden board.
  for (const move of includeHidden ? reviewBoardMoves(s) : viewMoves(s)) {
    const input = toMoveInput(move);
    const step = playAction(s, input);
    if (!step || step === 'forbidden') continue;
    const reply = weirdStatus(step.state);
    if (reply.over && reply.winner === s.turn) return { kind: 'exposed', reply: input, reason: reply.reason };
  }
  return { kind: (includeHidden || canShowWeirdPublicScore(s)) ? 'clear' : 'unknown' };
}

// Try each distinct available card, including those reachable by replacing
// the first hand slot repeatedly. This searches for a witness, not a proof
// that every hand permutation or multi-action sequence loses.
function cardEscape(initial: WeirdState) {
  const side = initial.turn;
  const tested = new Set<string>();
  const swaps: WeirdAction[] = [];
  let s = initial;
  while (!weirdStatus(s).over) {
    const hand = s.cards![side].hand;
    for (const [index, card] of hand.entries()) {
      if (tested.has(card) || cardBlocked(s, card)) continue;
      tested.add(card);
      for (const targets of cardTargets(s, card, true)) {
        for (const piece of card === 'reinforce' ? ['p','n','b','r','q'] as const : [undefined]) {
          const cast: WeirdAction = { card, hand: index, targets, ...(piece && {piece}) };
          const result = playAction(s,cast);
          if (!result || result === 'forbidden') continue;
          const t = result.state;
          const follow: (WeirdAction | null)[] = t.turn !== side || weirdStatus(t).over ? [null]
            : isGhostActive(t) ? [{ ghost:null }, ...ghostMoves(t).map(ghost => ({ghost}))]
            : legalMoves(t).map(toMoveInput);
          for (const action of follow) {
            const step = action ? playAction(t,action) : result;
            if (!step || step === 'forbidden') continue;
            const after = step.state;
            if (after.turn === side || after.cards?.pendingRevive || isGhostActive(after)) continue;
            const outcome = threat(after, side, true);
            if (['clear','win','draw'].includes(outcome.kind)) {
              return [...swaps,cast,...(action ? [action] : [])];
            }
          }
        }
      }
    }
    const swap = { swap: 0 };
    const step = playAction(s,swap);
    if (!step || step === 'forbidden') break;
    s = step.state;
    swaps.push(swap);
  }
  return undefined;
}

function windowResult(s: WeirdState, actions: WeirdAction[], target: number, side: string, pieceId?: string) {
  let bumps = 0, fake = 0, revealed = false, recast = false;
  for (const a of actions) {
    if (s.weather!.ply >= target && s.extra === null && !s.cards?.pendingRevive) break;
    const step = playAction(s, a);
    assert(step && step !== 'forbidden');
    if ('card' in a && s.turn === side && a.card === 'fog') recast = true;
    if ('ghost' in a && s.turn === side) fake++;
    if (step.events.some(e => e.type === 'bump') && s.turn !== side) bumps++;
    if (step.events.some(e => e.type === 'reveal' && e.piece === pieceId)) revealed = true;
    s = step.state;
  }
  const status = weirdStatus(s);
  const net = s.board.reduce((n,p) => n + (p ? (p.color === side ? 1 : -1) * PIECE_VALUE[p.type] : 0), 0);
  return { outcome: !status.over ? 'live' : !status.winner ? 'draw' : status.winner === side ? 'win' : 'loss',
    net, deltaPly: s.weather!.ply-target, bumps, fake, revealed, recast,
    lostBeforeReveal: !!pieceId && !revealed && !s.board.some(p => p?.id === pieceId) };
}

const [path, probePath, from, stride] = process.argv.slice(2);
const probes: Probe[] = gunzipSync(readFileSync(probePath)).toString().trim().split('\n').map(l => JSON.parse(l));
const pairs = load(path);
assert.equal(pairs.length, 400);
assert.equal(new Set(pairs.map(p => p.seed)).size, 400);
assert.equal(new Set(pairs.map(p => p.rootHash)).size, 400);
assert.equal(probes.length, 384);

for (let index = +from; index < pairs.length; index += +stride) {
  const {id, games, nodes, group, prefix, rootHash, ...meta} = pairs[index];
  const {info, state} = start(id, 3);
  assert.deepEqual({id,...meta}, info);
  assert.equal(nodes,96);
  assert.deepEqual(games.map(g => g.current), ['w','b']);
  const root = replay(state, prefix);
  assert.equal(digest(root), rootHash);
  const status = weirdStatus(root);
  assert(!status.over && root.extra === null && !root.cards?.pendingRevive && !root.cards?.turnCard && !isGhostActive(root));
  const moves = legalMoves(root);
  const paid = cardsCanAct(root);
  const n = moves.length, side = root.turn, visible = canShowWeirdPublicScore(root);
  const spell = group === 'fog' || group === 'reinforce';
  const cut = prefix.length - (group === 'fog' ? 1 : 2);
  const cast = spell ? prefix[cut] : null;
  const piece = cast && 'card' in cast ? cast.piece : undefined;
  const pre = spell ? replay(state, prefix.slice(0, cut)) : null;
  if (spell) {
    assert(cast && 'card' in cast && cast.card === group && pre);
    if (piece) {
      assert.equal(root.cards?.ghost?.color, pre.turn);
      assert.equal(root.cards?.ghost?.turns, REINFORCE_WAIT[piece]);
      assert.equal(root.board.find(p => p?.id === root.cards?.ghost?.pieceId)?.wait, REINFORCE_WAIT[piece]);
    } else assert.deepEqual(root.cards?.fog, { color: pre.turn, left: 5 });
  } else if (group === 'opening') assert.equal(prefix.length, 0);
  else {
    assert(n <= 4 && moves[0]?.kind !== 'pass');
    if (!n) assert(paid);
    assert.equal(group,!n ? 'cardOnly' : status.check ? n === 1 ? 'single' : 'check' : 'limited');
  }
  const probe = probes.find(p => p.id === id);
  if (group !== 'opening') assert.deepEqual(probe?.rows.map(r => r.current), ['w','b']);
  const alternatives = [];
  if (visible && !spell && group !== 'opening') {
    for (const m of moves) {
      const action = toMoveInput(m);
      const result = playAction(root, action);
      if (result && result !== 'forbidden') alternatives.push({action,...threat(result.state,side)});
    }
  }
  const safe = alternatives.find(a => ['win','draw','clear'].includes(a.kind));
  const details = games.map((g, i) => {
    const sample = probe?.rows[i];
    assert(g.lengths.every(k => k > 0 && Number.isInteger(k)) && g.lengths.length <= 192);
    assert.equal(g.lengths.reduce((x,y) => x+y, 0),g.actions.length);
    const first = g.actions.slice(0,g.lengths[0]);
    if (group === 'cardOnly') assert(first.some(a => 'card' in a));
    let s = root;
    const events: Record<string,number> = {};
    for (const a of g.actions) {
      const step = playAction(s,a);
      assert(step && step !== 'forbidden', 'Invalid game '+id);
      for (const e of step.events) {
        const key = e.type === 'card' ? 'card.'+e.card : e.type === 'skill' ? 'skill.'+e.skill : e.type;
        events[key] = (events[key] ?? 0) + 1;
      }
      s = step.state;
    }
    const end = weirdStatus(s);
    assert(end.over || g.lengths.length === 192);
    assert.equal(g.hash,digest(s));
    assert.equal(g.reason,end.over ? end.reason : 'cap');
    assert.equal(g.outcome,!end.over ? 'cap' : !end.winner ? 'draw' : end.winner === g.current ? 'win' : 'loss');
    const stats = { current:g.current, outcome:g.outcome, reason:g.reason, first, actions:g.actions.length,
      events, plies:s.weather!.ply-root.weather!.ply, winner:end.over ? end.winner : null };
    if (pre) {
      const target = pre.weather!.ply + 1 + 2*(piece ? REINFORCE_WAIT[piece] : 5);
      const used = windowResult(root, g.actions, target, pre.turn, root.cards?.ghost?.pieceId);
      if (used.outcome === 'live') assert(used.deltaPly >= 0);
      if (!sample?.hold) assert(!legalMoves(pre).length);
      else assert('from' in sample.hold[0]);
      const held = sample?.hold ? windowResult(pre,sample.hold,target,pre.turn) : null;
      if (held?.outcome === 'live') assert(held.deltaPly >= 0);
      return { ...stats, owner:pre.turn, used, held };
    }
    if (!sample) return stats;
    assert(sample.deep);
    const after = replay(root,first), deeper = replay(root,sample.deep);
    return { ...stats, regular: visible ? threat(after,side) : null,
      deeper: visible ? threat(deeper,side) : null, deep:sample.deep };
  });
  const escape = details.some(d => 'regular' in d && d.regular?.kind === 'exposed') && !safe
    ? cardEscape(root) : undefined;
  console.log(JSON.stringify({ id, group, escape, climate:info.climate, piece, side, n, visible, paid,
    check:status.check, ply:root.weather!.ply, prefix:prefix.length, safe, details }));
}
