// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguagePicker, LocaleProvider, useLocale } from './LocaleProvider';
import { languages, localeStorageKey, translator, type Locale } from './locale';
import viMessages, { type MessageKey } from './messages/vi';

afterEach(() => {
  cleanup();
  localStorage.removeItem(localeStorageKey);
  document.documentElement.removeAttribute('lang');
});

describe('web locale', () => {
  it('starts in US English, updates the document language and remembers the choice', () => {
    localStorage.setItem(localeStorageKey, 'invalid-locale');
    function Page() {
      const { t } = useLocale();
      return <><h1>{t('settings')}</h1><LanguagePicker /></>;
    }
    const mount = () => render(<LocaleProvider><Page /></LocaleProvider>);
    const first = mount();
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeTruthy();

    fireEvent.change(screen.getByRole('combobox', { name: 'Language' }), { target: { value: 'de' } });
    expect(document.documentElement.lang).toBe('de');
    expect(localStorage.getItem(localeStorageKey)).toBe('de');
    expect(screen.getByRole('heading', { name: 'Einstellungen' })).toBeTruthy();

    first.unmount();
    mount();
    expect(screen.getByRole('combobox', { name: 'Sprache' })).toHaveProperty('value', 'de');
  });

  it('supplies all source messages and preserves template arguments in every locale', () => {
    for (const locale of Object.keys(languages) as Locale[]) {
      const t = translator(locale);
      for (const key of Object.keys(viMessages) as MessageKey[]) {
        const parameters = (viMessages[key].match(/\{\d+\}/g) ?? []).sort();
        const message = t(key);
        expect(message.trim(), locale + ' · ' + key).not.toBe('');
        expect((message.match(/\{\d+\}/g) ?? []).sort(), locale + ' · ' + key).toEqual(parameters);
      }
    }
  });
});
