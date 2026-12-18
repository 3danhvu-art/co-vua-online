import { browserStorageKey } from '../beta/storageScope';
import vi, { type MessageKey, type Messages } from './messages/vi';
import enUS from './messages/en-US';
import learningEnGB from './messages/learning/en-GB';
import enGBOverrides from './messages/en-GB-overrides';
import zhCN from './messages/zh-CN';
import zhTW from './messages/zh-TW';
import de from './messages/de';

export const languages = {
  vi: 'Tiếng Việt',
  'en-US': 'English (US)',
  'en-GB': 'English (UK)',
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  de: 'Deutsch',
} as const;

export type Locale = keyof typeof languages;
export const defaultLocale: Locale = 'en-US';
export const localeStorageKey = browserStorageKey('wc-locale');

const enGB = {
  ...enUS,
  ...learningEnGB,
  ...enGBOverrides,
} satisfies Messages;

const catalogs: Record<Locale, Messages> = {
  vi,
  'en-US': enUS,
  'en-GB': enGB,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  de,
};

export function isLocale(value: string | null): value is Locale {
  return value !== null && Object.hasOwn(languages, value);
}

export function loadLocale(): Locale {
  try {
    const saved = localStorage.getItem(localeStorageKey);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage can be unavailable in private or embedded browsing contexts.
  }
  return defaultLocale;
}

type MessageValue = string | number;

export type Translate = (key: MessageKey, ...values: MessageValue[]) => string;

const translators = Object.fromEntries(Object.entries(catalogs).map(([locale, messages]) => {
  const translate: Translate = (key, ...values) =>
    messages[key].replace(/\{(\d+)\}/g, (placeholder, index) => String(values[Number(index)] ?? placeholder));
  return [locale, translate];
})) as Record<Locale, Translate>;

const translatorLocales = new Map<Translate, Locale>(
  (Object.keys(translators) as Locale[]).map((locale) => [translators[locale], locale]),
);

export function localeOf(t: Translate): Locale {
  return translatorLocales.get(t) ?? 'vi';
}

export function translator(locale: Locale): Translate {
  return translators[locale];
}

export const vietnamese = translator('vi');

export type LocalizedText = MessageKey | readonly [MessageKey, ...(string | number | LocalizedText)[]];

export function localize(t: Translate, text: LocalizedText): string {
  if (typeof text === 'string') return t(text);
  const [key, ...args] = text;
  return t(key, ...args.map((arg) => typeof arg === 'object' ? localize(t, arg) : arg));
}
