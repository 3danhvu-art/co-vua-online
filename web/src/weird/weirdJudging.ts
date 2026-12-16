import {
  canShowWeirdPublicScore, type MoveInput, type WeirdAnalysis, type WeirdHintSnapshot, type WeirdState, weirdHintSnapshot,
  weirdView, weirdMoveGrade, WEIRD_JUDGE_PROFILES, WEIRD_MATE,
} from 'shared';
import type { MoveKind } from '../analysis/judge';

export { forcedSacrifice, possibleOffer } from 'shared';

/** Intersection of the two views. Don't even issue a live request through fog, a decoy or a disguised piece. */
export function commonPosition(state: WeirdState): WeirdHintSnapshot | null {
  if (!canShowWeirdPublicScore(state)) return null;
  return weirdHintSnapshot(weirdView(state, state.turn === 'w' ? 'b' : 'w'));
}

function sameMove(a: MoveInput, b: MoveInput) {
  return a.from === b.from && a.to === b.to && a.via === b.via && a.promotion === b.promotion;
}

/** A top move and the played line must have the same score when they start with the same action. */
function comparison(result: WeirdAnalysis) {
  const { best, review, score, playedScore } = result;
  // A proven tactical outcome gets its own explanation. A mate score in
  // both branches alone does not establish that the player made an error.
  if (result.turnProof || result.specialActions || result.limitedBy || result.depth < 1 || score === null
    || playedScore === undefined || playedScore > score || score < -WEIRD_MATE / 2) return;
  if (review && (review.score !== playedScore || !review.line[0]
    || (best && sameMove(best, review.line[0]) && score !== playedScore))) return;
  return weirdMoveGrade(score, playedScore);
}

/** Never punish a move on an unfinished iteration or on a shallower search than the bot. */
export function reviewKind(result: WeirdAnalysis, brilliant: boolean): MoveKind | null {
  const grade = comparison(result);
  if (!grade) return null;
  const { playedScore, depth } = result;
  if (brilliant) return 'brilliant';
  if (playedScore === WEIRD_MATE - 1) return 'best'; // Terminal win after this move, not a heuristic.
  if (depth !== WEIRD_JUDGE_PROFILES.browser.review.maxDepth) return null;
  return grade;
}

/** An estimate is separate from the full-depth label and requires two completed, consecutive rounds. */
export function reviewEstimate(result: WeirdAnalysis, previous: WeirdAnalysis | undefined): MoveKind | undefined {
  if (!previous || result.depth !== previous.depth + 1 || result.depth < 3
    || !result.review || !previous.review || result.review.kind === 'brilliant'
    || previous.review.kind !== result.review.kind) return;
  const grade = comparison(result);
  if (grade && grade === comparison(previous)
    && sameMove(previous.review.line[0], result.review.line[0])) return grade;
}
