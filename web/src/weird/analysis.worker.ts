import { analyseWeird, WEIRD_ANALYSIS_LIMITS, stateFromHintSnapshot, type WeirdAnalysis, type MoveInput, type WeirdHintSnapshot, type WeirdState } from 'shared';

export type WeirdAnalysisRequest =
  | { state: WeirdHintSnapshot; mode: 'hint' | 'public' }
  | { state: WeirdState; mode: 'review'; played?: MoveInput };

export type WeirdAnalysisResponse = WeirdAnalysis & { preview?: true };

self.onmessage = ({ data }: MessageEvent<WeirdAnalysisRequest>) => {
  const state = data.mode === 'review' ? data.state : stateFromHintSnapshot(data.state);
  self.postMessage(analyseWeird(state, {
    mode: data.mode,
    explain: true,
    onPublicPreview: data.mode === 'public' ? result => self.postMessage({ ...result, preview: true }) : undefined,
    played: data.mode === 'review' ? data.played : undefined,
    ...WEIRD_ANALYSIS_LIMITS[data.mode],
  }));
};
