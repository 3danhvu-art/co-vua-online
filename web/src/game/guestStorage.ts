const KEY = 'co-vua:van-khach';
type GuestMode = 'bot' | 'local';
type GuestMatch = { mode: GuestMode; value: string };

// Both modes share one slot. Visiting the other mode only replaces the slot
// once a new game starts there.
function guestMatchStore(mode: GuestMode): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  function read(): GuestMatch | null {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as GuestMatch | null;
    return saved?.mode === mode && typeof saved.value === 'string' ? saved : null;
  }

  return {
    getItem: () => read()?.value ?? null,
    setItem: (_key, value) => sessionStorage.setItem(KEY, JSON.stringify({ mode, value })),
    removeItem: () => {
      if (read()) sessionStorage.removeItem(KEY);
    },
  };
}

export const guestBotStore = guestMatchStore('bot');
export const guestLocalStore = guestMatchStore('local');
