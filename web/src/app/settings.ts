import { useLayoutEffect, useState } from 'react';
import type { Settings } from '../ui/pages';

export const DEFAULT_SETTINGS: Settings = { motion: 'system', shake: true, coords: true, confirmResign: true, iconStyle: 'pixel', moveEffects: true };

export function loadSettings(storage?: Storage): Settings {
  try {
    const saved = JSON.parse((storage ?? localStorage).getItem('wc-settings') ?? '{}');
    return { ...DEFAULT_SETTINGS, ...saved, iconStyle: saved?.iconStyle === 'default' ? 'default' : 'pixel' };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Settings persisted on this device; also mirrors them onto <html> data attributes. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  useLayoutEffect(() => {
    try {
      localStorage.setItem('wc-settings', JSON.stringify(settings));
    } catch {
      // Bộ nhớ bị chặn: vẫn dùng cài đặt trong phiên này.
    }
    const root = document.documentElement;
    if (settings.motion === 'system') delete root.dataset.motion;
    else root.dataset.motion = settings.motion;
    root.dataset.shake = settings.shake ? 'on' : 'off';
    root.dataset.coords = settings.coords ? 'on' : 'off';
    root.dataset.moveEffects = settings.moveEffects ? 'on' : 'off';
  }, [settings]);
  return [settings, setSettings] as const;
}
