import type { WeirdState } from './board';
import { CARD_INFO, MAX_PLAYED } from './cards/catalog';
import { cardTargets } from './cards/play';
import { plyOf } from './cards/state';
import {
  cardBlocked, isGhostActive, isMoveAction, legalMoves, playAction, toMoveInput, viewMoves,
  weirdStatus, type WeirdAction,
} from './game';
import { reviewBoardMoves, reviewSpecialActions, sameReviewAction } from './reviewActions';

type Mode = 'defense' | 'reply' | 'hand' | 'visibleBoard' | 'distinct';
type Visit = () => boolean;
type Turn = { actions: WeirdAction[]; state: WeirdState };
const incomplete = Symbol('incomplete turn');

// The defender gets even real moves missing from the view. A winning reply
// needs a playable witness from the attacker's view. A live bot never tries
// cards from the opponent's masked hand.
function* choices(s: WeirdState, mode: Mode, tested?: Set<string>): Generator<WeirdAction> {
  const cards = s.cards!;
  if (cards.pendingRevive) {
    yield* reviewSpecialActions(s);
    return;
  }
  // A fake changes only the decoy, never the true board. With an exhausted
  // defending hand, no skip and no repetition, the terminal result is identical.
  if (mode === 'distinct' && isGhostActive(s)) {
    yield { ghost: null };
    return;
  }
  if (isGhostActive(s)) yield* reviewSpecialActions(s);
  else if (!tested?.has('board') || cards.turnCard) {
    for (const m of mode === 'defense' ? reviewBoardMoves(s) : viewMoves(s)) yield toMoveInput(m);
    tested?.add('board');
  }
  if (mode === 'visibleBoard') return;

  const { hand, queue, played } = cards[s.turn];
  if (!cards.turnCard && played < MAX_PLAYED && s.extra === null) {
    // Try terrain changes before high-branching cards such as Reinforce.
    const indices = [...hand.keys()].sort((a,b) => Number(hand[b] === 'shorten') - Number(hand[a] === 'shorten'));
    for (const index of indices) {
      const card = hand[index];
      if (tested?.has(card) || cardBlocked(s, card)) continue;
      tested?.add(card);
      for (const targets of cardTargets(s, card, true)) {
        if (card === 'reinforce') {
          for (const piece of ['p','n','b','r','q'] as const) yield { card, hand: index, targets, piece };
        } else yield { card, hand: index, targets };
      }
    }
  }
  if (mode === 'distinct') {
    if (!cards.turnCard && played < MAX_PLAYED && queue.length) yield { swap: 0 };
    return;
  }
  if (queue.length && mode !== 'hand') {
    for (const swap of hand.keys()) yield { swap };
    yield { swap: 'drop' };
  }
}

// Between placing a reinforcement and its mandatory fake, the remaining
// hand can only matter at checkmate (cardsCanAct tests paid card types).
// With no more swaps, draws, repetition or extra turns, keep one copy of
// each such type. Never change the actual hand used for playAction.
function handKey(state: WeirdState) {
  const cards = state.cards!;
  const side = cards[state.turn];
  if (!cards.turnCard || !isGhostActive(state) || side.queue.length || cards.bonusAt <= plyOf(state) + 2
      || cards.skipTurns.w || cards.skipTurns.b || cards.reviveWatches.length
      || state.board.some(p => p?.abilities.includes('struggle')) || new Set(state.seen).size !== state.seen.length) return cards;
  const weather = state.weather;
  const horizon = plyOf(state) + 2;
  const noTiles = !weather || (!weather.tiles.length && (weather.next ?? Infinity) > horizon
    && (weather.plan?.at ?? Infinity) > horizon && (weather.pending?.at ?? Infinity) > horizon);
  const paid = [...new Set(side.hand.filter(card => CARD_INFO[card].costsMove
    && !(noTiles && (card === 'breakTile' || card === 'shiftTile'))))].sort();
  return { ...cards, [state.turn]: { ...side, hand: paid }, grouped: true };
}

function* turns(s: WeirdState, mode: Mode, visit: Visit, path: WeirdAction[] = [],
  seen = new Set<string>(), target?: WeirdAction): Generator<Turn> {
  let valid = false;
  for (const action of choices(s, mode, mode === 'distinct' ? seen : undefined)) {
    if (!visit()) throw incomplete;
    const step = playAction(s, action);
    if (!step || step === 'forbidden') continue;
    valid = true;
    const state = step.state, actions = [...path, action];
    if (mode === 'distinct' && 'swap' in action && weirdStatus(state).over) throw incomplete;
    // A skipped opponent turn may return control to the same player.
    if (state.turn !== s.turn || plyOf(state) !== plyOf(s) || weirdStatus(state).over) yield { actions, state };
    else {
      // Swaps and free casts use sameTurn: previous history is unchanged.
      // Merge identical hands reached in different orders, but never merge
      // the played branch with an alternative. Rook moves start a new history.
      const sameTurn = 'swap' in action || 'card' in action;
      if (mode !== 'distinct' && sameTurn && (s.cards![s.turn].queue.length || (mode === 'defense' && target && isGhostActive(state)))) {
        const actual = target && sameReviewAction(actions[0], target);
        const key = JSON.stringify([actual, mode === 'defense' && target ? handKey(state) : state.cards, state.board, state.weather]);
        if (seen.has(key)) continue;
        seen.add(key);
      }
      yield* turns(state, mode, visit, actions, sameTurn ? seen : new Set<string>(), target);
    }
  }
  if (!valid && !(mode === 'distinct' && path.length && 'swap' in path[path.length - 1])) throw incomplete;
}

