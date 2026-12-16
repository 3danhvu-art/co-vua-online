// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useTurnOrientation } from './useTurnOrientation';

afterEach(() => vi.useRealTimers());

describe('useTurnOrientation', () => {
  it('quay về bên tới lượt sau một nhịp ngắn', () => {
    vi.useFakeTimers();
    const view = renderHook(({ turn }) => useTurnOrientation(turn, true, 450), { initialProps: { turn: 'w' as 'w' | 'b' } });
    expect(view.result.current[0]).toBe('white');
    view.rerender({ turn: 'b' });
    expect(view.result.current[0]).toBe('white');
    act(() => vi.advanceTimersByTime(450));
    expect(view.result.current[0]).toBe('black');
  });

  it('mở lại ván đang tới lượt Đen thì nhìn từ phía Đen ngay', () => {
    const view = renderHook(() => useTurnOrientation('b', true, 450));
    expect(view.result.current[0]).toBe('black');
  });

  it('nút xoay bàn giữ tới khi đổi lượt', () => {
    const view = renderHook(({ turn }) => useTurnOrientation(turn, true), { initialProps: { turn: 'w' as 'w' | 'b' } });
    act(() => view.result.current[1]());
    expect(view.result.current[0]).toBe('black');
    view.rerender({ turn: 'b' });
    expect(view.result.current[0]).toBe('black');
    view.rerender({ turn: 'w' });
    expect(view.result.current[0]).toBe('white');
  });

  it('ngồi đối diện hoặc hết ván thì bàn đứng yên', () => {
    const view = renderHook(({ turn }) => useTurnOrientation(turn, false), { initialProps: { turn: 'w' as 'w' | 'b' } });
    view.rerender({ turn: 'b' });
    expect(view.result.current[0]).toBe('white');
  });
});
