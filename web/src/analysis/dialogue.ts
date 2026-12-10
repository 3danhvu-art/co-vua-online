import de from '../i18n/dialogue/de';
import enUS from '../i18n/dialogue/en-US';
import type { DialogueCatalog, OpeningFamily } from '../i18n/dialogue/types';
import vi from '../i18n/dialogue/vi';
import zhCN from '../i18n/dialogue/zh-CN';
import zhTW from '../i18n/dialogue/zh-TW';
import type { Locale } from '../i18n/locale';
import type { CheckKind } from './facts';
import type { MoveKind } from './judge';

const enGB: DialogueCatalog = {
  ...enUS,
  inaccuracy: [
    enUS.inaccuracy[0], enUS.inaccuracy[1], enUS.inaccuracy[2], enUS.inaccuracy[3],
    'One way to practise here is to calculate just one more reply.',
  ],
  openingIdeas: {
    ...enUS.openingIdeas,
    queensGambit: 'In {0}, the contest for the centre starts early.',
  },
};

const catalogs: Record<Locale, DialogueCatalog> = { vi, 'en-US': enUS, 'en-GB': enGB, 'zh-CN': zhCN, 'zh-TW': zhTW, de };

type Context = {
  kind: MoveKind;
  opening: string | null;
  check: CheckKind | null;
  quietStreak: number;
  variation: number;
};

export function dialogueLine(locale: Locale, { kind, opening, check, quietStreak, variation }: Context): string {
  const catalog = catalogs[locale];
  const key = check ?? (kind === 'book' ? 'opening' : quietStreak > 0 && quietStreak % 4 === 0 ? 'quiet' : kind);
  const lines = catalog[key];
  const index = variation % lines.length;
  if (key !== 'opening') return lines[index];

  const family = index === 0 && opening
    ? openingFamilies.find(([pattern]) => pattern.test(opening))?.[1]
    : undefined;
  const line = family ? catalog.openingIdeas[family] : lines[index];
  return line.replace('{0}', () => opening ?? catalogOpeningName[locale]);
}

const openingFamilies: readonly [RegExp, OpeningFamily][] = [
  [/^Sicilian Defense\b/i, 'sicilian'],
  [/^French Defense\b/i, 'french'],
  [/^Caro-Kann Defense\b/i, 'caroKann'],
  [/^Ruy Lopez\b/i, 'spanish'],
  [/^Italian Game\b/i, 'italian'],
  [/^Queen's Gambit\b/i, 'queensGambit'],
];

const catalogOpeningName: Record<Locale, string> = {
  vi: 'khai cuộc này',
  'en-US': 'this opening',
  'en-GB': 'this opening',
  'zh-CN': '这个开局',
  'zh-TW': '這個開局',
  de: 'dieser Eröffnung',
};
