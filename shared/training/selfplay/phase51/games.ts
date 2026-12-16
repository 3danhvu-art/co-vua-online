import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { nameOf, parseSquare, type WeirdState } from '../../../src/weird/board';
import { CARD_INFO, DECK_PRESETS } from '../../../src/weird/cards/catalog';
import { advanceWeird, cardBlocked, legalMoves, isGhostActive, newWeirdGame, playAction, weirdHintPosition, weirdStatus, type WeirdAction } from '../../../src/weird/game';
import { evaluateWeirdPosition } from '../../../src/weird/evaluate';
import { orderValue, toMoveInput } from '../../../src/weird/engine';
import { safeHintMoves } from '../../../src/weird/forcing';
import { presetFor, loadoutErrors } from '../../../src/weird/loadout';
import { cardTargets, EFFECTS } from '../../../src/weird/cards/play';
import type { CardInput } from '../../../src/weird/cards/types';
import { attacks } from '../../../src/weird/moves';
import { envOf } from '../../../src/weird/weather/env';
import { ghostMoves } from '../../../src/weird/cards/effects/ghost';
import { deckErrors } from '../../../src/weird/cards/deck';
import { initWeather } from '../../../src/weird/weather';
import { nextInt } from '../../../src/weird/weather/rng';
import { kits } from '../kits';

export const LIMIT = 192;
export const digest = (state: WeirdState) => createHash('sha256').update(JSON.stringify(state, (key, value) => key === 'legacyTiming' ? undefined : value)).digest('hex');

export function start(id: number, cardRules: 2 | 3 = 2) {
  const pair = Math.floor(id / 2);
  const climate = ['ice','lava','disaster'][pair % 3];
  let seed = 8100000 + pair * 1000;
  while (initWeather(seed).kind !== climate) seed++;
  assert(seed < 8101000 + pair * 1000);
  const a = pair % kits.length, b = (a + 1 + Math.floor(pair / kits.length) % (kits.length - 1)) % kits.length;
  const [white, black] = id % 2 ? [b, a] : [a, b];
  const load = { w: presetFor('w', kits[white]), b: presetFor('b', kits[black]) };
  const [w, bDeck] = (Math.floor(pair / 20) + id) % 2 ? [1, 0] : [0, 1];
  const decks = { w: DECK_PRESETS[w].deck, b: DECK_PRESETS[bDeck].deck };
  for (const c of ['w','b'] as const) {
    assert.deepEqual(loadoutErrors(c, load[c]), []);
    assert.deepEqual(deckErrors(decks[c]), []);
  }
  const state = newWeirdGame(load, { seed, decks, cardRules });
  return { info: { id, seed, climate, white, black, wDeck: w }, state };
}

// Thăm dò cả năm loại quân, không chỉ loại được đánh giá tĩnh cao nhất.
function* cards(view: WeirdState, pick: (n: number) => number): Generator<CardInput> {
  if (!view.cards || view.cards.turnCard || view.extra !== null) return;
  const hand = view.cards[view.turn].hand;
  const offset = hand.length ? pick(hand.length) : 0;
  for (let i = 0; i < hand.length; i++) {
    const index = (offset + i) % hand.length, card = hand[index];
    if (cardBlocked(view, card)) continue;
    const targets = cardTargets(view, card);
    const action: CardInput = { card, hand: index, targets: targets[pick(targets.length)] };
    if (card === 'reinforce') {
      action.piece = (['p','n','b','r','q'] as const)[pick(5)];
      if (!EFFECTS[card].accepts!(view, action)) action.piece = 'n';
    }
    if (card === 'cool') action.targets = targets.find(t => {
      const p = view.board[parseSquare(t[0])!];
      return p?.color === view.turn && p.burn;
    }) ?? action.targets;
    if (card === 'revive') {
      const env = envOf(view);
      const danger = new Set(view.board.flatMap((p,i) => p && p.color !== view.turn ? attacks(view.board,i,env) : []));
      action.targets = targets.find(t => danger.has(parseSquare(t[0])!)) ?? action.targets;
    }
    yield action;
  }
}

