import { analyseWeird, stateFromHintSnapshot, type WeirdHintSnapshot, type WeirdState } from 'shared';

export type WeirdAnalysisRequest =
  | { state: WeirdHintSnapshot; mode: 'hint' | 'public' }
  | { state: WeirdState; mode: 'review' };

self.onmessage = ({ data }: MessageEvent<WeirdAnalysisRequest>) => {
  const state = data.mode === 'review' ? data.state : stateFromHintSnapshot(data.state);
  self.postMessage(analyseWeird(state, {
    mode: data.mode,
    explain: true,
    maxDepth: data.mode === 'public' ? 2 : 4,
    maxNodes: data.mode === 'public' ? 384 : 2048,
  }));
};
