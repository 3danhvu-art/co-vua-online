import type { Locale, Translate } from '../locale';
import { localeOf } from '../locale';
import { translateEventCopy } from './eventExperienceCopy';
import sourceIndex from './index.json';
import enUS from './en-US.json';
import enGB from './en-GB.json';
import de from './de.json';
import zhCN from './zh-CN.json';
import zhTW from './zh-TW.json';

const sourceKeys: Readonly<Record<string, string>> = sourceIndex;
const catalogs: Record<Locale, Readonly<Record<string, string>>> = {
  vi: Object.fromEntries(Object.entries({
    'Buff': 'Tăng sức mạnh', 'Turn control': 'Kiểm soát lượt', 'Attack': 'Kỹ năng tấn công', 'Range': 'Tầm di chuyển',
  }).map(([source, label]) => [sourceKeys[source], label])), 'en-US': enUS, 'en-GB': { ...enUS, ...enGB }, de, 'zh-CN': zhCN, 'zh-TW': zhTW,
};

/** Legacy editorial copy is keyed by its original text in the inventory. Do not send IDs or paths here. */
export function translateCopy(locale: Locale, source: string, ...values: readonly (number | string)[]): string {
  const key = Object.hasOwn(sourceKeys, source.trim()) ? sourceKeys[source.trim()] : undefined;
  const translated = ((key && catalogs[locale][key]) || translateEventCopy(locale, source.trim()) || source)
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  return translated.replace(/\{(\d+)\}/g, (full, i: string) => String(values[Number(i)] ?? full));
}

export function copyFor(t: Translate, source: string): string {
  return translateCopy(localeOf(t), source);
}

const COPY_FIELDS = new Set([
  'title', 'text', 'short', 'summary', 'details', 'groupLabel', 'name', 'label', 'desc', 'meaning',
  'statusText', 'duration', 'shortTitle', 'reward', 'badge', 'rules', 'tldr', 'when', 'effect', 'bestUse',
  'points', 'line', 'note', 'noteLabel', 'level', 'explain', 'tag', 'cta', 'access', 'group', 'rule', 'squares', 'highlights',
  'body', 'tip', 'kicker', 'subtitle', 'ctaLabel',
]);

/** Localizes presentation fields only, retaining route IDs, icons, categories and rules data. */
export function translateContent<T>(locale: Locale, value: T, translateString = true): T {
  if (typeof value === 'string') return (translateString ? translateCopy(locale, value) : value) as T;
  if (Array.isArray(value)) return value.map((entry) => translateContent(locale, entry, translateString)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [
      k, translateContent(locale, v, COPY_FIELDS.has(k) || /^[A-Z][A-Z_]+$/.test(k)),
    ])) as T;
  }
  return value;
}
