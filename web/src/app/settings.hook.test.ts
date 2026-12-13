// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from './settings';

afterEach(() => vi.restoreAllMocks());

describe('useSettings', () => {
  it('does not throw when storage is blocked and still sets data attributes', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    renderHook(() => useSettings());
    expect(document.documentElement.dataset.motion).toBe('full');
    expect(document.documentElement.dataset.coords).toBe('on');
    expect(document.documentElement.dataset.moveEffects).toBe('on');
  });
});
