import { useLocale } from '../i18n/LocaleProvider';

const archiveKey = (key: string) => `${key}:archive:v1`;

export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function archives(raw: string | null): string[] {
  if (raw === null) return [];
  const list: unknown = JSON.parse(raw);
  if (!Array.isArray(list) || !list.every((item) => typeof item === 'string')) {
    throw new Error('Invalid Weird backup');
  }
  return list;
}

/** Call before overwriting, not on open. If the backup cannot be written, leave the original intact. */
export function archiveBeforeReplacing(key: string, raw: string) {
  const backupKey = archiveKey(key);
  const copies = archives(localStorage.getItem(backupKey));
  if (copies.includes(raw)) return;
  const next = JSON.stringify([...copies, raw]);
  localStorage.setItem(backupKey, next);
  if (localStorage.getItem(backupKey) !== next) throw new Error('Could not verify Weird backup');
}

export function LegacyStorageNotice({ storageKey, blocked, kind }: {
  storageKey: string; blocked: string | null; kind: 'match' | 'deck';
}) {
  const { t } = useLocale();
  let copies: string[] = [];
  try {
    copies = archives(readStored(archiveKey(storageKey)));
  } catch {
    // The original (if present) can still be exported.
  }
  if (blocked !== null && !copies.includes(blocked)) copies = [...copies, blocked];
  if (copies.length === 0) return null;
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ version: 1, sourceKey: storageKey, records: copies }, null, 2)],
      { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${storageKey.replaceAll(/[^a-z0-9-]/gi, '-')}-backup.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <aside className="wc-panel">
      <p>{t(kind === 'match' ? 'weirdBackup.match' : blocked !== null ? 'weirdBackup.deckFallback' : 'weirdBackup.deck')}</p>
      <button className="wc-btn" type="button" onClick={exportBackup}>{t('weirdBackup.download')}</button>
    </aside>
  );
}
