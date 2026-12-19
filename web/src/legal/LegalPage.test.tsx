// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguagePicker, LocaleProvider } from '../i18n/LocaleProvider';
import { languages, localeStorageKey, type Locale } from '../i18n/locale';
import { LEGAL_SECTIONS } from './data';
import LegalPage from './LegalPage';
import { getLegalContent } from './localized';

const originalLanguage = document.documentElement.lang;

afterEach(() => {
  cleanup();
  localStorage.removeItem(localeStorageKey);
  document.documentElement.lang = originalLanguage;
});

function renderLegal(initialEntry = '/terms', locale: Locale = 'vi') {
  localStorage.setItem(localeStorageKey, locale);
  return render(
    <LocaleProvider>
      <LanguagePicker />
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/terms" element={<LegalPage />} />
        </Routes>
      </MemoryRouter>
    </LocaleProvider>,
  );
}

describe('LegalPage (/terms — Điều khoản, Quy tắc công bằng, Bảo mật & Giấy phép)', () => {
  it('mặc định mở Điều khoản sử dụng và chuyển qua lại được 4 tab pháp lý', () => {
    renderLegal();

    expect(
      screen.getByRole('heading', { name: 'Điều khoản sử dụng & Thỏa thuận người dùng' }),
    ).toBeTruthy();
    expect(screen.getByText(/Điều 1\. Phạm vi áp dụng/)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Quy tắc công bằng' }));
    expect(
      screen.getByRole('heading', { name: /Quy tắc cộng đồng & Luật chơi công bằng/ }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Chính sách bảo mật' }));
    expect(
      screen.getByRole('heading', { name: /Chính sách bảo mật & Quyền riêng tư/ }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Giấy phép & Bản quyền' }));
    expect(
      screen.getByRole('heading', { name: /Hợp đồng cấp phép & Thành phần mã nguồn mở/ }),
    ).toBeTruthy();
  });

  it('mở thẳng đúng tab khi truy cập với ?tab=rules', () => {
    renderLegal('/terms?tab=rules');

    const rulesTab = screen.getByRole('tab', { name: 'Quy tắc công bằng' });
    expect(rulesTab.getAttribute('aria-selected')).toBe('true');
    expect(
      screen.getByRole('heading', { name: /Quy tắc cộng đồng & Luật chơi công bằng/ }),
    ).toBeTruthy();
  });
});


const expectedHeader: Record<Locale, readonly [string, string]> = {
  vi: ['Điều khoản, Quy tắc & Pháp lý', '14/12/2026'],
  'en-US': ['Terms, Rules & Legal Information', 'December 14, 2026'],
  'en-GB': ['Terms, Rules & Legal Information', '14 December 2026'],
  de: ['Bedingungen, Regeln und Rechtliches', '14. Dezember 2026'],
  'zh-CN': ['条款、规则与法律声明', '2026年12月14日'],
  'zh-TW': ['條款、規則與法律資訊', '2026年12月14日'],
};

describe.each(Object.keys(languages) as Locale[])('Legal page in %s', (locale) => {
  const { ui, sections, versionLine, effectiveLine, updatedAt } = getLegalContent(locale);

  it('renders all four translated sections and retains canonical routes', () => {
    renderLegal('/terms?tab=privacy', locale);
    const [pageTitle, date] = expectedHeader[locale];

    expect(document.documentElement.lang).toBe(locale);
    expect(screen.getByRole('heading', { level: 1, name: pageTitle })).toBeTruthy();
    expect(screen.getByRole('tablist', { name: ui.tabsLabel })).toBeTruthy();
    expect(updatedAt).toBe(date);
    expect(screen.getByText(versionLine)).toBeTruthy();
    expect(screen.getByText(effectiveLine)).toBeTruthy();
    expect(screen.getByText(ui.description)).toBeTruthy();
    expect(screen.getByRole('tab', { name: sections[2].label }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('link', { name: ui.guide }).getAttribute('href')).toBe('/guide');
    expect(screen.getByRole('link', { name: ui.settings }).getAttribute('href')).toBe('/settings');

    for (const section of sections) {
      fireEvent.click(screen.getByRole('tab', { name: section.label }));
      expect(screen.getByRole('tabpanel', { name: section.title })).toBeTruthy();
      expect(screen.getByText(section.subtitle)).toBeTruthy();
      expect(screen.getByText(ui.summaryLabel)).toBeTruthy();
      for (const line of section.summary) expect(screen.getByText(line)).toBeTruthy();
      for (const article of section.articles) {
        expect(screen.getByRole('heading', { name: article.heading })).toBeTruthy();
        for (const paragraph of article.body) expect(screen.getByText(paragraph)).toBeTruthy();
      }
    }
  });

  it('preserves all source article IDs, paragraph counts and embedded references', () => {
    expect(sections.map((section) => section.id)).toEqual(LEGAL_SECTIONS.map((section) => section.id));
    const sourceUi = getLegalContent('vi').ui;
    if (locale === 'vi') {
      expect(sections).toBe(LEGAL_SECTIONS);
    } else {
      for (const key of Object.keys(ui) as (keyof typeof ui)[]) {
        expect(ui[key]).not.toBe(sourceUi[key]);
      }
    }

    for (const [index, section] of sections.entries()) {
      const source = LEGAL_SECTIONS[index];
      expect(section.summary).toHaveLength(source.summary.length);
      expect(section.articles.map((article) => article.id)).toEqual(source.articles.map((article) => article.id));

      if (locale !== 'vi') {
        expect(section.label).not.toBe(source.label);
        expect(section.shortLabel).not.toBe(source.shortLabel);
        expect(section.title).not.toBe(source.title);
        expect(section.subtitle).not.toBe(source.subtitle);
        for (const [summaryIndex, line] of section.summary.entries()) {
          expect(line).not.toBe(source.summary[summaryIndex]);
        }
      }
      for (const [articleIndex, article] of section.articles.entries()) {
        const sourceArticle = source.articles[articleIndex];
        expect(article.body).toHaveLength(sourceArticle.body.length);
        if (locale !== 'vi') {
          expect(article.heading).not.toBe(sourceArticle.heading);
          for (const [paragraphIndex, paragraph] of article.body.entries()) {
            expect(paragraph).not.toBe(sourceArticle.body[paragraphIndex]);
          }
        }
      }
    }

    const allParagraphs = sections.flatMap((section) =>
      section.articles.flatMap((article) => article.body)).join(' ');
    for (const reference of [
      '/guest', '/ui/fonts/', '/audio/sfx/skins/SOURCES.md', 'https://creativecommons.org/licenses/by-sa/3.0/',
    ]) {
      expect(allParagraphs).toContain(reference);
    }
  });
});

it('uses the regional spelling of the licence tab and retains official licence names', () => {
  expect(getLegalContent('en-US').sections[3].label).toBe('Licenses & Copyright');
  const britishSection = getLegalContent('en-GB').sections[3];
  expect(britishSection.label).toBe('Licences & Copyright');
  expect(britishSection.summary[1]).toContain('SIL Open Font License 1.1');
});

it('switches the language without leaving the selected legal tab', () => {
  renderLegal('/terms?tab=rules', 'en-US');

  fireEvent.click(screen.getByRole('button', { name: 'Language' }));
  fireEvent.click(screen.getByRole('option', { name: languages.de }));

  const rules = getLegalContent('de').sections[1];
  expect(screen.getByRole('tab', { name: rules.label }).getAttribute('aria-selected')).toBe('true');
  expect(screen.getByRole('tabpanel', { name: rules.title })).toBeTruthy();
});