function* choose(state: WeirdState, ply: number, pick: (n: number) => number): Generator<WeirdAction> {
  const view = weirdHintPosition(state);
  const pending = view.cards?.pendingRevive;
  if (pending) {
    yield { revive: pending.squares.length ? nameOf(pending.squares[pick(pending.squares.length)]) : null };
    return;
  }
  if (isGhostActive(view)) {
    const choices = ghostMoves(view); // Danh sách nước giả hợp lệ hiện cho người chơi.
    if (choices.length) yield { ghost: choices[pick(choices.length)] };
    yield { ghost: null };
    return;
  }
  const moves = legalMoves(view);
  if (ply < 4) {
    const quiet = moves.filter(m => ['normal','double'].includes(m.kind) && !view.board[m.to]);
    if (quiet.length) yield toMoveInput(quiet[pick(quiet.length)]);
  }
  const use = view.cards && (pick(4) === 0 || !moves.length);
  if (use) yield* cards(view, pick);
  const safe = safeHintMoves(view, moves);
  const ranked = safe.map(m => ({ m, score: orderValue(view, m) + pick(90) }))
    .sort((a,b) => b.score - a.score).slice(0, 3);
  // Chấm một lượt trên góc nhìn của bên đi, không nhìn kỹ năng ẩn hoặc RNG tương lai.
  for (const item of ranked) {
    const after = advanceWeird(view, item.m, true).state;
    const status = weirdStatus(after);
    item.score = status.over ? !status.winner ? 0 : status.winner === view.turn ? 100000 : -100000
      : evaluateWeirdPosition(after, view.turn) + pick(35);
  }
  for (const { m } of ranked.sort((a,b) => b.score - a.score)) yield toMoveInput(m);
  if (!use) yield* cards(view, pick);
  for (const m of moves) if (!ranked.some(r => r.m === m)) yield toMoveInput(m);
  // Nếu bóng giả che mất nước bỏ lượt hoặc lá hợp lệ, thử thao tác dự phòng
  // như trên web. Không tìm nước đi trên bàn ẩn.
  if (view.cards?.ghost || view.cards?.fog) {
    const king = view.board.findIndex(p => p?.color === view.turn && p.type === 'k');
    if (king >= 0 && view.extra === null) yield { from: nameOf(king), to: nameOf(king), via: 'pass' };
    for (const [hand, card] of view.cards[view.turn].hand.entries()) {
      if (!CARD_INFO[card].costsMove || cardBlocked(state, card)) continue;
      for (const targets of cardTargets(state, card)) {
        yield card === 'reinforce' ? { card, hand, targets, piece: 'q' } : { card, hand, targets };
      }
    }
  }
}

export function generate(id: number, cardRules: 2 | 3 = 2) {
  const { info, state: initial } = start(id, cardRules);
  let state = initial, rng = info.seed ^ 0x72c3e7d;
  const pick = (n: number) => {
    const [v, next] = nextInt(rng, 0, n - 1);
    rng = next;
    return v;
  };
  const actions: WeirdAction[] = [];
  let rejected = 0;
  while (actions.length < LIMIT && !weirdStatus(state).over) {
    const last = state;
    for (const action of choose(state, actions.length, pick)) {
      const played = playAction(state, action);
      if (!played || played === 'forbidden') { rejected++; continue; }
      actions.push(action);
      state = played.state;
      break;
    }
    if (state === last) break;
  }
  const status = weirdStatus(state);
  return { ...info, actions, rejected, hash: digest(state),
    reason: status.over ? status.reason : actions.length === LIMIT ? 'cap' : 'blocked',
    winner: status.over ? status.winner : null };
}

export type Game51 = ReturnType<typeof generate>;
export function read(path: string): Game51[] {
  return gunzipSync(readFileSync(path)).toString().trim().split('\n').map(l => JSON.parse(l));
}
