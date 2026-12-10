import { useState } from 'react';
import { Link } from 'react-router';
import { dismissGuestResultPrompt, isGuestResultPromptDismissed, type GuestMode } from '../game/guestStorage';
import { useLocale } from '../i18n/LocaleProvider';
import { PixelDialog } from './components';

export default function GuestResultDialog({ mode, result }: { mode: GuestMode; result: string }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(() => !isGuestResultPromptDismissed(mode));

  function dismiss() {
    dismissGuestResultPrompt(mode);
    setOpen(false);
  }

  return (
    <PixelDialog
      open={open}
      kicker={result}
      title={t('guest.unlockTitle')}
      className="wc-guest-result"
      onClose={dismiss}
      actions={
        <>
          <button type="button" className="wc-btn" data-autofocus onClick={dismiss}>{t('guest.maybeLater')}</button>
          <Link className="wc-btn primary" to="/login?mode=signup" onClick={dismiss}>{t('createAccount')}</Link>
        </>
      }
    >
      <ul>
        <li>{t('guest.unlockEvaluation')}</li>
        <li>{t('guest.unlockReview')}</li>
        <li>{t('guest.unlockTraining')}</li>
        <li>{t('guest.unlockModes')}</li>
      </ul>
    </PixelDialog>
  );
}
