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
  it('defaults motion to full, upgrades legacy system to full, and preserves explicit reduce', () => {
    expect(DEFAULT_SETTINGS.motion).toBe('full');
    expect(loadSettings(store('{"motion":"system"}')).motion).toBe('full');
    expect(loadSettings(store('{"motion":"reduce"}')).motion).toBe('reduce');
    expect(loadSettings(store('{"motion":"full"}')).motion).toBe('full');
  });
  it('returns defaults for invalid JSON', () => {
    expect(loadSettings(store('{nope'))).toEqual(DEFAULT_SETTINGS);
  });
  it('returns defaults when storage access throws', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); } } as unknown as Storage;
    expect(loadSettings(blocked)).toEqual(DEFAULT_SETTINGS);
  });
});
