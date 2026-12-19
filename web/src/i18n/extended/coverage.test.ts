import { describe, expect, it } from 'vitest';
import inventory from './inventory.json';
import index from './index.json';
import enUS from './en-US.json';
import enGB from './en-GB.json';
import de from './de.json';
import zhCN from './zh-CN.json';
import zhTW from './zh-TW.json';
import { translateContent, translateCopy } from './copy';

const parameters = (text: string) => (text.match(/\{\d+\}/g) ?? []).sort();

describe('extended locale coverage', () => {
  it('maps every source and keeps every placeholder in all authored languages', () => {
    const keys = inventory.map(({ id }) => id).sort();
    expect(new Set(keys).size).toBe(keys.length);
    expect(Object.keys(index)).toHaveLength(keys.length);
    for (const [locale, texts] of Object.entries({ 'en-US': enUS, 'en-GB': { ...enUS, ...enGB }, de, 'zh-CN': zhCN, 'zh-TW': zhTW })) {
      expect(Object.keys(texts).sort(), locale).toEqual(keys);
      for (const { id, source } of inventory) {
        const value = (texts as Record<string, string>)[id];
        expect(value.trim(), locale + ' / ' + id).not.toBe('');
        expect(parameters(value), locale + ' / ' + id).toEqual(parameters(source));
      }
    }
  });

  it('localizes user-facing data without translating IDs, routes, or asset URLs', () => {
    const result = translateContent('de', { id: 'Pháp lý', label: 'Pháp lý', href: '/terms', icon: '/art/ui/icon.png' });
    expect(result.id).toBe('Pháp lý');
    expect(result.label).not.toBe('Pháp lý');
    expect(result.href).toBe('/terms');
    expect(result.icon).toBe('/art/ui/icon.png');
    expect(translateCopy('zh-TW', 'Xin chào {0}!', 'Vũ')).toContain('Vũ');
  });
});
