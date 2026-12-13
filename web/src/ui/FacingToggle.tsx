import { useState } from 'react';
import { useLocale } from '../i18n/LocaleProvider';

const key = 'wc-local-facing';

export default function FacingToggle() {
  const { t } = useLocale();
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(key) === 'true'; }
    catch { return false; }
  });

  return (
    <label className="wc-facing">
      <input type="checkbox" checked={enabled} onChange={(event) => {
        const checked = event.currentTarget.checked;
        setEnabled(checked);
        try { localStorage.setItem(key, String(checked)); }
        catch { /* The current game still uses the selected view. */ }
      }} />
      {t('local.facing')}
    </label>
  );
}
