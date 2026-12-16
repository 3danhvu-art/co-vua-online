import type { WeirdState } from '../board';
import { MAX_PLAYED } from '../cards/catalog';
import { cardTargets } from '../cards/play';
import type { CardInput } from '../cards/types';
import { advanceWeird, cardBlocked, legalMoves, playAction, toMoveInput, weirdViewStatus } from '../game';
import { MATE } from '../review';
import { checkTurnLoss } from '../turnTactics';
import { canShowWeirdPublicScore } from '../view';
import type { BotTurn } from './levels';

// Called before the keep-value swap policy can discard a tactical card.
// Only the bot's view is available. Do not infer a card from an enemy slot.
export function cardTactic(view: WeirdState, visit: () => boolean): BotTurn | undefined {
  const cards = view.cards;
  if (!cards || cards.turnCard || view.extra !== null || !canShowWeirdPublicScore(view)) return;
  const side = view.turn;
  const {hand, queue, played} = cards[side];
  if (played >= MAX_PLAYED) return;
  const moves = legalMoves(view);
  if (!moves.length) {
    if (queue.length && !weirdViewStatus(view, side).over) {
      const proof = checkTurnLoss(view, undefined, visit);
      if (proof?.kind === 'missedDraw' && proof.alternative) return {actions:proof.alternative, candidates:[]};
    }
    return;
  }

  // Keep this probe small. Other card choices still go through the ordinary search.
  const targets: CardInput[] = [];
  for (const card of ['shorten','cleanse','cool'] as const) {
    const index = hand.indexOf(card);
    if (index < 0 || (card === 'cool' && view.board.filter(Boolean).length > 12) || cardBlocked(view, card)) continue;
    for (const squares of cardTargets(view, card)) targets.push({card, hand:index, targets:squares});
  }
  if (!targets.length) return;
  // Prefer an immediate board win to spending a card. Keep the winning move
  // in candidates so the web client still has its normal hidden-rule fallback.
  for (const input of [undefined, ...targets]) {
    if (!visit()) return;
    const cast = input && playAction(view, input);
    if (input && (!cast || cast === 'forbidden')) continue;
    const state = cast && cast !== 'forbidden' ? cast.state : view;
    if (cast && weirdViewStatus(state, side).over) continue;
    for (const move of legalMoves(state)) {
      if (!visit()) return;
      const end = weirdViewStatus(advanceWeird(state, move, true).state, side);
      if (end.over && end.winner === side) {
        return { actions:input ? [input] : [], candidates:[{move:toMoveInput(move), score:MATE - 1}] };
      }
    }
  }
}
