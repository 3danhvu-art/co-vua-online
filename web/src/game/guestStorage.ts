import { browserStorageKey } from '../beta/storageScope';

const KEY = browserStorageKey('co-vua:van-khach');
export type GuestMode = 'bot' | 'local';
type GuestMatch = { mode: GuestMode; value: string; resultPromptDismissed?: boolean };

function readGuestMatch(mode: GuestMode): GuestMatch | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as GuestMatch | null;
    return saved?.mode === mode && typeof saved.value === 'string' ? saved : null;
  } catch {
    return null;
  }
}

export function isGuestResultPromptDismissed(mode: GuestMode): boolean {
  return readGuestMatch(mode)?.resultPromptDismissed === true;
}

export function dismissGuestResultPrompt(mode: GuestMode): void {
  try {
    const saved = readGuestMatch(mode);
    if (saved) sessionStorage.setItem(KEY, JSON.stringify({ ...saved, resultPromptDismissed: true }));
  } catch {
    // Dismissal still works for the open dialog when storage is unavailable.
  }
}

// Both modes share one slot. Visiting the other mode only replaces the slot
// once a new game starts there.
function guestMatchStore(mode: GuestMode): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  return {
    getItem: () => readGuestMatch(mode)?.value ?? null,
    setItem: (_key, value) => {
      const saved = readGuestMatch(mode);
      if (saved?.value === value) return;
      sessionStorage.setItem(KEY, JSON.stringify({ ...saved, mode, value }));
    },
    removeItem: () => {
      if (readGuestMatch(mode)) sessionStorage.removeItem(KEY);
    },
  };
}

export const guestBotStore = guestMatchStore('bot');
export const guestLocalStore = guestMatchStore('local');
