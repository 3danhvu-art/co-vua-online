import { useLocale } from '../i18n/LocaleProvider';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { WpointChip } from '../shop/WalletContext';
import { Icon, ThemeToggle, TopBar } from '../ui/components';
import type { Theme } from '../ui/theme';
import { useSkin } from '../ui/SkinProvider';

export default function Shell({ theme, onToggleTheme, back, children }: {
  theme: Theme;
  onToggleTheme: () => void;
  /** Bỏ trống thì không có nút về. */
  back?: string;
  children: ReactNode;
}) {
  const { t } = useLocale();
  const { trial, tryOn } = useSkin();
  // Đang ở trang Hướng dẫn thì nút ? dẫn về chính nó, bỏ đi.
  const onGuide = useLocation().pathname.startsWith('/guide');
  return (
    <div className="wc-shell">
      <TopBar
        actions={
          <>
            <WpointChip />
            {trial && <button type="button" className="wc-btn" onClick={() => tryOn(null)}>{t('shop.endTrial')}</button>}
            {back && <Link className="wc-btn" to={back}>{t('back')}</Link>}
            {!onGuide && <Link className="wc-btn icon" to="/guide" aria-label={t('guide')} title={t('guide')}><Icon name="help" /></Link>}
            <Link className="wc-btn" to="/settings" aria-label={t('settings')}><Icon name="gear" /></Link>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </>
        }
      />
      <main>{children}</main>
    </div>
  );
}
