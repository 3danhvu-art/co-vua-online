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
  const events = useMemo(() => getGameEvents(), []);
  const notices = useMemo(() => getGameNotices(), []);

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
    ? buildEventMilestones(selectedEvent.id, progress)
    : [];

  const modalNode = (
    <div
      className="wce-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="wce-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Tổng quan Sự kiện & Thông báo"
      >
        <header className="wce-modal-head">
          <div className="wce-tabs" role="tablist" aria-label="Chuyên mục">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'events'}
              className="wce-tab"
              onClick={() => setTab('events')}
            >
              <span>✦ Sự kiện</span>
              {unreadEvents > 0 && (
                <span className="wce-unread-pill" aria-label={`${unreadEvents} sự kiện chưa đọc`}>
                  {unreadEvents}
                </span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'notices'}
              className="wce-tab"
              onClick={() => setTab('notices')}
            >
              <span>✉ Thông báo & Cập nhật</span>
              {unreadNotices > 0 && (
                <span className="wce-unread-pill" aria-label={`${unreadNotices} thông báo chưa đọc`}>
                  {unreadNotices}
                </span>
              )}
            </button>
          </div>
          <button
            type="button"
            className="wce-close"
            aria-label="Đóng"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <div className="wce-modal-body">
          <aside className="wce-rail" aria-label={tab === 'events' ? 'Danh sách sự kiện' : 'Danh sách thông báo'}>
            {tab === 'events'
              ? events.map((ev) => {
                  const selected = ev.id === selectedEvent?.id;
                  const unread = !readIds.has(ev.id);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      className="wce-rail-item"
                      data-tone={ev.tone}
                      aria-selected={selected}
                      onClick={() => setSelectedEventId(ev.id)}
                    >
                      <img
                        className="wce-card-bg"
                        src={ev.banner}
                        alt=""
                        style={{ objectPosition: ev.artPosition }}
                      />
                      <span className="wce-card-fade" aria-hidden="true" />
                      <span className="wce-rail-content">
                        <span className="wce-rail-text">
                          <span className="wce-rail-sub">{ev.statusText}</span>
                          <span className="wce-rail-title">{ev.shortTitle}</span>
                        </span>
                        {unread ? (
                          <span className="wce-dot-unread" aria-label="Chưa đọc" />
                        ) : selected ? (
                          <span className="wce-rail-arrow" aria-hidden="true">▸</span>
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
                      className="wce-rail-item"
                      data-tone={nt.tone}
                      aria-selected={selected}
                      onClick={() => setSelectedNoticeId(nt.id)}
                    >
                      <img
                        className="wce-card-bg"
                        src={nt.banner}
                        alt=""
                        style={{ objectPosition: nt.artPosition }}
                      />
                      <span className="wce-card-fade" aria-hidden="true" />
                      <span className="wce-rail-content">
                        <span className="wce-rail-text">
                          <span className="wce-rail-sub">{nt.date}</span>
                          <span className="wce-rail-title">{nt.shortTitle}</span>
                        </span>
                        {unread ? (
                          <span className="wce-dot-unread" aria-label="Chưa đọc" />
                        ) : selected ? (
                          <span className="wce-rail-arrow" aria-hidden="true">▸</span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
          </aside>

          <section className="wce-stage" aria-live="polite">
            {tab === 'events' && selectedEvent && (
              <>
                <div className="wce-stage-scroll">
                  <div className="wce-stage-hero" data-tone={selectedEvent.tone}>
                    <img
                      className="wce-card-bg"
                      src={selectedEvent.banner}
                      alt=""
                      width={800}
                      height={120}
                      style={{ objectPosition: selectedEvent.artPosition }}
                    />
                    <span className="wce-card-fade" aria-hidden="true" />
                    <div className="wce-stage-hero-overlay">
                      <div className="wce-stage-meta">
                        <span className="wce-pill">{selectedEvent.badge}</span>
                        <span className="wce-pill subtle">{selectedEvent.statusText}</span>
                      </div>
                      <h2 className="wce-stage-title">{selectedEvent.title}</h2>
                      <span className="wce-hero-duration">{selectedEvent.duration}</span>
                    </div>
                  </div>

                  <p className="wce-stage-desc">{selectedEvent.summary}</p>

                  {milestones.length > 0 && (
                    <div>
                      <h3 className="wce-section-label">Tiến độ thử thách của bạn</h3>
                      <div className="wce-milestones">
                        {milestones.map((ms) => {
                          const pct = Math.round((ms.current / ms.target) * 100);
                          return (
                            <div key={ms.id} className="wce-ms-item">
                              <div className="wce-ms-top">
                                <span>{ms.label}</span>
                                <b>
                                  {ms.current}/{ms.target} · {ms.reward}
                                </b>
                              </div>
                              <div className="wce-ms-track" aria-hidden="true">
                                <div className="wce-ms-fill" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="wce-section-label">Điểm nổi bật & Phần thưởng</h3>
                    <div className="wce-tiles">
                      {selectedEvent.highlights.map((tile) => (
                        <div key={tile.label} className="wce-tile">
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

                <footer className="wce-stage-foot">
                  <Link
                    to={`/events/${selectedEvent.id}`}
                    className="wc-btn"
                    onClick={onClose}
                  >
                    Xem trang sự kiện
                  </Link>
                  <div className="wce-stage-actions">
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
                  </div>
                </footer>
              </>
            )}

            {tab === 'notices' && selectedNotice && (
              <>
                <div className="wce-stage-scroll">
                  <div className="wce-stage-hero" data-tone={selectedNotice.tone}>
                    <img
                      className="wce-card-bg"
                      src={selectedNotice.banner}
                      alt=""
                      width={800}
                      height={120}
                      style={{ objectPosition: selectedNotice.artPosition }}
                    />
                    <span className="wce-card-fade" aria-hidden="true" />
                    <div className="wce-stage-hero-overlay">
                      <div className="wce-stage-meta">
                        <span className="wce-pill">{selectedNotice.badge}</span>
                      </div>
                      <h2 className="wce-stage-title">{selectedNotice.title}</h2>
                      <span className="wce-hero-duration">Ngày đăng: {selectedNotice.date}</span>
                    </div>
                  </div>

                  <p className="wce-stage-desc">{selectedNotice.summary}</p>

                  <div>
                    <h3 className="wce-section-label">Tóm tắt nhanh</h3>
                    <ul className="wce-tldr">
                      {selectedNotice.tldr.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="wce-section-label">Chi tiết thay đổi</h3>
                    <div className="wce-changes">
                      {selectedNotice.changes.map((ch) => (
                        <div key={ch.text} className="wce-change-row">
                          <img src={ch.icon} alt="" />
                          <span className="wce-pill subtle">{ch.tag}</span>
                          <span>{ch.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <footer className="wce-stage-foot">
                  <button
                    type="button"
                    className="wc-btn"
                    onClick={() => markAllEventsRead(getAllTrackableIds())}
                  >
                    Đánh dấu tất cả đã đọc
                  </button>
                  <div className="wce-stage-actions">
                    <Link
                      to="/events?tab=notices"
                      className="wc-btn"
                      onClick={onClose}
                    >
                      Xem trang Tin tức
                    </Link>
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
