import { describe, expect, it } from 'vitest';
import { type Locale, languages } from '../i18n/locale';
import { dialogueLine } from './dialogue';
import { KIND_ORDER } from './judge';

const context = { opening: null, check: null, quietStreak: 0, variation: 0 };

describe('analysis dialogue', () => {
  it.each(Object.keys(languages) as Locale[])('offers the full range of distinct variants for %s', (locale) => {
    for (const kind of KIND_ORDER) {
      const count = kind === 'book' ? 6 : 5;
      const opening = kind === 'book' ? 'Sicilian Defense: Najdorf Variation' : null;
      const lines = Array.from({ length: count }, (_, variation) => dialogueLine(locale, { ...context, kind, opening, variation }));
      expect(new Set(lines).size).toBe(count);
      if (opening) expect(lines.every((line) => line.includes(opening))).toBe(true);
    }
    for (const check of ['direct', 'discovered', 'double', 'mate'] as const) {
      const lines = Array.from({ length: 3 }, (_, variation) => dialogueLine(locale, { ...context, kind: 'good', check, variation }));
      expect(new Set(lines).size).toBe(3);
    }
  });

  it('uses an opening-specific idea when the family is known', () => {
    expect(dialogueLine('en-US', { ...context, kind: 'book', opening: 'Sicilian Defense: Najdorf Variation' }))
      .toContain('different lines');
    expect(dialogueLine('en-US', { ...context, kind: 'book', opening: 'Caro-Kann Defense' }))
      .toContain('solid position');
    expect(dialogueLine('en-US', { ...context, kind: 'book', opening: 'Réti Opening' }))
      .toContain('Réti Opening');
  });

  it('adds a quiet line on the fourth ordinary move and prioritizes check', () => {
    expect(dialogueLine('vi', { ...context, kind: 'good', quietStreak: 3 }))
      .toBe(dialogueLine('vi', { ...context, kind: 'good' }));
    expect(dialogueLine('vi', { ...context, kind: 'good', quietStreak: 4 })).toMatch(/quãng yên/);
    expect(dialogueLine('vi', { ...context, kind: 'good', quietStreak: 4, check: 'direct' }))
      .toBe(dialogueLine('vi', { ...context, kind: 'good', check: 'direct' }));
  });
});
