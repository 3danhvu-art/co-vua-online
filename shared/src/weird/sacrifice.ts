import { nameOf, parseSquare, type WeirdState } from './board';
import { MAX_PLAYED } from './cards/catalog';
import { advanceWeird, legalMoves, weirdStatus, type MoveInput } from './game';
import type { WeirdHintSnapshot } from './view';

/** Restrict live analysis to a non-pawn offered on an empty square. No hidden card responses. */
export function possibleOffer(state: WeirdHintSnapshot, move: MoveInput) {
  const from = parseSquare(move.from);
  const to = parseSquare(move.to);
  const piece = from !== null && state.board[from];
  const opponent = state.turn === 'w' ? 'b' : 'w';
  return !!piece && piece.color === state.turn && ['n', 'b', 'r', 'q'].includes(piece.type)
    && to !== null && !state.board[to] && !move.promotion && (!move.via || move.via === 'normal')
    && state.extra === null && !state.cards?.ghost && !state.cards?.pendingRevive
    && (!state.cards || state.cards[opponent].played >= MAX_PLAYED);
}

/**
 * Conservative Weird-only brilliant: a checking sacrifice that *must* be accepted and every
 * acceptance allows immediate checkmate. Neither a high static score nor a weather win qualifies.
 * Live: public projection only. Review: actual board, including the real weather sequence.
 */
export function forcedSacrifice(state: WeirdState, played: MoveInput, project: boolean): boolean {
  if (state.cards?.fog || !possibleOffer(state, played)) return false;
  const legal = legalMoves(state);
  if (legal.length < 2) return false;
  const offer = legal.find((m) => m.kind === 'normal' && nameOf(m.from) === played.from && nameOf(m.to) === played.to);
  if (!offer) return false;
  const after = advanceWeird(state, offer, project).state;
  const status = weirdStatus(after);
  if (status.over || !status.check || after.turn === state.turn || after.board[offer.to]?.id !== state.board[offer.from]?.id) return false;
  const replies = legalMoves(after);
  const offered = state.board[offer.from]!.id;
  return replies.length > 0 && replies.every((take) => {
    if (take.to !== offer.to) return false;
    const { state: next, events } = advanceWeird(after, take, project);
    if (!events.some((event) => event.type === 'capture' && event.target === offered)
      || next.turn !== state.turn || weirdStatus(next).over) return false;
    return legalMoves(next).some((finish) => {
      const end = weirdStatus(advanceWeird(next, finish, project).state);
      return end.over && end.reason === 'checkmate' && end.winner === state.turn;
    });
  });
}
