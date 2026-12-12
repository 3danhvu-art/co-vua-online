import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, loadSettings } from './settings';

function store(value?: string): Storage {
  return { getItem: () => value ?? null } as unknown as Storage;
}

describe('loadSettings', () => {
  it('returns defaults for empty storage', () => {
    expect(loadSettings(store())).toEqual(DEFAULT_SETTINGS);
  });
  it('merges a partial saved object over defaults', () => {
    expect(loadSettings(store('{"coords":false,"shake":true}'))).toEqual({ ...DEFAULT_SETTINGS, coords: false });
  });
  it('restores supported icon styles and falls back to Pixel for other values', () => {
    expect(loadSettings(store('{"iconStyle":"default"}')).iconStyle).toBe('default');
    expect(loadSettings(store('{"iconStyle":"unknown"}')).iconStyle).toBe('pixel');
  });
  it('returns defaults for invalid JSON', () => {
    expect(loadSettings(store('{nope'))).toEqual(DEFAULT_SETTINGS);
  });
  it('returns defaults when storage access throws', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); } } as unknown as Storage;
    expect(loadSettings(blocked)).toEqual(DEFAULT_SETTINGS);
  });
});
