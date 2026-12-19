import type { Locale } from '../i18n/locale';
import { LEGAL_SECTIONS, LEGAL_UPDATED_AT, LEGAL_VERSION, type LegalSection } from './data';
import de from './translations/de';
import enGB from './translations/en-GB';
import enUS from './translations/en-US';
import type { LegalTranslation, LegalUI } from './translations/types';
import zhCN from './translations/zh-CN';
import zhTW from './translations/zh-TW';

const vietnameseUI: LegalUI = {
  pageTitle: 'Điều khoản, Quy tắc & Pháp lý',
  description: 'Toàn bộ thỏa thuận người dùng, quy tắc chơi công bằng, chính sách bảo mật và giấy phép mã nguồn mở áp dụng trên WeirdChess.',
  versionLine: 'Phiên bản {version} · Cập nhật {date}',
  tabsLabel: 'Danh mục pháp lý',
  summaryLabel: 'Tóm tắt nhanh',
  effectiveLine: 'Hiệu lực từ {date} · Áp dụng cho cả tài khoản đăng ký và chế độ Khách.',
  guide: 'Xem Hướng dẫn chơi',
  settings: 'Về Cài đặt',
};

const translations: Record<Exclude<Locale, 'vi'>, LegalTranslation> = {
  'en-US': enUS,
  'en-GB': enGB,
  de,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
};

const [day, month, year] = LEGAL_UPDATED_AT.split('/').map(Number);
const effectiveDate = new Date(Date.UTC(year, month - 1, day));

function formatDate(locale: Locale): string {
  return locale === 'vi' ? LEGAL_UPDATED_AT : new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(effectiveDate);
}

export function getLegalContent(locale: Locale) {
  const translation = locale === 'vi' ? null : translations[locale];
  const ui = translation?.ui ?? vietnameseUI;
  const sections: readonly LegalSection[] = translation
    ? LEGAL_SECTIONS.map((section) => ({
      ...section,
      ...translation.sections[section.id],
      articles: section.articles.map((article) => ({
        ...article,
        ...translation.articles[article.id],
      })),
    }))
    : LEGAL_SECTIONS;
  const updatedAt = formatDate(locale);

  return {
    sections,
    ui,
    updatedAt,
    versionLine: ui.versionLine.replace('{version}', LEGAL_VERSION).replace('{date}', updatedAt),
    effectiveLine: ui.effectiveLine.replace('{date}', updatedAt),
  };
}
