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
          <h1 style={{ margin: 0, fontSize: '1.25rem' }}>Đã xảy ra sự cố hiển thị</h1>
          <p style={{ margin: 0, opacity: 0.85, lineHeight: 1.5 }}>
            Trang vừa gặp lỗi đột ngột nên không thể tiếp tục hiển thị bình thường. Bạn có thể khôi phục lại ngay mà không bị mất tiến độ đã lưu.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              className="wc-btn primary"
              onClick={() => this.setState({ error: null })}
            >
              Thử lại
            </button>
            <button
              type="button"
              className="wc-btn"
              onClick={this.handleResetTransientAndReload}
            >
              Làm mới ván tạm & tải lại
            </button>
            <button
              type="button"
              className="wc-btn"
              onClick={this.handleGoHome}
            >
              Về trang chủ
            </button>
          </div>
        </section>
      </main>
    );
  }
}
