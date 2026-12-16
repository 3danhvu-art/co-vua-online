import { useSunMoonPublic } from './useSunMoonPublic';
import EventArt from './EventArt';
import type { Theme } from '../ui/theme';
import { useLocale } from '../i18n/LocaleProvider';
import { useCopy } from '../i18n/extended/useCopy';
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
  const tr = useCopy();
  const { unreadCount } = useUnreadCount();

  return (
    <button
      type="button"
      className="wc-btn wcev-top-btn"
      aria-label={tr("Sự kiện & Thông báo")}
      onClick={onOpen}
    >
      <span className="wcev-top-mark" aria-hidden="true">✦</span>
      <span className="wcp-hide-s">{tr("Sự kiện")}</span>
      {unreadCount > 0 && (
        <span className="wcev-top-badge" aria-label={tr("Bạn có {0} thông báo chưa đọc", unreadCount)}>
          {unreadCount}
        </span>
      )}
    </button>
  );
}

export function LobbyEventsPanel({
  theme,
  onOpenHub,
}: {
  theme: Theme;
  onOpenHub: (tab: 'events' | 'notices', id?: string) => void;
}) {
  const tr = useCopy();
  const { locale } = useLocale();
  const sunMoonStatus = useSunMoonPublic();
  const events = useMemo(() => getGameEvents(locale,sunMoonStatus), [locale,sunMoonStatus]);
  const notices = useMemo(() => getGameNotices(locale), [locale]);
  const { readIds, unreadCount } = useUnreadCount();
  const topNotice = notices[0];

  return (
    <div className="wcev-menu-panel">
      <button
        type="button"
        className="wcev-hub-btn"
        data-theme={theme}
        data-tone="solar"
        onClick={() => onOpenHub('events', events[0]?.id)}
      >
        <EventArt
          className="wcev-card-bg"
          variant="overview"
          theme={theme}
          style={{ objectPosition: '78% center' }}
        />
        <span className="wcev-card-fade" aria-hidden="true" />
        <span className="wcev-hub-content">
          <span className="wcev-hub-title">
            <span aria-hidden="true">✦</span>
            <span>{tr("Tổng quan Sự kiện")}</span>
          </span>
          {unreadCount > 0 && (
            <span className="wcev-unread-pill" aria-label={tr("Bạn có {0} thông báo chưa đọc", unreadCount)}>
              {unreadCount}
            </span>
          )}
        </span>
      </button>

      <div className="wcev-bar-list" aria-label={tr("Thanh sự kiện nhanh")}>
        {events.map((ev) => {
          const unread = !readIds.has(ev.id);
          return (
            <button
              key={ev.id}
              type="button"
              className="wcev-bar"
              data-tone={ev.tone}
              onClick={() => onOpenHub('events', ev.id)}
            >
              <EventArt
                className="wcev-card-bg"
                artSet={ev.artSet}
                variant="banner"
                fallback={ev.banner}
                style={{ objectPosition: ev.artPosition }}
              />
              <span className="wcev-card-fade" aria-hidden="true" />
              <span className="wcev-bar-content">
                <span className="wcev-bar-body">
                  <span className="wcev-bar-name">{ev.shortTitle}</span>
                  <span className="wcev-bar-meta">{ev.statusText}</span>
                </span>
                <span className="wcev-bar-right">
                  {unread && <span className="wcev-dot-unread" aria-label={tr("Chưa đọc")} />}
                  <span aria-hidden="true">›</span>
                </span>
              </span>
            </button>
          );
        })}

        {topNotice && (
          <button
            type="button"
            className="wcev-bar"
            data-tone={topNotice.tone}
            onClick={() => onOpenHub('notices', topNotice.id)}
          >
            <img
              className="wcev-card-bg"
              src={topNotice.banner}
              alt=""
              style={{ objectPosition: topNotice.artPosition }}
            />
            <span className="wcev-card-fade" aria-hidden="true" />
            <span className="wcev-bar-content">
              <span className="wcev-bar-body">
                <span className="wcev-bar-name">{topNotice.shortTitle}</span>
                <span className="wcev-bar-meta">{topNotice.badge} · {topNotice.date}</span>
              </span>
              <span className="wcev-bar-right">
                {!readIds.has(topNotice.id) && (
                  <span className="wcev-dot-unread" aria-label={tr("Chưa đọc")} />
                )}
                <span aria-hidden="true">›</span>
              </span>
            </span>
          </button>
        )}
      </div>

      <div className="wcev-menu-footer">
        <Link to="/events" className="wcev-menu-all">
          {tr("Trang Sự kiện & Tin tức →")}</Link>
      </div>
    </div>
  );
}
