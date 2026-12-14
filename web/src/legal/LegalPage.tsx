import { Link, useSearchParams } from 'react-router';
import { useLocale } from '../i18n/LocaleProvider';
import { resolveLegalTab, type LegalTabId } from './data';
import { getLegalContent } from './localized';
import './legal.css';

export default function LegalPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { locale } = useLocale();
  const { sections, ui, versionLine, effectiveLine } = getLegalContent(locale);
  const activeTab = resolveLegalTab(searchParams.get('tab'));
  const section = sections.find((s) => s.id === activeTab) ?? sections[0];

  const selectTab = (id: LegalTabId) => {
    setSearchParams({ tab: id });
  };

  return (
    <main className="wclg-page">
      <header className="wclg-head">
        <div>
          <h1>{ui.pageTitle}</h1>
          <p>{ui.description}</p>
        </div>
        <span className="wclg-meta-pill">{versionLine}</span>
      </header>

      <div className="wclg-tabs" role="tablist" aria-label={ui.tabsLabel}>
        {sections.map((item) => (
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
          <strong>{ui.summaryLabel}</strong>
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
          <span className="wc-hint">{effectiveLine}</span>
          <div className="wclg-foot-links">
            <Link to="/guide" className="wc-btn">
              {ui.guide}
            </Link>
            <Link to="/settings" className="wc-btn">
              {ui.settings}
            </Link>
          </div>
        </footer>
      </section>
    </main>
  );
}
