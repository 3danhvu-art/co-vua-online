import {
  analyseWeird, WEIRD_ANALYSIS_LIMITS, isMoveAction, stateFromHintSnapshot, type MoveInput, type WeirdAction, type WeirdAnalysis, type WeirdHintSnapshot, type WeirdState,
} from 'shared';
import type { MoveKind } from '../analysis/judge';
import { forcedSacrifice, reviewEstimate, reviewKind } from './weirdJudging';

export type WeirdAnalysisRequest =
  | { state: WeirdHintSnapshot; mode: 'hint' | 'public' }
  | { state: WeirdHintSnapshot; mode: 'live'; played: MoveInput }
  | { state: WeirdState; mode: 'review'; played?: WeirdAction; progress?: true };

export type WeirdAnalysisResponse = WeirdAnalysis & { preview?: true };
export type WeirdJudgment = WeirdAnalysis & { kind: MoveKind | null; estimate?: MoveKind };
export type WeirdReviewUpdate = WeirdJudgment & { searching?: true };

self.onmessage = ({ data }: MessageEvent<WeirdAnalysisRequest>) => {
  if (data.mode === 'live') {
    // Never return a score, a line or another classification during human play.
    self.postMessage(forcedSacrifice(stateFromHintSnapshot(data.state), data.played, true));
    return;
  }
  const state = data.mode === 'review' ? data.state : stateFromHintSnapshot(data.state);
  if (data.mode === 'public') {
    self.postMessage(analyseWeird(state, {
      mode: 'public', explain: true, ...WEIRD_ANALYSIS_LIMITS.public,
      onPublicPreview: result => self.postMessage({ ...result, preview: true }),
    }));
    return;
  }
  const played = data.mode === 'review' ? data.played : undefined;
  let previous: WeirdAnalysis | undefined;
  let estimate: MoveKind | undefined;
  const progress = data.mode === 'review'
    ? (iteration: WeirdAnalysis) => {
      estimate = reviewEstimate(iteration, previous);
      previous = iteration;
      if (!data.progress) return;
      const { review: _pending, ...suggestion } = iteration;
      self.postMessage({ ...suggestion, kind: null, searching: true } satisfies WeirdReviewUpdate);
    }
    : undefined;
  const result = analyseWeird(state, {
    mode: data.mode, profile: 'browser', explain: true, played, onIteration: progress, now: () => performance.now(),
  });
  const kind = played && isMoveAction(played) && !result.limitedBy && !result.specialActions
    ? reviewKind(result, forcedSacrifice(state, played, false)) : null;
  self.postMessage({ ...result, kind, estimate: kind ? undefined : estimate } satisfies WeirdJudgment);
};
