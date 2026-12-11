import { analyseWeird, stateFromHintSnapshot, type WeirdHintSnapshot, type WeirdState } from 'shared';

export type WeirdAnalysisRequest =
  | { state: WeirdHintSnapshot; mode: 'hint' }
  | { state: WeirdState; mode: 'review' };

self.onmessage = ({ data }: MessageEvent<WeirdAnalysisRequest>) => {
  const state = data.mode === 'hint' ? stateFromHintSnapshot(data.state) : data.state;
  self.postMessage(analyseWeird(state, { mode: data.mode }));
};
