import { Link, useSearchParams } from 'react-router';
import {
  LEGAL_SECTIONS,
  LEGAL_UPDATED_AT,
  LEGAL_VERSION,
  resolveLegalTab,
  type LegalTabId,
} from './data';
import './legal.css';

export default function LegalPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = resolveLegalTab(searchParams.get('tab'));
  const section =
    LEGAL_SECTIONS.find((s) => s.id === activeTab) ?? LEGAL_SECTIONS[0];

  const selectTab = (id: LegalTabId) => {
    setSearchParams({ tab: id });
  };

  return (
    <main className="wclg-page">
      <header className="wclg-head">
        <div>
          <h1>Điều khoản, Quy tắc & Pháp lý</h1>
          <p>
            Toàn bộ thỏa thuận người dùng, quy tắc chơi công bằng, chính sách bảo mật và
            giấy phép mã nguồn mở áp dụng trên WeirdChess.
          </p>
        </div>
        <span className="wclg-meta-pill">
          Phiên bản {LEGAL_VERSION} · Cập nhật {LEGAL_UPDATED_AT}
        </span>
      </header>

      <div className="wclg-tabs" role="tablist" aria-label="Danh mục pháp lý">
        {LEGAL_SECTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === section.id}
            className="wclg-tab"
            onClick={() => selectTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section
        className="wc-panel wclg-doc"
        role="tabpanel"
        aria-label={section.title}
      >
        <div className="wclg-doc-head">
          <h2>{section.title}</h2>
          <p>{section.subtitle}</p>
        </div>

        <div className="wclg-summary">
          <strong>Tóm tắt nhanh</strong>
          <ul>
            {section.summary.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>

        <div className="wclg-articles">
          {section.articles.map((art) => (
            <article key={art.id} className="wclg-article">
              <h3>{art.heading}</h3>
              {art.body.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </article>
          ))}
        </div>

        <footer className="wclg-foot-note">
          <span className="wc-hint">
            Hiệu lực từ {LEGAL_UPDATED_AT} · Áp dụng cho cả tài khoản đăng ký và chế độ Khách.
          </span>
          <div className="wclg-foot-links">
            <Link to="/guide" className="wc-btn">
              Xem Hướng dẫn chơi
            </Link>
            <Link to="/settings" className="wc-btn">
              Về Cài đặt
            </Link>
          </div>
        </footer>
      </section>
    </main>
  );
}
