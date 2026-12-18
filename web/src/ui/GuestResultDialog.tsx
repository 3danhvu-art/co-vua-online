import { createContext, useContext, useState } from 'react';
import { Link } from 'react-router';
import { dismissGuestResultPrompt, isGuestResultPromptDismissed, type GuestMode } from '../game/guestStorage';
import { useLocale } from '../i18n/LocaleProvider';
import { PixelDialog } from './components';
import { pieceSrc } from './game-data';
import GameIcon from './GameIcon';
import './guest-result.css';

function GuestReviewIllustration() {
  return (
    <>
      <div className="wc-guest-review-preview">
        <span className="wc-guest-review-meter" />
        <div className="wc-guest-review-board">
          <img className="wc-guest-review-rook" src={pieceSrc('br')} width={48} height={48} alt="" />
          <img className="wc-guest-review-king" src={pieceSrc('bk')} width={48} height={48} alt="" />
          <span className="wc-guest-review-origin" />
          <div className="wc-guest-review-knight">
            <img src={pieceSrc('wn')} width={48} height={48} alt="" />
            <GameIcon name="brilliant" />
          </div>
          <img className="wc-guest-review-pawn" src={pieceSrc('wp')} width={48} height={48} alt="" />
        </div>
      </div>
      <div className="wc-guest-review-badges">
        <GameIcon name="retry" />
        <GameIcon name="book" />
        <GameIcon name="winner" />
      </div>
    </>
  );
}

export const GuestAccountPromptContext = createContext(true);

export default function GuestResultDialog(props: { mode: GuestMode; result: string }) {
  const enabled = useContext(GuestAccountPromptContext);
  return enabled ? <AccountPrompt {...props} /> : null;
}

function AccountPrompt({ mode, result }: { mode: GuestMode; result: string }) {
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
      illustration={<GuestReviewIllustration />}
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
