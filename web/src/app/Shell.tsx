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
  return (
    <div className="wc-shell">
      <TopBar
        middle={back && <Link className="wc-btn" to={back}>← Về</Link>}
        actions={
          <>
            <Link className="wc-btn" to="/settings" aria-label="Cài đặt"><Icon name="gear" /></Link>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </>
        }
      />
      <main>{children}</main>
    </div>
  );
}
