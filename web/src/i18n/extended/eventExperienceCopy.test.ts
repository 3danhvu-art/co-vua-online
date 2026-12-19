import { describe, expect, it } from 'vitest';
import { EVENT_CHALLENGE_FIXTURES, getChallenges } from '../../events/gameContent';
import { languages, type Locale } from '../locale';
import { translateCopy } from './copy';
import { eventExperienceCopy } from './eventExperienceCopy';

const locales = Object.keys(languages) as Locale[];
const params = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort();

describe('event experience copy', () => {
  it.each(locales)('retains all interpolation values in %s', locale => {
    for (const source of Object.keys(eventExperienceCopy)) {
      const translated = translateCopy(locale, source);
      expect(translated.trim(), source).not.toBe('');
      expect(params(translated), source).toEqual(params(source));
      if (locale === 'vi') expect(translated).toBe(source);
      else expect(translated).not.toBe(source);
    }
    expect(translateCopy(locale, 'Đã điểm danh {0}/{1} lần.', 2, 3)).toContain('2/3');
  });

  it.each(locales)('localizes all challenge text without changing IDs or solutions in %s', locale => {
    for (const [eventId, fixtures] of Object.entries(EVENT_CHALLENGE_FIXTURES)) {
      const localized = getChallenges(eventId, locale);
      for (const [index, { id, solution, copy }] of fixtures.entries()) {
        const c = localized[index];
        expect(c.id).toBe(id);
        expect(c.solution).toEqual(solution);
        const display = [c.title, c.description, c.lesson, c.feedback];
        expect(display).toEqual(copy.vi.map(source => translateCopy(locale, source)));
        if (locale !== 'vi') {
          for (const [i, text] of display.entries()) expect(text, id).not.toBe(copy.vi[i]);
        }
      }
    }
  });
});
