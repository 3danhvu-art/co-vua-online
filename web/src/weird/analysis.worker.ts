import {
  analyseWeird, evaluateWeirdBot, stateFromHintSnapshot, type MoveInput, type WeirdAnalysis, type WeirdHintSnapshot, type WeirdState,
} from 'shared';
import type { MoveKind } from '../analysis/judge';
import { forcedSacrifice, reviewKind } from './weirdJudging';

export type WeirdAnalysisRequest =
  | { state: WeirdHintSnapshot; mode: 'hint' }
  | { state: WeirdHintSnapshot; mode: 'live'; played: MoveInput }
  | { state: WeirdState; mode: 'review'; played?: MoveInput };

export type WeirdJudgment = WeirdAnalysis & { kind: MoveKind | null };

self.onmessage = ({ data }: MessageEvent<WeirdAnalysisRequest>) => {
  if (data.mode === 'live') {
    // Never return a score, a line or another classification during human play.
    self.postMessage(forcedSacrifice(stateFromHintSnapshot(data.state), data.played, true));
    return;
  }
  const state = data.mode === 'hint' ? stateFromHintSnapshot(data.state) : data.state;
  const played = data.mode === 'review' ? data.played : undefined;
  const result = analyseWeird(state, {
    mode: data.mode, interactive: true, evaluate: evaluateWeirdBot, played, now: () => performance.now(),
  });
  const kind = played && !result.limitedBy ? reviewKind(result, forcedSacrifice(state, played, false)) : null;
  self.postMessage({ ...result, kind } satisfies WeirdJudgment);
};
