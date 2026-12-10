import { LanguagePicker, useLocale } from '../i18n/LocaleProvider';
import { Component, type ErrorInfo, type ReactNode } from 'react';

const TRANSIENT_GAME_KEYS = [
  'co-vua:van-voi-may',
  'co-vua:van-chung-may',
  'co-vua:weird-chung-may',
];

type Props = {
  children: ReactNode;
};

type State = {
  error: Error | null;
};

/** Ngăn lỗi runtime ngoài ý muốn biến toàn bộ ứng dụng thành màn hình trắng không thể khôi phục. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Đã hiển thị UI khôi phục an toàn.
  }

  private handleResetTransientAndReload = () => {
    try {
      for (const key of TRANSIENT_GAME_KEYS) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ error: null });
    window.location.assign('/');
  };

  render() {
    if (!this.state.error) return this.props.children;
    return <ErrorRecovery onRetry={() => this.setState({ error: null })} onReset={this.handleResetTransientAndReload} onHome={this.handleGoHome} />;
  }
}

function ErrorRecovery({ onRetry, onReset, onHome }: { onRetry: () => void; onReset: () => void; onHome: () => void }) {
  const { t } = useLocale();
  return (
    <main
      role="alert"
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '24px',
        background: 'var(--bg, #161512)',
        color: 'var(--text, #f5f2eb)',
      }}
    >
      <section
        className="wc-panel"
        style={{
          maxWidth: '460px',
          width: '100%',
          padding: '20px',
          display: 'grid',
          gap: '12px',
        }}
      >
        <LanguagePicker />
        <h1 style={{ margin: 0, fontSize: '1.25rem' }}>{t('errorBoundary.somethingWentWrong')}</h1>
        <p style={{ margin: 0, opacity: 0.85, lineHeight: 1.5 }}>
          {t('errorBoundary.thisPageCouldnTFinish')}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <button
            type="button"
            className="wc-btn primary"
            onClick={onRetry}
          >
            {t('tryAgain')}
          </button>
          <button
            type="button"
            className="wc-btn"
            onClick={onReset}
          >
            {t('errorBoundary.clearCurrentGamesAndReload')}
          </button>
          <button
            type="button"
            className="wc-btn"
            onClick={onHome}
          >
            {t('errorBoundary.goToHome')}
          </button>
        </div>
      </section>
    </main>
  );
}
