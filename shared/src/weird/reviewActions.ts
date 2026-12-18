import { nameOf, type WeirdState } from './board';
import { CARD_INFO } from './cards/catalog';
import { ghostMoves } from './cards/effects/ghost';
import { cardBlock, cardTargets } from './cards/play';
import type { CardInput } from './cards/types';
import { isBlessAction, isReturnAction, isCardAction, isGhostAction, isGhostActive, isMoveAction, isReviveAction, legalMoves, viewMoves, type WeirdAction } from './game';
import type { WeirdMove } from './moves';

const REINFORCE: NonNullable<CardInput['piece']>[] = ['q', 'r', 'b', 'n', 'p'];

export function sameReviewAction(candidate: WeirdAction, input: WeirdAction): boolean {
  if (isMoveAction(candidate)) return isMoveAction(input) && input.from === candidate.from && input.to === candidate.to
    && input.promotion === candidate.promotion && (!input.via || input.via === candidate.via);
  if (isGhostAction(candidate)) return isGhostAction(input)
    && input.ghost?.from === candidate.ghost?.from && input.ghost?.to === candidate.ghost?.to;
  if (isReviveAction(candidate)) return isReviveAction(input) && input.revive === candidate.revive;
  if (isCardAction(candidate)) return isCardAction(input) && input.card === candidate.card && input.hand === candidate.hand
    && input.piece === candidate.piece && (input.targets ?? []).join(' ') === (candidate.targets ?? []).join(' ');
  if (isBlessAction(candidate)) return isBlessAction(input) && input.bless === candidate.bless;
  if (isReturnAction(candidate)) return isReturnAction(input) && input.returnId === candidate.returnId && input.to === candidate.to;
  return 'swap' in input && input.swap === candidate.swap;
}

/** Xét bàn thật và các ô có thể bấm theo góc nhìn (va chạm Sương Mù / bóng giả).
 *  Sau khi sinh ứng viên, Review luôn xác thực bằng playAction nếu ván có bài. */
export function reviewBoardMoves(state: WeirdState): readonly WeirdMove[] {
  if (state.cards?.pendingRevive) return [];
  const real = legalMoves(state);
  if (!state.cards?.ghost && !state.cards?.fog) return real;
  const unique = new Map<string, WeirdMove>();
  for (const list of [viewMoves(state), real]) {
    for (const move of list) {
      const key = `${move.from}:${move.to}:${move.kind}:${move.promotion ?? ''}`;
      if (!unique.has(key)) unique.set(key, move);
    }
  }
  return [...unique.values()];
}

/** Chỉ các hành động bổ sung nằm trong phạm vi Review: phục sinh, nước giả/bỏ qua, hoặc lá tính nước khi hết nước bàn. */
export function reviewSpecialActions(state: WeirdState): WeirdAction[] {
  const cards = state.cards;
  if (!cards) return [];
  if (cards.pendingRevive?.color === state.turn) {
    return [{ revive: null }, ...cards.pendingRevive.squares.map((sq) => ({ revive: nameOf(sq) }))];
  }
  if (isGhostActive(state)) {
    return [{ ghost: null }, ...ghostMoves(state).map((ghost) => ({ ghost }))];
  }
  if (legalMoves(state).length) return [];
  const out: CardInput[] = [];
  for (const [hand, card] of cards[state.turn].hand.entries()) {
    if (!CARD_INFO[card].costsMove || cardBlock(state, card, true) !== null) continue;
    if (card === 'reinforce') {
      const targets = cardTargets(state, card, true);
      const pawns = cardTargets(state, card, true, 'p');
      for (const piece of REINFORCE) {
        for (const target of piece === 'p' ? pawns : targets) out.push({ card, hand, targets: target, piece });
      }
    } else for (const targets of cardTargets(state, card, true)) out.push({ card, hand, targets });
  }
  return out;
}