// On the last attacking turn, only one card can be cast. When the defender
// has spent every card, the attacker's remaining hand cannot affect a win.
// Reach each queued card via slot zero and try its targets once. Preserve the
// full tree whenever a swap might change a draw, a hidden view or a subturn.
function distinctReplies(root: WeirdState, s: WeirdState) {
  const cards = s.cards!;
  if (cards[root.turn].played < MAX_PLAYED || cards.pendingRevive || cards.ghost || cards.fog
      || cards.skipTurns.w || cards.skipTurns.b || cards.reviveWatches.length || s.extra !== null
      || !legalMoves(s).length || s.board.some(p => p && (p.masked || p.abilities.includes('struggle')
        || p.abilities.includes('castle')))) return false;
  // With both hands exhausted only a board move remains. A swap may draw
  // but cannot win, and checkmate/weather take precedence over repetition.
  return cards[s.turn].played >= MAX_PLAYED || (cards[s.turn].hand.length > 0 &&
    new Set(s.seen).size === s.seen.length);
}

function winningReply(root: WeirdState, state: WeirdState, visit: Visit, bot: boolean, preferred?: WeirdAction) {
  const end = weirdStatus(state);
  if (end.over) return end.winner && end.winner !== root.turn ? [] : null;
  if (state.turn === root.turn) return null;
  // Nearby defenses often lose to the same move. Validate it again against
  // the new view and real rules, never reuse the outcome.
  if (preferred && isMoveAction(preferred) && viewMoves(state).some(m => sameReviewAction(toMoveInput(m), preferred))) {
    if (!visit()) throw incomplete;
    const step = playAction(state, preferred);
    if (step && step !== 'forbidden') {
      const result = weirdStatus(step.state);
      if (result.over && result.winner === state.turn) return [preferred];
    }
  }
  // Try the cards already in hand before expanding swaps after each cast.
  // If this fails we still need the full queue tree to certify an escape.
  const modes: Mode[] = bot ? ['visibleBoard'] : distinctReplies(root, state) ? ['distinct'] : state.cards![state.turn].queue.length ? ['hand', 'reply'] : ['reply'];
  for (const mode of modes) {
    for (const reply of turns(state, mode, visit)) {
      const result = weirdStatus(reply.state);
      if (result.over && result.winner === state.turn) return reply.actions;
    }
  }
  return null;
}

export type TurnProof = {
  kind: 'forcedLoss' | 'missedDraw' | 'savedDraw' | 'escape' | 'continuation';
  defense: WeirdAction[];
  reply: WeirdAction[];
  alternative?: WeirdAction[];
};

// "Forced" is universal over completed defenses, including all continuations
// of the played action. A timeout, a free card alone or an untested turn
// cannot establish it. For bot use only a draw by swaps is actionable.
export function checkTurnLoss(root: WeirdState, played: WeirdAction | undefined, visit: Visit): TurnProof | undefined {
  if (!root.cards || weirdStatus(root).over) return;
  const bot = !played;
  // Resolve ambiguous castling exactly as playAction does.
  const target = played && isMoveAction(played) && !played.via
    ? [...viewMoves(root), ...legalMoves(root)].map(toMoveInput).find(m => sameReviewAction(m, played))
    : played;
  let preferred: WeirdAction | undefined;
  let loss: TurnProof | undefined;
  let saved: WeirdAction[] | undefined;
  let delayed: WeirdAction[] | undefined;
  let draw: WeirdAction[] | undefined;
  let escape: WeirdAction[] | undefined;
  try {
    // A swap can leave a safe move. Judge a later mistake at its own
    // replay step. Without such a witness, still check every defense.
    if (target && 'swap' in target && root.cards[root.turn].played >= MAX_PLAYED) {
      if (!visit()) return;
      const step = playAction(root, target);
      if (!step || step === 'forbidden') return;
      if (!weirdStatus(step.state).over) {
        for (const line of turns(step.state, 'visibleBoard', visit)) {
          if (!weirdStatus(line.state).over && !winningReply(root, line.state, visit, false))
            return { kind: 'continuation', defense: [target, ...line.actions], reply: [] };
        }
      }
    }
    for (const line of turns(root, 'defense', visit, [], new Set(), target)) {
      const actual = target && sameReviewAction(line.actions[0], target);
      if (loss && loss.defense.length === 1 && escape) break;
      const reply = winningReply(root, line.state, visit, bot, preferred);
      if (reply?.length === 1) preferred = reply[0];
      if (reply) {
        if (reply.length && !delayed) delayed = [...line.actions, ...reply];
        if ((bot || actual) && (!loss || !loss.reply.length)) {
          loss = { kind: 'forcedLoss', defense: line.actions, reply };
        }
        continue;
      }
      const result = weirdStatus(line.state);
      if (result.over && result.winner === null) {
        if (actual) saved = line.actions;
        if (!bot || line.actions.every(a => 'swap' in a)) draw = line.actions;
      } else {
        if (bot || actual) return;
        escape ??= line.actions;
      }
    }
  } catch (error) {
    if (error !== incomplete) throw error;
    return;
  }
  if (saved) return escape ? undefined : { kind: 'savedDraw', defense: saved, reply: [] };
  if (!loss) return;
  if (escape) return { ...loss, kind: 'escape', alternative: escape };
  if (draw) return { ...loss, kind: 'missedDraw', alternative: draw };
  if (!loss.reply.length && delayed) loss.alternative = delayed;
  return loss;
}
