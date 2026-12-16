import type { WeirdState } from './board';
import { MAX_PLAYED } from './cards/catalog';
import { cardTargets } from './cards/play';
import { plyOf } from './cards/state';
import {
  cardBlocked, isGhostActive, isMoveAction, legalMoves, playAction, toMoveInput, viewMoves,
  weirdStatus, type WeirdAction,
} from './game';
import { reviewBoardMoves, reviewSpecialActions, sameReviewAction } from './reviewActions';

type Mode = 'defense' | 'reply' | 'hand' | 'visibleBoard';
type Visit = () => boolean;
type Turn = { actions: WeirdAction[]; state: WeirdState };
const incomplete = Symbol('incomplete turn');

// The defender gets even real moves missing from the view. A winning reply
// needs a playable witness from the attacker's view. A live bot never tries
// cards from the opponent's masked hand.
function* choices(s: WeirdState, mode: Mode): Generator<WeirdAction> {
  const cards = s.cards!;
  if (cards.pendingRevive) {
    yield* reviewSpecialActions(s);
    return;
  }
  if (isGhostActive(s)) yield* reviewSpecialActions(s);
  else for (const m of mode === 'defense' ? reviewBoardMoves(s) : viewMoves(s)) yield toMoveInput(m);
  if (mode === 'visibleBoard') return;

  const { hand, queue, played } = cards[s.turn];
  if (!cards.turnCard && played < MAX_PLAYED && s.extra === null) {
    // Try terrain changes before high-branching cards such as Reinforce.
    const indices = [...hand.keys()].sort((a,b) => Number(hand[b] === 'shorten') - Number(hand[a] === 'shorten'));
    for (const index of indices) {
      const card = hand[index];
      if (cardBlocked(s, card)) continue;
      for (const targets of cardTargets(s, card, true)) {
        if (card === 'reinforce') {
          for (const piece of ['p','n','b','r','q'] as const) yield { card, hand: index, targets, piece };
        } else yield { card, hand: index, targets };
      }
    }
  }
  if (queue.length && mode !== 'hand') {
    for (const swap of hand.keys()) yield { swap };
    yield { swap: 'drop' };
  }
}

function* turns(s: WeirdState, mode: Mode, visit: Visit, path: WeirdAction[] = [],
  seen = new Set<string>(), target?: WeirdAction): Generator<Turn> {
  let valid = false;
  for (const action of choices(s, mode)) {
    if (!visit()) throw incomplete;
    const step = playAction(s, action);
    if (!step || step === 'forbidden') continue;
    valid = true;
    const state = step.state, actions = [...path, action];
    // A skipped opponent turn may return control to the same player.
    if (state.turn !== s.turn || plyOf(state) !== plyOf(s) || weirdStatus(state).over) yield { actions, state };
    else {
      // Swaps and free casts use sameTurn: previous history is unchanged.
      // Merge identical hands reached in different orders, but never merge
      // the played branch with an alternative. Rook moves start a new history.
      const sameTurn = 'swap' in action || 'card' in action;
      if (sameTurn && s.cards![s.turn].queue.length) {
        const actual = target && sameReviewAction(actions[0], target);
        const key = JSON.stringify([actual, state.cards, state.board, state.weather]);
        if (seen.has(key)) continue;
        seen.add(key);
      }
      yield* turns(state, mode, visit, actions, sameTurn ? seen : new Set<string>(), target);
    }
  }
  if (!valid) throw incomplete;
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
  const modes: Mode[] = bot ? ['visibleBoard'] : state.cards![state.turn].queue.length ? ['hand', 'reply'] : ['reply'];
  for (const mode of modes) {
    for (const reply of turns(state, mode, visit)) {
      const result = weirdStatus(reply.state);
      if (result.over && result.winner === state.turn) return reply.actions;
    }
  }
  return null;
}

export type TurnProof = {
  kind: 'forcedLoss' | 'missedDraw' | 'savedDraw' | 'escape';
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
    for (const line of turns(root, 'defense', visit, [], new Set(), target)) {
      const actual = target && sameReviewAction(line.actions[0], target);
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
