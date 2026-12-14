// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { weirdFromFen } from 'shared';
import { useWeirdAnalysis } from './useWeirdAnalysis';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('giữ worker sau điểm tạm, bỏ phản hồi của thế trước và kết thúc sau điểm cuối', () => {
  const instances: MockWorker[] = [];
  class MockWorker {
    constructor() { instances.push(this); }
    postMessage = vi.fn();
    terminate = vi.fn();
    onmessage!: (e: { data: { score: number; preview?: true } }) => void;
  }
  vi.stubGlobal('Worker', MockWorker);
  const state = weirdFromFen('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
  const { result, rerender } = renderHook(s => useWeirdAnalysis(s, 'public'), { initialProps: state });
  const first = instances[0];
  act(() => first.onmessage({ data: { score: 1, preview: true } }));
  expect(result.current).toMatchObject({ score: 1 });
  expect(first.terminate).not.toHaveBeenCalled();
  rerender({ ...state, turn: 'b' });
  expect(first.terminate).toHaveBeenCalledOnce();
  act(() => first.onmessage({ data: { score: 9 } }));
  expect(result.current).toBeUndefined();
  act(() => instances[1].onmessage({ data: { score: 2 } }));
  expect(result.current).toMatchObject({ score: 2 });
  expect(instances[1].terminate).toHaveBeenCalledOnce();
});
