import { describe, expect, it } from 'vitest';
import { getGameEvents } from './data';

const labels = [
  ['vi', 'Bộ skin Ngày & Đêm'],
  ['en-US', 'Day & Night skin'],
  ['en-GB', 'Day & Night skin'],
  ['de', 'Skin mit Tag- und Nachtvariante'],
  ['zh-CN', '日夜双主题皮肤'],
  ['zh-TW', '日夜雙主題造型'],
] as const;

describe('Sun & Moon event label', () => {
  it.each(labels)('describes the skin without a countdown in %s', (locale, label) => {
    expect(getGameEvents(locale).find(({ id }) => id === 'sun-moon-launch')?.duration).toBe(label);
  });
});
