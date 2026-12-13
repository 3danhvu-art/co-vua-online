import { analyseWeird, stateFromHintSnapshot, type MoveInput, type WeirdHintSnapshot, type WeirdState } from 'shared';

export type WeirdAnalysisRequest =
  | { state: WeirdHintSnapshot; mode: 'hint' | 'public' }
  | { state: WeirdState; mode: 'review'; played?: MoveInput };

self.onmessage = ({ data }: MessageEvent<WeirdAnalysisRequest>) => {
  const state = data.mode === 'review' ? data.state : stateFromHintSnapshot(data.state);
  self.postMessage(analyseWeird(state, {
    mode: data.mode,
    explain: true,
    played: data.mode === 'review' ? data.played : undefined,
    maxDepth: data.mode === 'public' ? 2 : data.mode === 'review' ? 5 : 4,
    maxNodes: data.mode === 'public' ? 384 : data.mode === 'review' ? 4096 : 2048,
  }));
};
