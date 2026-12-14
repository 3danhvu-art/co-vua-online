import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { getAllTrackableIds, getGameEvents, getGameNotices } from './data';
import './events.css';
import { loadReadEventIds, onEventsReadChange } from './storage';

function useUnreadCount() {
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadEventIds());

  useEffect(() => {
    setReadIds(loadReadEventIds());
    return onEventsReadChange(() => setReadIds(loadReadEventIds()));
  }, []);

  const allIds = useMemo(() => getAllTrackableIds(), []);
  const unreadCount = allIds.filter((id) => !readIds.has(id)).length;
  return { readIds, unreadCount };
}

export function EventsHubTrigger({ onOpen }: { onOpen: () => void }) {
  const { unreadCount } = useUnreadCount();

  return (
    <button
      type="button"
      className="wc-btn wce-top-btn"
      aria-label="Sự kiện & Thông báo"
      onClick={onOpen}
    >
      <span className="wce-top-mark" aria-hidden="true">✦</span>
      <span className="wcp-hide-s">Sự kiện</span>
      {unreadCount > 0 && (
        <span className="wce-top-badge" aria-label={`${unreadCount} tin chưa đọc`}>
          {unreadCount}
        </span>
      )}
    </button>
  );
}

export function LobbyEventsPanel({
  onOpenHub,
}: {
  onOpenHub: (tab: 'events' | 'notices', id?: string) => void;
}) {
  const events = useMemo(() => getGameEvents(), []);
  const notices = useMemo(() => getGameNotices(), []);
  const { readIds, unreadCount } = useUnreadCount();
  const topNotice = notices[0];

  return (
    <div className="wce-menu-panel">
      <button
        type="button"
        className="wce-hub-btn"
        data-tone="solar"
        onClick={() => onOpenHub('events', events[0]?.id)}
      >
        {events[0] && (
          <img
            className="wce-card-bg"
            src={events[0].banner}
            alt=""
            style={{ objectPosition: '62% center' }}
          />
        )}
        <span className="wce-card-fade" aria-hidden="true" />
        <span className="wce-hub-content">
          <span className="wce-hub-title">
            <span aria-hidden="true">✦</span>
            <span>Tổng quan Sự kiện</span>
          </span>
          {unreadCount > 0 && (
            <span className="wce-unread-pill" aria-label={`${unreadCount} chưa đọc`}>
              {unreadCount}
            </span>
          )}
        </span>
      </button>

      <div className="wce-bar-list" aria-label="Thanh sự kiện nhanh">
        {events.map((ev) => {
          const unread = !readIds.has(ev.id);
          return (
            <button
              key={ev.id}
              type="button"
              className="wce-bar"
              data-tone={ev.tone}
              onClick={() => onOpenHub('events', ev.id)}
            >
              <img
                className="wce-card-bg"
                src={ev.banner}
                alt=""
                style={{ objectPosition: ev.artPosition }}
              />
              <span className="wce-card-fade" aria-hidden="true" />
              <span className="wce-bar-content">
                <span className="wce-bar-body">
                  <span className="wce-bar-name">{ev.shortTitle}</span>
                  <span className="wce-bar-meta">{ev.statusText}</span>
                </span>
                <span className="wce-bar-right">
                  {unread && <span className="wce-dot-unread" aria-label="Chưa đọc" />}
                  <span aria-hidden="true">›</span>
                </span>
              </span>
            </button>
          );
        })}

        {topNotice && (
          <button
            type="button"
            className="wce-bar"
            data-tone={topNotice.tone}
            onClick={() => onOpenHub('notices', topNotice.id)}
          >
            <img
              className="wce-card-bg"
              src={topNotice.banner}
              alt=""
              style={{ objectPosition: topNotice.artPosition }}
            />
            <span className="wce-card-fade" aria-hidden="true" />
            <span className="wce-bar-content">
              <span className="wce-bar-body">
                <span className="wce-bar-name">{topNotice.shortTitle}</span>
                <span className="wce-bar-meta">{topNotice.badge} · {topNotice.date}</span>
              </span>
              <span className="wce-bar-right">
                {!readIds.has(topNotice.id) && (
                  <span className="wce-dot-unread" aria-label="Chưa đọc" />
                )}
                <span aria-hidden="true">›</span>
              </span>
            </span>
          </button>
        )}
      </div>

      <div className="wce-menu-footer">
        <Link to="/events" className="wce-menu-all">
          Trang Sự kiện & Tin tức →
        </Link>
      </div>
    </div>
  );
}
