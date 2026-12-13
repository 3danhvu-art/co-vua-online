import { useEffect, useState } from 'react';
import { type WeirdAnalysis, type WeirdState, weirdHintSnapshot, weirdPublicSnapshot } from 'shared';
import type { WeirdAnalysisRequest } from './analysis.worker';

export type AnalysisMode = WeirdAnalysisRequest['mode'];
export type AnalysisResult = WeirdAnalysis | 'error' | undefined;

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
      worker = new Worker(new URL('./analysis.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<WeirdAnalysis>) => finish(data);
      worker.onerror = () => finish('error');
      worker.onmessageerror = () => finish('error');
      const request: WeirdAnalysisRequest = mode === 'review' ? { state, mode } : {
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
