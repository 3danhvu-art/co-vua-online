const READ_KEY = 'wc_events_read_v1';
const EVENT_NAME = 'wc-events-read-change';

export function loadReadEventIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((v): v is string => typeof v === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

function saveReadIds(ids: Set<string>) {
  try {
    localStorage.setItem(READ_KEY, JSON.stringify([...ids]));
  } catch {
    // ignore storage quota / private mode
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(EVENT_NAME));
  }
}

export function markEventRead(id: string) {
  const cur = loadReadEventIds();
  if (cur.has(id)) return;
  cur.add(id);
  saveReadIds(cur);
}

export function markAllEventsRead(ids: readonly string[]) {
  const cur = loadReadEventIds();
  let changed = false;
  for (const id of ids) {
    if (!cur.has(id)) {
      cur.add(id);
      changed = true;
    }
  }
  if (changed) saveReadIds(cur);
}

export function onEventsReadChange(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
