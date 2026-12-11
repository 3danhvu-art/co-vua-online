import { analyseWeird, type WeirdState } from 'shared';

export type WeirdAnalysisRequest = { state: WeirdState; mode: 'hint' | 'review' };

self.onmessage = ({ data }: MessageEvent<WeirdAnalysisRequest>) => {
  self.postMessage(analyseWeird(data.state, { mode: data.mode }));
};
