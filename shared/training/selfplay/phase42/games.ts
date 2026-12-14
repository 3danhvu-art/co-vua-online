import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { nameOf, parseSquare, type AbilityCode, type WeirdState } from '../../../src/weird/board';
import { orderValue, toMoveInput } from '../../../src/weird/engine';
import { advanceWeird, cardBlocked, legalMoves, newWeirdGame, playAction, weirdHintPosition,
  weirdStatus, withSeen, type WeirdAction } from '../../../src/weird/game';
import { evaluateWeirdPosition } from '../../../src/weird/evaluate';
import { safeHintMoves } from '../../../src/weird/forcing';
import { presetFor, loadoutErrors } from '../../../src/weird/loadout';
import { cardTargets, EFFECTS } from '../../../src/weird/cards/play';
import { ghostMoves } from '../../../src/weird/cards/effects/ghost';
import { deckErrors } from '../../../src/weird/cards/deck';
import type { Deck, CardInput } from '../../../src/weird/cards/types';
import { initWeather } from '../../../src/weird/weather';
import { nextInt } from '../../../src/weird/weather/rng';
import { kits } from '../kits';
import { digest } from '../games';

const groups = ['control', 'combo', 'weather', 'cards', 'special'] as const;
const deck: Deck = ['cool','cleanse','stun','reinforce','timePlus','weaken','supply','expose',
  'cool','cleanse','stun','reinforce','timePlus','weaken','supply','expose','breakTile','shiftTile','fog','shorten'];

