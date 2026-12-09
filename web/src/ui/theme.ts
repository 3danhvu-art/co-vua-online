import { useCallback, useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';
export type ThemeChoice = Theme | 'system';

const KEY = 'wc-theme';

export function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function loadThemeChoice(storage: Storage = localStorage): ThemeChoice {
  const saved = storage.getItem(KEY);
  return saved === 'dark' || saved === 'light' ? saved : 'system';
}

/** Applies a choice to <html>. Pass animate to cross-fade colours for 200 ms. */
export function applyTheme(choice: ThemeChoice, animate = false) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add('wc-theme-swap');
    window.setTimeout(() => root.classList.remove('wc-theme-swap'), 220);
  }
  root.dataset.theme = choice === 'system' ? systemTheme() : choice;
}

/** Theme state: saved choice first, otherwise prefers-color-scheme (and follows OS changes). */
export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>(() => loadThemeChoice());
  const [theme, setTheme] = useState<Theme>(() => (choice === 'system' ? systemTheme() : choice));

  useEffect(() => {
    applyTheme(choice);
    setTheme(choice === 'system' ? systemTheme() : choice);
    if (choice !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const follow = () => {
      applyTheme('system', true);
      setTheme(systemTheme());
    };
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, [choice]);

  const choose = useCallback((next: ThemeChoice) => {
    if (next === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
    applyTheme(next, true);
    setChoice(next);
  }, []);

  const toggle = useCallback(() => choose(theme === 'dark' ? 'light' : 'dark'), [choose, theme]);

  return { choice, theme, choose, toggle };
}
