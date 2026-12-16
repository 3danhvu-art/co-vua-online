import { analyseWeird, stateFromHintSnapshot, WEIRD_ANALYSIS_LIMITS, type WeirdHintSnapshot } from 'shared';

// The shared meter accepts only the intersection of both views. Never send full review states here.
export type PublicRequest = { mode: 'public'; state: WeirdHintSnapshot };

self.onmessage = ({ data }: MessageEvent<PublicRequest>) => {
  const result = analyseWeird(stateFromHintSnapshot(data.state), {
    mode: 'public', explain: true, ...WEIRD_ANALYSIS_LIMITS.public,
    onPublicPreview: preview => {
      if (preview.depth > 0) self.postMessage({ ...preview, preview: true });
    },
  });
  // During play a private card may be the only legal response. The board-only
  // projection cannot pronounce a terminal result. The game supplies actual results.
  self.postMessage(!result.depth && !result.best ? { ...result, score: null } : result);
};