export function start(id: number) {
  const pair = Math.floor(id / 2), round = Math.floor(pair / groups.length);
  const group = groups[pair % groups.length];
  const split = round < 300 ? 'train' : round < 400 ? 'validation' : 'test';
  const climate = ['ice','lava','disaster'][pair % 3];
  let seed = 5000000 + pair * 1000;
  while (initWeather(seed).kind !== climate || (group === 'weather' && initWeather(seed).next! > 15)) seed++;
  assert(seed < 5001000 + pair * 1000);
  const combo = group === 'combo';
  const a = combo ? 3 : round % 3, b = combo ? 4 : (a + 1 + Math.floor(round / 3) % 2) % 3;
  const kit = (index: number) => {
    if (!combo) return kits[index];
    // Hoán vị kỹ năng trong cùng bộ, cho phép hai kỹ năng trên một quân.
    const pool = Object.values(kits[index].white).flat();
    let rng = seed + index;
    for (let i = pool.length - 1; i > 0; i--) {
      const [j, next] = nextInt(rng, 0, i);
      rng = next;
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const white: Record<string, AbilityCode[]> = {};
    ['c2','d2','e2','f2','d1','b1','d1','e2'].forEach((sq, i) => (white[sq] ??= []).push(pool[i]));
    return { ...kits[index], white };
  };
  const load = { w: presetFor('w', kit(id % 2 ? b : a)), b: presetFor('b', kit(id % 2 ? a : b)) };
  for (const c of ['w','b'] as const) assert.deepEqual(loadoutErrors(c, load[c]), []);
  const decks = group === 'cards' ? { w: deck, b: deck } : undefined;
  if (decks) assert.deepEqual(deckErrors(deck), []);
  const original = newWeirdGame(load, { seed, decks });
  const clock = { w: { initial: 600, remaining: 600 }, b: { initial: 600, remaining: 600 } };
  const stage = group !== 'special' ? 'opening' : round % 2 ? 'middle' : 'ending';
  // Các thế nhân tạo đối xứng, giữ cờ nhập thành chỉ khi Xe còn ở ô gốc.
  const keep = stage === 'middle' ? 'abdefgh' : round % 4 ? 'bde' : 'aef';
  const board = original.board.map((p, i) => {
    if (!p || stage === 'opening') return p;
    const file = nameOf(i)[0];
    if (p.type === 'p') return keep.includes(file) ? p : null;
    if (p.type === 'k') return p;
    if (stage === 'middle') return 'acdfh'.includes(file) ? p : null;
    return file === keep[0] ? p : null;
  });
  const castling = { wq: !!board[0], wk: !!board[7], bq: !!board[56], bk: !!board[63] };
  const state = withSeen({ ...original, board, castling, cards: original.cards && { ...original.cards, clock } });
  return { info: { id, seed, group, stage, split, climate }, state };
}

export function step(state: WeirdState, action: WeirdAction) {
  const played = playAction(state, action);
  if (!played || played === 'forbidden') return null;
  const { cards } = played.state;
  if (cards?.clock && state.weather!.ply !== played.state.weather!.ply) {
    const side = cards.clock[state.turn];
    const clock = { ...cards.clock, [state.turn]: { ...side, remaining: side.remaining - 5 } };
    played.state = { ...played.state, cards: { ...cards, clock } };
  }
  return played;
}

function* cards(view: WeirdState, pick: (n: number) => number) {
  if (!view.cards || view.cards.turnCard || view.extra !== null) return;
  const hand = view.cards[view.turn].hand;
  const offset = pick(hand.length || 1);
  for (let i = 0; i < hand.length; i++) {
    const index = (offset + i) % hand.length, card = hand[index];
    if (cardBlocked(view, card)) continue;
    const targets = cardTargets(view, card);
    const action: CardInput = { card, hand: index, targets: targets[pick(targets.length)] };
    if (card === 'reinforce') {
      action.piece = (['p','n','b','r','q'] as const)[pick(5)];
      if (!EFFECTS[card].accepts!(view, action)) action.piece = 'n';
    }
    if (card === 'cool') action.targets = targets.find(t => view.board[parseSquare(t[0])!]!.burn) ?? action.targets;
    yield action;
  }
}

function* choose(state: WeirdState, ply: number, pick: (n: number) => number): Generator<WeirdAction> {
  const view = weirdHintPosition(state);
  if (view.cards?.ghost?.color === view.turn) {
    const choices = ghostMoves(view);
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
}

// Đồng hồ dùng thời lượng cố định mỗi lượt. Dừng lấy mẫu khi hết giờ, không suy ra bên thắng.
function outOfTime(state: WeirdState) {
  const clock = state.cards?.clock;
  return !!clock && Math.min(clock.w.remaining, clock.b.remaining) <= 0;
}

export function generate(id: number, maxActions = 192) {
  const { info, state: initial } = start(id);
  let state = initial, rng = info.seed ^ 0x72c3e7d;
  const pick = (n: number) => {
    const [v, next] = nextInt(rng, 0, n - 1);
    rng = next;
    return v;
  };
  const actions: WeirdAction[] = [];
  let rejected = 0;
  while (actions.length < maxActions && !outOfTime(state) && !weirdStatus(state).over) {
    const last = state;
    for (const action of choose(state, actions.length, pick)) {
      const played = step(state, action);
      if (!played) { rejected++; continue; }
      actions.push(action);
      state = played.state;
      break;
    }
    // Không lấy đáp án từ bàn thật khi mọi đề xuất từ góc nhìn đều bị từ chối.
    if (state === last) break;
  }
  const status = weirdStatus(state);
  return { ...info, actions, rejected, hash: digest(state),
    reason: outOfTime(state) ? 'clockCap' : status.over ? status.reason : actions.length === maxActions ? 'cap' : 'blocked',
    winner: !outOfTime(state) && status.over ? status.winner : null };
}

export type Game42 = ReturnType<typeof generate>;

export function replay(game: Game42, maxActions = 192) {
  const { info, state } = start(game.id);
  assert.equal(info.seed, game.seed);
  const states = [state], events: Record<string, number> = {};
  const count = (key: string) => events[key] = (events[key] ?? 0) + 1;
  for (const action of game.actions) {
    const before = states.at(-1)!;
    assert(!outOfTime(before));
    const result = step(before, action);
    assert(result);
    for (const e of result.events) count(e.type === 'ability' ? 'ability.'+e.ability : e.type === 'skill'
      ? 'weather.'+e.skill : e.type === 'card' ? 'card.'+e.card : e.type);
    if ('ghost' in action) count('fake');
    if ('card' in action && action.card === 'reinforce') count('reinforce.'+action.piece);
    if ('card' in action && action.card === 'cool')
      count(before.board[parseSquare(action.targets![0])!]!.burn ? 'cool.burn' : 'cool.cold');
    states.push(result.state);
  }
  const end = states.pop()!;
  assert.equal(digest(end), game.hash);
  const status = weirdStatus(end);
  assert.equal(outOfTime(end) ? 'clockCap' : status.over ? status.reason : game.actions.length === maxActions ? 'cap' : 'blocked', game.reason);
  assert.equal(!outOfTime(end) && status.over ? status.winner : null, game.winner);
  return { states, events, end };
}

export function read(path: string): Game42[] {
  return gunzipSync(readFileSync(path)).toString().trim().split('\n').map(l => JSON.parse(l));
}
