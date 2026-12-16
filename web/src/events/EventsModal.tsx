import { useSunMoonPublic } from './useSunMoonPublic';
import EventArt from './EventArt';
import { useLocale } from '../i18n/LocaleProvider';
import { useCopy } from '../i18n/extended/useCopy';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { onProgressMerged } from '../lib/supabaseProgress';
import {
  buildEventMilestones,
  getAllTrackableIds,
  getGameEvents,
  getGameNotices,
  readPlayerEventProgress,
} from './data';
import './events.css';
import {
  loadReadEventIds,
  markAllEventsRead,
  markEventRead,
  onEventsReadChange,
} from './storage';

type HubTab = 'events' | 'notices';

export default function EventsModal({
  open,
  initialTab = 'events',
  initialId,
  onClose,
}: {
  open: boolean;
  initialTab?: HubTab;
  initialId?: string;
  onClose: () => void;
}) {
  const tr = useCopy();
  const { locale } = useLocale();
  const sunMoonStatus = useSunMoonPublic(open);
  const events = useMemo(() => getGameEvents(locale,sunMoonStatus), [locale,sunMoonStatus]);
  const notices = useMemo(() => getGameNotices(locale), [locale]);

  const [tab, setTab] = useState<HubTab>(initialTab);
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id ?? '');
  const [selectedNoticeId, setSelectedNoticeId] = useState<string>(notices[0]?.id ?? '');
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadEventIds());
  const [progress, setProgress] = useState(() => readPlayerEventProgress());

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    if (initialId) {
      if (initialTab === 'events' && events.some((e) => e.id === initialId)) {
        setSelectedEventId(initialId);
      } else if (initialTab === 'notices' && notices.some((n) => n.id === initialId)) {
        setSelectedNoticeId(initialId);
      }
    }
  }, [open, initialTab, initialId, events, notices]);

  useEffect(() => {
    setProgress(readPlayerEventProgress());
    return onProgressMerged(() => setProgress(readPlayerEventProgress()));
  }, [open]);

  useEffect(() => {
    setReadIds(loadReadEventIds());
    return onEventsReadChange(() => setReadIds(loadReadEventIds()));
  }, []);

  const activeId = tab === 'events' ? selectedEventId : selectedNoticeId;

  useEffect(() => {
    if (!open || !activeId) return;
    markEventRead(activeId);
  }, [open, activeId]);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPaddingRight = body.style.paddingRight;
    const sbw = Math.max(0, window.innerWidth - html.clientWidth);

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    if (sbw > 0) body.style.paddingRight = `${sbw}px`;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.paddingRight = prevBodyPaddingRight;
    };
  }, [open, onClose]);

  if (!open) return null;

  const unreadEvents = events.filter((e) => !readIds.has(e.id)).length;
  const unreadNotices = notices.filter((n) => !readIds.has(n.id)).length;
  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? events[0];
  const selectedNotice = notices.find((n) => n.id === selectedNoticeId) ?? notices[0];
  const milestones = selectedEvent
    ? buildEventMilestones(selectedEvent.id, progress, locale)
    : [];

  const modalNode = (
    <div
      className="wcev-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="wcev-modal"
        role="dialog"
        aria-modal="true"
        aria-label={tr("Tổng quan Sự kiện & Thông báo")}
      >
        <header className="wcev-modal-head">
          <div className="wcev-tabs" role="tablist" aria-label={tr("Chuyên mục")}>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'events'}
              className="wcev-tab"
              onClick={() => setTab('events')}
            >
              <span>{tr("✦ Sự kiện")}</span>
              {unreadEvents > 0 && (
                <span className="wcev-unread-pill" aria-label={tr("Bạn có {0} thông báo chưa đọc", unreadEvents)}>
                  {unreadEvents}
                </span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'notices'}
              className="wcev-tab"
              onClick={() => setTab('notices')}
            >
              <span>{tr("✉ Thông báo & Cập nhật")}</span>
              {unreadNotices > 0 && (
                <span className="wcev-unread-pill" aria-label={tr("Bạn có {0} thông báo chưa đọc", unreadNotices)}>
                  {unreadNotices}
                </span>
              )}
            </button>
          </div>
          <button
            type="button"
            className="wcev-close"
            aria-label={tr("Đóng")}
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <div className="wcev-modal-body">
          <aside className="wcev-rail" aria-label={tab === 'events' ? tr("Danh sách sự kiện") : tr("Danh sách thông báo")}>
            {tab === 'events'
              ? events.map((ev) => {
                  const selected = ev.id === selectedEvent?.id;
                  const unread = !readIds.has(ev.id);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      className="wcev-rail-item"
                      data-tone={ev.tone}
                      aria-selected={selected}
                      onClick={() => setSelectedEventId(ev.id)}
                    >
                      <EventArt
                        className="wcev-card-bg"
                        artSet={ev.artSet}
                        variant="banner"
                        fallback={ev.banner}
                        style={{ objectPosition: ev.artPosition }}
                      />
                      <span className="wcev-card-fade" aria-hidden="true" />
                      <span className="wcev-rail-content">
                        <span className="wcev-rail-text">
                          <span className="wcev-rail-sub">{ev.statusText}</span>
                          <span className="wcev-rail-title">{ev.shortTitle}</span>
                        </span>
                        {unread ? (
                          <span className="wcev-dot-unread" aria-label={tr("Chưa đọc")} />
                        ) : selected ? (
                          <span className="wcev-rail-arrow" aria-hidden="true">▸</span>
                        ) : null}
                      </span>
                    </button>
                  );
                })
              : notices.map((nt) => {
                  const selected = nt.id === selectedNotice?.id;
                  const unread = !readIds.has(nt.id);
                  return (
                    <button
                      key={nt.id}
                      type="button"
                      className="wcev-rail-item"
                      data-tone={nt.tone}
                      aria-selected={selected}
                      onClick={() => setSelectedNoticeId(nt.id)}
                    >
                      <img
                        className="wcev-card-bg"
                        src={nt.banner}
                        alt=""
                        style={{ objectPosition: nt.artPosition }}
                      />
                      <span className="wcev-card-fade" aria-hidden="true" />
                      <span className="wcev-rail-content">
                        <span className="wcev-rail-text">
                          <span className="wcev-rail-sub">{nt.date}</span>
                          <span className="wcev-rail-title">{nt.shortTitle}</span>
                        </span>
                        {unread ? (
                          <span className="wcev-dot-unread" aria-label={tr("Chưa đọc")} />
                        ) : selected ? (
                          <span className="wcev-rail-arrow" aria-hidden="true">▸</span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
          </aside>

          <section className="wcev-stage" aria-live="polite">
            {tab === 'events' && selectedEvent && (
              <>
                <div className="wcev-stage-scroll">
                  <div className="wcev-stage-hero" data-tone={selectedEvent.tone}>
                    <EventArt
                      className="wcev-card-bg"
                      artSet={selectedEvent.artSet}
                      variant="cover"
                      fallback={selectedEvent.cover}
                      style={{ objectPosition: 'center' }}
                    />
                    <span className="wcev-card-fade" aria-hidden="true" />
                    <div className="wcev-stage-hero-overlay">
                      <div className="wcev-stage-meta">
                        <span className="wcev-pill">{selectedEvent.badge}</span>
                        <span className="wcev-pill subtle">{selectedEvent.statusText}</span>
                      </div>
                      <h2 className="wcev-stage-title">{selectedEvent.title}</h2>
                      <span className="wcev-hero-duration">{selectedEvent.duration}</span>
                    </div>
                  </div>

                  <p className="wcev-stage-desc">{selectedEvent.summary}</p>

                  {milestones.length > 0 && (
                    <div>
                      <h3 className="wcev-section-label">{tr("Tiến độ thử thách của bạn")}</h3>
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
                    </div>
                  )}

                  <div>
                    <h3 className="wcev-section-label">{tr("Điểm nổi bật & Phần thưởng")}</h3>
                    <div className="wcev-tiles">
                      {selectedEvent.highlights.map((tile) => (
                        <div key={tile.label} className="wcev-tile">
                          <img src={tile.icon} alt="" />
                          <div>
                            <small>{tile.label}</small>
                            <strong>{tile.value}</strong>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <footer className="wcev-stage-foot">
                  <Link
                    to={`/events/${selectedEvent.id}`}
                    className="wc-btn"
                    onClick={onClose}
                  >
                    {tr("Xem trang sự kiện")}</Link>
                  {selectedEvent.id !== 'sun-moon-launch' && <div className="wcev-stage-actions">
                    {selectedEvent.secondaryAction && (
                      <Link
                        to={selectedEvent.secondaryAction.to}
                        className="wc-btn"
                        onClick={onClose}
                      >
                        {selectedEvent.secondaryAction.label}
                      </Link>
                    )}
                    <Link
                      to={selectedEvent.primaryAction.to}
                      className="wc-btn primary"
                      onClick={onClose}
                    >
                      {selectedEvent.primaryAction.label}
                    </Link>
                  </div>}
                </footer>
              </>
            )}

            {tab === 'notices' && selectedNotice && (
              <>
                <div className="wcev-stage-scroll">
                  <div className="wcev-stage-hero" data-tone={selectedNotice.tone}>
                    <img
                      className="wcev-card-bg"
                      src={selectedNotice.banner}
                      alt=""
                      width={800}
                      height={120}
                      style={{ objectPosition: selectedNotice.artPosition }}
                    />
                    <span className="wcev-card-fade" aria-hidden="true" />
                    <div className="wcev-stage-hero-overlay">
                      <div className="wcev-stage-meta">
                        <span className="wcev-pill">{selectedNotice.badge}</span>
                      </div>
                      <h2 className="wcev-stage-title">{selectedNotice.title}</h2>
                      <span className="wcev-hero-duration">{tr("Ngày đăng:") + ' '}{selectedNotice.date}</span>
                    </div>
                  </div>

                  <p className="wcev-stage-desc">{selectedNotice.summary}</p>

                  <div>
                    <h3 className="wcev-section-label">{tr("Tóm tắt nhanh")}</h3>
                    <ul className="wcev-tldr">
                      {selectedNotice.tldr.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="wcev-section-label">{tr("Chi tiết thay đổi")}</h3>
                    <div className="wcev-changes">
                      {selectedNotice.changes.map((ch) => (
                        <div key={ch.text} className="wcev-change-row">
                          <img src={ch.icon} alt="" />
                          <span className="wcev-pill subtle">{ch.tag}</span>
                          <span>{ch.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <footer className="wcev-stage-foot">
                  <button
                    type="button"
                    className="wc-btn"
                    onClick={() => markAllEventsRead(getAllTrackableIds())}
                  >
                    {tr("Đánh dấu tất cả đã đọc")}</button>
                  <div className="wcev-stage-actions">
                    <Link
                      to="/events?tab=notices"
                      className="wc-btn"
                      onClick={onClose}
                    >
                      {tr("Xem trang Tin tức")}</Link>
                    {selectedNotice.primaryAction && (
                      <Link
                        to={selectedNotice.primaryAction.to}
                        className="wc-btn primary"
                        onClick={onClose}
                      >
                        {selectedNotice.primaryAction.label}
                      </Link>
                    )}
                  </div>
                </footer>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}
