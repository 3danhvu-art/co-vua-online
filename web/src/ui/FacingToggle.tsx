import { useSyncExternalStore } from 'react';
import { useLocale } from '../i18n/LocaleProvider';

import { browserStorageKey } from '../beta/storageScope';

const key = browserStorageKey('wc-local-facing');
const listeners = new Set<() => void>();
// Used only when the browser blocks storage, so the switch still works for this visit.
let fallback = false;

function snapshot() {
  try {
    return localStorage.getItem(key) === 'true';
  } catch {
    return fallback;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function setLocalFacing(enabled: boolean) {
  try { localStorage.setItem(key, String(enabled)); }
  catch { fallback = enabled; }
  listeners.forEach((listener) => listener());
}

/** "Ngồi đối diện": the board stays put and each side's pieces face their owner. */
export function useLocalFacing() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}

export default function FacingToggle() {
  const { t } = useLocale();
  const enabled = useLocalFacing();

  return (
    <label className="wc-facing">
      <input type="checkbox" checked={enabled} onChange={(event) => setLocalFacing(event.currentTarget.checked)} />
      {t('local.facing')}
    </label>
  );
}
