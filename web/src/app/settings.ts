import { createContext, useLayoutEffect, useState } from 'react';
import type { Settings } from '../ui/pages';

export const DEFAULT_SETTINGS: Settings = { motion: 'full', coords: true, confirmResign: true, iconStyle: 'pixel', moveEffects: true };

export const MotionPreferenceContext = createContext<Settings['motion']>(DEFAULT_SETTINGS.motion);

export function loadSettings(storage?: Storage): Settings {
  try {
    const { shake: _retiredShake, ...saved } = JSON.parse((storage ?? localStorage).getItem('wc-settings') ?? '{}') ?? {};
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      motion: saved.motion === 'reduce' ? 'reduce' : 'full',
      iconStyle: saved.iconStyle === 'default' ? 'default' : 'pixel',
    };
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
    root.dataset.motion = settings.motion === 'reduce' ? 'reduce' : 'full';
    root.dataset.coords = settings.coords ? 'on' : 'off';
    root.dataset.moveEffects = settings.moveEffects ? 'on' : 'off';
  }, [settings]);
  return [settings, setSettings] as const;
}
