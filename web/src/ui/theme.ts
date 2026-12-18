import { useCallback, useEffect, useState } from 'react';
import { skinTheme } from './skin';
import { browserStorageKey } from '../beta/storageScope';

export type Theme = 'dark' | 'light';
export type ThemeChoice = Theme | 'system';

const KEY = browserStorageKey('wc-theme');

export function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function loadThemeChoice(storage: Storage = localStorage): ThemeChoice {
  const saved = storage.getItem(KEY);
  return saved === 'dark' || saved === 'light' ? saved : 'system';
}

/** Ngày/Đêm người chơi chọn cho skin mặc định (không tính skin đang mặc). */
export function chosenTheme(storage: Storage = localStorage): Theme {
  const choice = loadThemeChoice(storage);
  return choice === 'system' ? systemTheme() : choice;
}

let swapTimer: number | undefined;

export function reducedMotion(root: HTMLElement = document.documentElement): boolean {
  if (root.dataset.motion === 'reduce') return true;
  if (root.dataset.motion === 'full') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/** Applies a choice to <html>. Pass animate to cross-fade colours smoothly over 120 ms. */
export function applyTheme(choice: ThemeChoice, animate = false) {
  const root = document.documentElement;
  window.clearTimeout(swapTimer);
  if (animate && !reducedMotion(root)) {
    root.classList.add('wc-theme-swap');
    swapTimer = window.setTimeout(() => root.classList.remove('wc-theme-swap'), 150);
  } else {
    root.classList.remove('wc-theme-swap');
  }
  root.dataset.theme = skinTheme(root) ?? (choice === 'system' ? systemTheme() : choice);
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
