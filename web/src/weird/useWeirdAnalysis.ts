import { useEffect, useState } from 'react';
import { scoreLabel } from '../analysis/judge';
import { WEIRD_DECISIVE_SCORE, type WeirdState, weirdHintSnapshot, weirdPublicSnapshot } from 'shared';
import type { WeirdAnalysisRequest, WeirdAnalysisResponse } from './analysis.worker';
import type { PublicRequest } from './public.worker';

export type AnalysisMode = 'public' | 'hint';
export type AnalysisResult = WeirdAnalysisResponse | 'error' | undefined;

export function weirdScoreLabel(cp: number) {
  return cp >= WEIRD_DECISIVE_SCORE / 2 ? '+∞' : cp <= -WEIRD_DECISIVE_SCORE / 2 ? '−∞' : scoreLabel({ cp });
}

export function useWeirdAnalysis(state: WeirdState, mode: AnalysisMode, enabled = true): AnalysisResult {
  const [response, setResponse] = useState<{ state: WeirdState; mode: AnalysisMode; result: AnalysisResult }>();
  useEffect(() => {
    if (!enabled) return;
    let worker: Worker | undefined;
    let active = true;
    const finish = (result: AnalysisResult) => {
      if (active) setResponse({ state, mode, result });
      worker?.terminate();
      worker = undefined;
    };
    try {
      worker = mode === 'public'
        ? new Worker(new URL('./public.worker.ts', import.meta.url), { type: 'module' })
        : new Worker(new URL('./analysis.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<WeirdAnalysisResponse>) => {
        if (!active || !worker) return;
        if (data.preview) setResponse({ state, mode, result: data });
        else finish(data);
      };
      worker.onerror = () => finish('error');
      worker.onmessageerror = () => finish('error');
      const request: WeirdAnalysisRequest | PublicRequest = {
        state: mode === 'hint' ? weirdHintSnapshot(state) : weirdPublicSnapshot(state),
        mode,
      };
      worker.postMessage(request);
    } catch {
      finish('error');
    }
    return () => {
      active = false;
      worker?.terminate();
    };
  }, [state, mode, enabled]);

  return enabled && response?.state === state && response.mode === mode ? response.result : undefined;
}
