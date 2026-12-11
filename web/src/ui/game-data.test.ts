import { ABILITY_CODES, ABILITY_INFO } from 'shared';
import { describe, expect, it } from 'vitest';
import { ABILITY } from './game-data';

describe('ABILITY display data', () => {
  it('khớp 11 ability của shared', () => {
    expect(Object.keys(ABILITY).sort()).toEqual([...ABILITY_CODES].sort());
    for (const code of ABILITY_CODES) expect(ABILITY[code].name).toBe(ABILITY_INFO[code].name);
  });
  it('mỗi ability có ký hiệu riêng', () => {
    const marks = ABILITY_CODES.map((c) => ABILITY[c].mark);
    expect(new Set(marks).size).toBe(11);
    expect(marks).toEqual(['S', 'Br', 'J', 'B', 'P', 'Z', 'FC', 'SR', 'Q', 'F', 'BP']);
  });
});
