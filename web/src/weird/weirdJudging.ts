import {
  advanceWeird, MAX_PLAYED, nameOf, parseSquare,
  type MoveInput, type WeirdAnalysis, type WeirdHintSnapshot, type WeirdState, weirdHintSnapshot, weirdLegalMoves,
  weirdStatus, weirdView, weirdMoveGrade, WEIRD_JUDGE_PROFILES, WEIRD_MATE,
} from 'shared';
import type { MoveKind } from '../analysis/judge';

/** Intersection of the two views. Don't even issue a live request through fog, a decoy or a disguised piece. */
export function commonPosition(state: WeirdState): WeirdHintSnapshot | null {
  if (state.cards?.fog || state.cards?.ghost || state.cards?.pendingRevive || state.board.some((piece) => piece?.masked && !piece.known)) return null;
  return weirdHintSnapshot(weirdView(state, state.turn === 'w' ? 'b' : 'w'));
}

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
  if ((project && state.cards?.fog) || !possibleOffer(state, played)) return false;
  const legal = weirdLegalMoves(state);
  if (legal.length < 2) return false;
  const offer = legal.find((m) => m.kind === 'normal' && nameOf(m.from) === played.from && nameOf(m.to) === played.to);
  if (!offer) return false;
  const after = advanceWeird(state, offer, project).state;
  const status = weirdStatus(after);
  if (status.over || !status.check || after.turn === state.turn) return false;
  const replies = weirdLegalMoves(after);
  const offered = state.board[offer.from]!.id;
  return replies.length > 0 && replies.every((take) => {
    if (take.to !== offer.to) return false;
    const { state: next, events } = advanceWeird(after, take, project);
    if (!events.some((event) => event.type === 'capture' && event.target === offered)
      || next.turn !== state.turn || weirdStatus(next).over) return false;
    return weirdLegalMoves(next).some((finish) => {
      const end = weirdStatus(advanceWeird(next, finish, project).state);
      return end.over && end.reason === 'checkmate' && end.winner === state.turn;
    });
  });
}

/** Never punish a move on an unfinished iteration or on a shallower search than the bot. */
export function reviewKind(result: WeirdAnalysis, brilliant: boolean): MoveKind | null {
  if (result.specialActions || result.limitedBy || result.score === null) return null;
  if (brilliant) return 'brilliant';
  const { playedScore, score, depth } = result;
  if (playedScore === undefined || depth === 0) return null;
  if (playedScore === WEIRD_MATE - 1) return 'best'; // Terminal win after this move, not a heuristic.
  if (depth !== WEIRD_JUDGE_PROFILES.browser.review.maxDepth) return null;
  return weirdMoveGrade(score, playedScore);
}

/** An estimate is separate from the full-depth label and requires two completed, consecutive rounds. */
export function reviewEstimate(result: WeirdAnalysis, previous: WeirdAnalysis | undefined): MoveKind | undefined {
  if (!previous || result.depth !== previous.depth + 1 || result.depth < 3
    || result.specialActions || result.limitedBy || result.score === null || !result.review
    || previous.specialActions || previous.limitedBy || !previous.review) return;
  const grade = result.review.kind;
  if (grade !== 'brilliant' && previous.review.kind === grade) return grade;
}
