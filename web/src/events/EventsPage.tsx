import EventArt from './EventArt';
import { useLocale } from '../i18n/LocaleProvider';
import { useCopy } from '../i18n/extended/useCopy';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { onProgressMerged } from '../lib/supabaseProgress';
import {
  buildEventMilestones,
  getAllTrackableIds,
  getGameEvents,
  getGameNotices,
  readPlayerEventProgress,
  type NoticeTag,
} from './data';
import './events.css';
import EventsModal from './EventsModal';
import { markAllEventsRead, markEventRead } from './storage';

export default function EventsPage() {
  const tr = useCopy();
  const { locale } = useLocale();
  const { eventId } = useParams<{ eventId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const events = useMemo(() => getGameEvents(locale), [locale]);
  const notices = useMemo(() => getGameNotices(locale), [locale]);
  const [progress, setProgress] = useState(() => readPlayerEventProgress());
  const [noticeFilter, setNoticeFilter] = useState<'all' | NoticeTag>('all');
  const [modalState, setModalState] = useState<{
    open: boolean;
    tab: 'events' | 'notices';
    id?: string;
  }>({ open: false, tab: 'events' });

  const detailEvent = eventId ? events.find((e) => e.id === eventId) : undefined;
  const activeTab = searchParams.get('tab') === 'notices' ? 'notices' : 'events';

  useEffect(() => {
    if (detailEvent) markEventRead(detailEvent.id);
  }, [detailEvent]);

  useEffect(() => {
    setProgress(readPlayerEventProgress());
    return onProgressMerged(() => setProgress(readPlayerEventProgress()));
  }, []);

  if (detailEvent) {
    const milestones = buildEventMilestones(detailEvent.id, progress, locale);
    return (
      <main className="wcev-page">
        <div className="wcev-breadcrumb-row">
          <Link to="/events" className="wcev-menu-all">
            {tr("← Tất cả Sự kiện")}</Link>
        </div>

        <header className="wcev-stage-card wcev-detail-stage" data-tone={detailEvent.tone}>
          <EventArt
            className="wcev-cover-img"
            artSet={detailEvent.artSet}
            variant="cover"
            fallback={detailEvent.cover}
          />
          <span className="wcev-cover-scrim" aria-hidden="true" />

          <div className="wcev-stage-top">
            <div className="wcev-stage-heading">
              <div className="wcev-stage-meta">
                <span className="wcev-pill">{detailEvent.badge}</span>
                <span className="wcev-pill subtle">{detailEvent.statusText}</span>
              </div>
              <h1>
                <span className="wcev-title-star" aria-hidden="true">✦</span>
                {detailEvent.title}
              </h1>
              <p className="wcev-stage-time">{detailEvent.duration}</p>
              <p className="wcev-stage-blurb">{detailEvent.summary}</p>
            </div>

            <button
              type="button"
              className="wcev-guide-pill"
              onClick={() =>
                setModalState({ open: true, tab: 'events', id: detailEvent.id })
              }
            >
              <span className="wcev-guide-q" aria-hidden="true">?</span>
              <span>{tr("Mở Popup tổng quan")}</span>
            </button>
          </div>

          <div className="wcev-stage-bottom">
            <div className="wcev-emblem-group">
              {detailEvent.secondaryAction && (
                <Link to={detailEvent.secondaryAction.to} className="wcev-emblem-btn">
                  {detailEvent.secondaryAction.icon && (
                    <span className="wcev-emblem-icon" aria-hidden="true">
                      <img src={detailEvent.secondaryAction.icon} alt="" />
                    </span>
                  )}
                  <span className="wcev-emblem-text">
                    <strong>{detailEvent.secondaryAction.label}</strong>
                  </span>
                </Link>
              )}
              <Link to={detailEvent.primaryAction.to} className="wcev-emblem-btn primary">
                {detailEvent.primaryAction.icon && (
                  <span className="wcev-emblem-icon" aria-hidden="true">
                    <img src={detailEvent.primaryAction.icon} alt="" />
                  </span>
                )}
                <span className="wcev-emblem-text">
                  <strong>{detailEvent.primaryAction.label}</strong>
                </span>
              </Link>
            </div>
          </div>
        </header>

        <div className="wcev-detail-grid">
          <div className="wcev-detail-col">
            <section className="wc-panel">
              <div className="wcev-stage-meta">
                <span className="wcev-pill">{detailEvent.badge}</span>
                <span className="wcev-pill subtle">{detailEvent.statusText}</span>
              </div>
              <p className="wcev-stage-desc" style={{ marginTop: 10 }}>
                {detailEvent.summary}
              </p>
            </section>

            {milestones.length > 0 && (
              <section className="wc-panel">
                <h2 className="wc-panel-title">{tr("Tiến độ thử thách của bạn")}</h2>
                <div className="wcev-milestones">
                  {milestones.map((ms) => {
                    const pct = Math.round((ms.current / ms.target) * 100);
                    return (
                      <div key={ms.id} className="wcev-ms-item">
                        <div className="wcev-ms-top">
                          <span>{ms.label}</span>
                          <b>
                            {ms.current}/{ms.target} · {ms.reward}
                          </b>
                        </div>
                        <div className="wcev-ms-track" aria-hidden="true">
                          <div className="wcev-ms-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="wc-panel">
              <h2 className="wc-panel-title">{tr("Thể lệ & Hướng dẫn tham gia")}</h2>
              <ol className="wcev-rules">
                {detailEvent.rules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="wcev-detail-col">
            <section className="wc-panel">
              <h2 className="wc-panel-title">{tr("Điểm nổi bật & Phần thưởng")}</h2>
              <div className="wcev-tiles">
                {detailEvent.highlights.map((tile) => (
                  <div key={tile.label} className="wcev-tile">
                    <img src={tile.icon} alt="" />
                    <div>
                      <small>{tile.label}</small>
                      <strong>{tile.value}</strong>
                    </div>
                  </div>
                ))}
              </div>
              <div className="wcev-page-head-actions" style={{ marginTop: 14 }}>
                <Link to={detailEvent.primaryAction.to} className="wc-btn primary">
                  {detailEvent.primaryAction.label}
                </Link>
                {detailEvent.secondaryAction && (
                  <Link to={detailEvent.secondaryAction.to} className="wc-btn">
                    {detailEvent.secondaryAction.label}
                  </Link>
                )}
              </div>
            </section>

            <section className="wc-panel">
              <h2 className="wc-panel-title">{tr("Sự kiện khác")}</h2>
              <div className="wcev-switcher">
                {events.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/events/${ev.id}`}
                    data-tone={ev.tone}
                    aria-current={ev.id === detailEvent.id ? 'page' : undefined}
                  >
                    <EventArt
                      className="wcev-card-bg"
                      artSet={ev.artSet}
                      variant="banner"
                      fallback={ev.banner}
                      style={{ objectPosition: ev.artPosition }}
                    />
                    <span className="wcev-card-fade" aria-hidden="true" />
                    <span className="wcev-switcher-content">
                      <span>{ev.shortTitle}</span>
                      <span aria-hidden="true">›</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          </aside>
        </div>

        <EventsModal
          open={modalState.open}
          initialTab={modalState.tab}
          initialId={modalState.id}
          onClose={() => setModalState((s) => ({ ...s, open: false }))}
        />
      </main>
    );
  }

  const filteredNotices =
    noticeFilter === 'all'
      ? notices
      : notices.filter((n) => n.tag === noticeFilter);

  return (
    <main className="wcev-page">
      <div className="wcev-page-head">
        <div>
          <h1>{tr("Trung tâm Sự kiện & Cập nhật")}</h1>
          <p>{tr("Theo dõi các sự kiện đang mở, phần thưởng skin và nhật ký cập nhật WeirdChess.")}</p>
        </div>
        <div className="wcev-page-head-actions">
          <button
            type="button"
            className="wc-btn"
            onClick={() =>
              setModalState({
                open: true,
                tab: activeTab,
                id: activeTab === 'events' ? events[0]?.id : notices[0]?.id,
              })
            }
          >
            {tr("✦ Mở Popup tổng quan")}</button>
          <button
            type="button"
            className="wc-btn"
            onClick={() => markAllEventsRead(getAllTrackableIds())}
          >
            {tr("Đánh dấu đã đọc")}</button>
        </div>
      </div>

      <div className="wcev-filter-row">
        <div className="wcev-tabs" role="tablist" aria-label={tr("Chế độ xem")}>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'events'}
            className="wcev-tab"
            onClick={() => setSearchParams({})}
          >
            {tr("✦ Sự kiện (")}{events.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'notices'}
            className="wcev-tab"
            onClick={() => setSearchParams({ tab: 'notices' })}
          >
            {tr("✉ Thông báo & Bản cập nhật (")}{notices.length})
          </button>
        </div>

        {activeTab === 'notices' && (
          <div className="wcev-tabs" role="group" aria-label={tr("Lọc thông báo")}>
            {(
              [
                ['all', 'Tất cả'],
                ['update', 'Cập nhật'],
                ['feature', 'Tính năng'],
                ['system', 'Hệ thống'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className="wcev-tab"
                aria-selected={noticeFilter === value}
                onClick={() => setNoticeFilter(value)}
              >
                {tr(label)}
              </button>
            ))}
          </div>
        )}
      </div>

      {activeTab === 'events' ? (
        <div className="wcev-event-stack">
          {events.map((ev) => {
            const subStat = ev.hasLiveProgress
              ? tr("{0}/{1} Puzzle · Streak {2}", progress.puzzlesSolved, progress.puzzlesTotal, progress.bestStreak)
              : `${ev.highlights[0]?.value ?? ev.statusText}`;
            return (
              <article
                key={ev.id}
                className="wcev-stage-card"
                data-tone={ev.tone}
              >
                <EventArt
                  className="wcev-cover-img"
                  artSet={ev.artSet}
                  variant="cover"
                  fallback={ev.cover}
                />
                <span className="wcev-cover-scrim" aria-hidden="true" />

                <div className="wcev-stage-top">
                  <div className="wcev-stage-heading">
                    <div className="wcev-stage-meta">
                      <span className="wcev-pill">{ev.badge}</span>
                      <span className="wcev-pill subtle">{ev.statusText}</span>
                    </div>
                    <h2>
                      <span className="wcev-title-star" aria-hidden="true">✦</span>
                      {ev.title}
                    </h2>
                    <p className="wcev-stage-time">{ev.duration}</p>
                    <p className="wcev-stage-blurb">{ev.summary}</p>
                  </div>

                  <button
                    type="button"
                    className="wcev-guide-pill"
                    onClick={() =>
                      setModalState({ open: true, tab: 'events', id: ev.id })
                    }
                  >
                    <span className="wcev-guide-q" aria-hidden="true">?</span>
                    <span>{tr("Xem nhanh")}</span>
                  </button>
                </div>

                <footer className="wcev-stage-bottom">
                  <Link to={`/events/${ev.id}`} className="wcev-emblem-btn">
                    <span className="wcev-emblem-icon" aria-hidden="true">
                      <img src={ev.icon} alt="" />
                    </span>
                    <span className="wcev-emblem-text">
                      <strong>{tr("Vào trang sự kiện →")}</strong>
                      <small>{subStat}</small>
                    </span>
                  </Link>

                  <div className="wcev-emblem-group">
                    {ev.secondaryAction && (
                      <Link to={ev.secondaryAction.to} className="wcev-emblem-btn">
                        {ev.secondaryAction.icon && (
                          <span className="wcev-emblem-icon" aria-hidden="true">
                            <img src={ev.secondaryAction.icon} alt="" />
                          </span>
                        )}
                        <span className="wcev-emblem-text">
                          <strong>{ev.secondaryAction.label}</strong>
                        </span>
                      </Link>
                    )}
                    <Link to={ev.primaryAction.to} className="wcev-emblem-btn primary">
                      {ev.primaryAction.icon && (
                        <span className="wcev-emblem-icon" aria-hidden="true">
                          <img src={ev.primaryAction.icon} alt="" />
                        </span>
                      )}
                      <span className="wcev-emblem-text">
                        <strong>{ev.primaryAction.label}</strong>
                      </span>
                    </Link>
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="wcev-notice-list">
          {filteredNotices.map((nt) => (
            <article key={nt.id} className="wc-panel wcev-notice-card">
              <div className="wcev-stage-meta">
                <span className="wcev-pill">{nt.badge}</span>
                <span className="wcev-duration">{nt.date}</span>
              </div>
              <h2 className="wcev-stage-title">{nt.title}</h2>
              <p className="wcev-stage-desc">{nt.summary}</p>
              <ul className="wcev-tldr">
                {nt.tldr.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <div className="wcev-changes">
                {nt.changes.map((ch) => (
                  <div key={ch.text} className="wcev-change-row">
                    <img src={ch.icon} alt="" />
                    <span className="wcev-pill subtle">{ch.tag}</span>
                    <span>{ch.text}</span>
                  </div>
                ))}
              </div>
              <div className="wcev-page-head-actions">
                <button
                  type="button"
                  className="wc-btn"
                  onClick={() =>
                    setModalState({ open: true, tab: 'notices', id: nt.id })
                  }
                >
                  {tr("Mở trong Popup")}</button>
                {nt.primaryAction && (
                  <Link to={nt.primaryAction.to} className="wc-btn primary">
                    {nt.primaryAction.label}
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <EventsModal
        open={modalState.open}
        initialTab={modalState.tab}
        initialId={modalState.id}
        onClose={() => setModalState((s) => ({ ...s, open: false }))}
      />
    </main>
  );
}
