import {
  analyseWeird, evaluateWeirdBot, isMoveAction, stateFromHintSnapshot, type MoveInput, type WeirdAction, type WeirdAnalysis, type WeirdHintSnapshot, type WeirdState,
} from 'shared';
import type { MoveKind } from '../analysis/judge';
import { forcedSacrifice, reviewKind } from './weirdJudging';

export type WeirdAnalysisRequest =
  | { state: WeirdHintSnapshot; mode: 'hint' }
  | { state: WeirdHintSnapshot; mode: 'live'; played: MoveInput }
  | { state: WeirdState; mode: 'review'; played?: WeirdAction; progress?: true };

export type WeirdJudgment = WeirdAnalysis & { kind: MoveKind | null };
export type WeirdReviewUpdate = WeirdJudgment & { searching?: true };

self.onmessage = ({ data }: MessageEvent<WeirdAnalysisRequest>) => {
  if (data.mode === 'live') {
    // Never return a score, a line or another classification during human play.
    self.postMessage(forcedSacrifice(stateFromHintSnapshot(data.state), data.played, true));
    return;
  }
  const state = data.mode === 'hint' ? stateFromHintSnapshot(data.state) : data.state;
  const played = data.mode === 'review' ? data.played : undefined;
  const progress = data.mode === 'review' && data.progress
    ? (iteration: WeirdAnalysis) => {
      // Show completed depth and line now; label only the final report.
      self.postMessage({ ...iteration, kind: null, searching: true } satisfies WeirdReviewUpdate);
    }
    : undefined;
  const result = analyseWeird(state, {
    mode: data.mode, profile: 'browser', evaluate: evaluateWeirdBot, played, onIteration: progress, now: () => performance.now(),
  });
  const kind = played && isMoveAction(played) && !result.limitedBy && !result.specialActions
    ? reviewKind(result, forcedSacrifice(state, played, false)) : null;
  self.postMessage({ ...result, kind } satisfies WeirdJudgment);
};
