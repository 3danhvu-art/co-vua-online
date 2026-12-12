import { describe, expect, it } from 'vitest';
import { ABILITY_CODES, ABILITY_INFO } from './catalog';
import { loadoutErrors, PRESETS, presetFor } from './loadout';

describe('bộ trang bị', () => {
  it('mọi bộ có sẵn hợp lệ cho cả hai bên', () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(3);
    for (const preset of PRESETS) {
      expect(loadoutErrors('w', presetFor('w', preset)), preset.id).toEqual([]);
      expect(loadoutErrors('b', presetFor('b', preset)), preset.id).toEqual([]);
    }
  });

  const base = PRESETS[0].white;
  it('Vua không bắt buộc mang ability (luật 2026-12-12)', () => {
    expect(loadoutErrors('w', { ...base, e1: [], g1: ['quick'] })).toEqual([]);
  });
  it.each([
    ['7 ability', { ...base, b1: [] }],
    ['một ability ở hai quân', { ...base, b1: ['shield'] }],
    ['3 tốt', { ...base, f2: [], c1: ['break'] }],
    ['Vua mang 2 ability', { ...base, e1: ['quick', 'jump'], b1: [] }],
    ['Vua mang Shield', { ...base, e1: ['shield'], d1: ['quick'] }],
    ['quân có 3 ability', { ...base, b1: [], d1: [], a1: ['castle', 'jump', 'shield'] }],
    ['ô không có quân mình', { ...base, b1: [], e4: ['jump'] }],
  ] as const)('%s: đúng một lỗi', (_label, loadout) => {
    expect(loadoutErrors('w', loadout)).toHaveLength(1);
  });

  it('danh mục có 11 ability đúng tên', () => {
    expect(ABILITY_CODES).toHaveLength(11);
    expect(ABILITY_CODES.map((code) => ABILITY_INFO[code].name)).toEqual([
      'Shield', 'Break', 'Jump', 'Pawn Boom', 'Pushing Confident', 'Zombie',
      'Force Castle', 'Struggle Round', 'Quick Feet', 'Fear Sacrifice', 'Bash Push',
    ]);
  });
});
