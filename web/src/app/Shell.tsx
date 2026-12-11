import { useLocale } from '../i18n/LocaleProvider';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon, ThemeToggle, TopBar } from '../ui/components';
import type { Theme } from '../ui/theme';

export default function Shell({ theme, onToggleTheme, back, children }: {
  theme: Theme;
  onToggleTheme: () => void;
  /** Bỏ trống thì không có nút về. */
  back?: string;
  children: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <div className="wc-shell">
      <TopBar
        actions={
          <>
            {back && <Link className="wc-btn" to={back}>{t('back')}</Link>}
            <Link className="wc-btn" to="/settings" aria-label={t('settings')}><Icon name="gear" /></Link>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </>
        }
      />
      <main>{children}</main>
    </div>
  );
}
