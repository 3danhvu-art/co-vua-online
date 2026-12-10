import { createContext, type ReactNode, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { type Locale, type Translate, isLocale, languages, loadLocale, localeStorageKey, translator, vietnamese } from './locale';

type LocaleContext = { locale: Locale; t: Translate; selectLocale?: (locale: Locale) => void };

const Context = createContext<LocaleContext>({ locale: 'vi', t: vietnamese });

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState(loadLocale);

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LocaleContext>(() => ({
    locale,
    t: translator(locale),
    selectLocale(next) {
      setLocale(next);
      try {
        localStorage.setItem(localeStorageKey, next);
      } catch {
        // The chosen locale still applies until the page is closed.
      }
    },
  }), [locale]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLocale() {
  return useContext(Context);
}

export function LanguagePicker() {
  const { locale, t, selectLocale } = useLocale();
  if (!selectLocale) return null;

  return (
    <select
      className="wc-language"
      aria-label={t('language')}
      value={locale}
      onChange={(event) => {
        const next = event.currentTarget.value;
        if (isLocale(next)) selectLocale(next);
      }}
    >
      {Object.entries(languages).map(([code, label]) => (
        <option key={code} value={code} lang={code}>{label}</option>
      ))}
    </select>
  );
}
