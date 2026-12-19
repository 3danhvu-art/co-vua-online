import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { type Locale, type Translate, languages, loadLocale, localeStorageKey, translator, vietnamese } from './locale';

type LocaleContext = { locale: Locale; t: Translate; selectLocale?: (locale: Locale) => void };

const Context = createContext<LocaleContext>({ locale: 'vi', t: vietnamese });

const LOCALE_CODES: Record<Locale, string> = {
  vi: 'VI',
  'en-US': 'US',
  'en-GB': 'UK',
  'zh-CN': '简',
  'zh-TW': '繁',
  de: 'DE',
};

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
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!selectLocale) return null;

  const entries = Object.entries(languages) as [Locale, string][];

  const focusOption = (index: number) => {
    const options = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]');
    if (!options || options.length === 0) return;
    const clamped = ((index % options.length) + options.length) % options.length;
    options[clamped]?.focus();
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        requestAnimationFrame(() => {
          const activeIndex = entries.findIndex(([code]) => code === locale);
          focusOption(event.key === 'ArrowDown' ? (activeIndex >= 0 ? activeIndex : 0) : entries.length - 1);
        });
      }
    }
  };

  const onListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const options = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? []);
    if (options.length === 0) return;
    const current = options.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusOption(current + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusOption(current <= 0 ? options.length - 1 : current - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusOption(options.length - 1);
    }
  };

  return (
    <div className="wc-language" ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        className="wc-btn wc-language-btn"
        aria-label={t('language')}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        data-locale={locale}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={onTriggerKeyDown}
      >
        <svg className="wc-language-globe" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path
            d="M5 1h6v1H5zM3 2h2v1H3zM11 2h2v1h-2zM2 3h1v2H2zM13 3h1v2h-1zM1 5h1v6H1zM14 5h1v6h-1zM2 11h1v2H2zM13 11h1v2h-1zM3 13h2v1H3zM11 13h2v1h-2zM5 14h6v1H5zM3 5h10v1H3zM3 10h10v1H3zM5 2h1v12H5zM10 2h1v12h-1z"
            fill="currentColor"
          />
        </svg>
        <span className="wc-language-label" lang={locale}>{languages[locale]}</span>
        <span className="wc-language-caret" aria-hidden="true" />
      </button>
      {open && (
        <div
          id={listId}
          ref={listRef}
          className="wc-language-menu"
          role="listbox"
          aria-label={t('language')}
          onKeyDown={onListKeyDown}
        >
          {entries.map(([code, label]) => {
            const active = code === locale;
            return (
              <button
                key={code}
                type="button"
                role="option"
                aria-selected={active}
                className={`wc-language-opt${active ? ' is-active' : ''}`}
                lang={code}
                onClick={() => {
                  selectLocale(code);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span className="wc-language-code" aria-hidden="true">{LOCALE_CODES[code]}</span>
                <span className="wc-language-opt-label">{label}</span>
                {active && <span className="wc-language-check" aria-hidden="true">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
