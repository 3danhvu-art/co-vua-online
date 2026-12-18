import { describe, expect, it } from 'vitest';
import { ABILITY_CODES, ABILITY_INFO, EXCLUSIVE, LEGACY_ABILITY_CODES, NOT_ON_KING } from './catalog';
import type { AbilityCode } from './board';
import type { Loadout } from './game';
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
    expect(LEGACY_ABILITY_CODES).toHaveLength(11);
    expect(LEGACY_ABILITY_CODES.map((code) => ABILITY_INFO[code].name)).toEqual([
      'Shield', 'Break', 'Jump', 'Pawn Boom', 'Pushing Confident', 'Zombie',
      'Force Castle', 'Struggle Round', 'Quick Feet', 'Fear Sacrifice', 'Bash Push',
    ]);
  });

  it('danh mục đầy đủ có 17 mã: 11 mã cũ đứng đầu, 6 mã mới theo thứ tự', () => {
    expect(ABILITY_CODES).toHaveLength(17);
    expect(ABILITY_CODES.slice(0, 11)).toEqual(LEGACY_ABILITY_CODES);
    expect(ABILITY_CODES.slice(11)).toEqual(['rebound', 'swap', 'bless', 'rest', 'scout', 'gambler']);
    expect(ABILITY_CODES.slice(11).map((code) => ABILITY_INFO[code].name)).toEqual([
      'Phản Chấn', 'Dịch Chuyển', 'Ban Phước', 'Nghỉ Cái Đã', 'Trinh Thám', 'Con Bạc',
    ]);
    expect(ABILITY_CODES.slice(11).map((code) => ABILITY_INFO[code].category)).toEqual([
      'turn', 'range', 'buff', 'turn', 'range', 'range',
    ]);
    expect(EXCLUSIVE).toEqual([['rest', 'zombie'], ['scout', 'gambler']]);
    expect(NOT_ON_KING).toEqual(['scout', 'gambler', 'swap']);
  });
});

describe('luật nạp kỹ năng mới (ruleset 4)', () => {
  const base = PRESETS[0].white; // c2 boom, d2 zombie, e2 bash, f2 break, e1 quick, d1 shield, a1 castle, b1 jump
  const sans = (loadout: Loadout, ...squares: string[]): Record<string, readonly AbilityCode[]> =>
    Object.fromEntries(Object.entries(loadout).filter(([sq]) => !squares.includes(sq)));

  it('không có ruleset: mã mới bị coi như ability không tồn tại', () => {
    expect(loadoutErrors('w', { ...base, b1: ['bless'] })).toEqual(['Quân ở b1 có ability không tồn tại.']);
  });
  it('ruleset 4: bộ 8 kỹ năng có 3 mã mới hợp lệ, cả hai màu', () => {
    const w: Loadout = { ...sans(base, 'b1', 'a1', 'd1'), b1: ['bless'], a1: ['rebound'], d1: ['swap'] };
    expect(loadoutErrors('w', w, 4)).toEqual([]);
    const b: Loadout = { c7: ['boom'], d7: ['zombie'], e7: ['bash'], f7: ['break'], e8: ['quick'], b8: ['bless'], a8: ['rebound'], d8: ['swap'] };
    expect(loadoutErrors('b', b, 4)).toEqual([]);
  });
  it('Nghỉ Cái Đã không lắp chung Zombie', () => {
    const loadout: Loadout = { ...sans(base, 'd2', 'b1'), d2: ['zombie', 'rest']};
    expect(loadoutErrors('w', loadout, 4)).toEqual(['Nghỉ Cái Đã không lắp chung với Zombie.']);
  });
  it('Trinh Thám không lắp chung Con Bạc', () => {
    const loadout: Loadout = { ...sans(base, 'd2', 'b1'), d2: ['scout', 'gambler']};
    expect(loadoutErrors('w', loadout, 4)).toEqual(['Trinh Thám không lắp chung với Con Bạc.']);
  });
  it.each([['scout', 'Trinh Thám'], ['gambler', 'Con Bạc'], ['swap', 'Dịch Chuyển']] as const)(
    'Vua không lắp %s',
    (code, name) => {
      const loadout: Loadout = { ...sans(base, 'e1', 'd1'), e1: [code], d1: ['shield'] };
      expect(loadoutErrors('w', loadout, 4)).toContain(`Vua không lắp được ${name}.`);
    },
  );
  it('Vua lắp Ban Phước hợp lệ', () => {
    expect(loadoutErrors('w', { ...sans(base, 'e1'), e1: ['bless'] }, 4)).toEqual([]);
  });
});
