import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { getAllTrackableIds } from '../events/data';
import { loadReadEventIds, onEventsReadChange } from '../events/storage';
import { useLocale } from '../i18n/LocaleProvider';
import { PixelDialog } from '../ui/components';
import PlayerAvatar from './PlayerAvatar';
import {
  type Friend, listFriends, listMatchInvites, type MatchInvite, respondFriendRequest, respondMatchInvite,
} from './api';
import { matchRoomPath, type MatchRoomState } from './matchRoom';
import { socialTotal, useSocial } from './SocialContext';
import { inviteDetails, MailIcon, useSocialError } from './shared';
import './social.css';

/** Số tin tức/sự kiện trong game chưa đọc (cùng nguồn với khung Sự kiện ở sảnh). */
function useNewsUnread() {
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadEventIds());
  useEffect(() => onEventsReadChange(() => setReadIds(loadReadEventIds())), []);
  const all = useMemo(() => getAllTrackableIds(), []);
  return all.filter((id) => !readIds.has(id)).length;
}

/**
 * Nút hòm thư trên thanh trên cùng: lời mời trận, lời mời kết bạn, tin nhắn chưa đọc và
 * thông báo trò chơi. Thay cho nút Sự kiện cũ.
 */
export function InboxButton({ onOpenNotices }: { onOpenNotices?: () => void }) {
  const { t } = useLocale();
  const social = useSocial();
  const news = useNewsUnread();
  const [open, setOpen] = useState(false);
  const total = (social ? socialTotal(social.summary) : 0) + news;
  const label = total > 0 ? t('social.inboxLabel', total) : t('social.inbox');
  return (
    <>
      <button
        type="button"
        className="wc-btn icon wcs-inbox-btn"
        aria-label={label}
        title={t('social.inbox')}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <MailIcon />
        {total > 0 && <span className="wcs-badge" aria-hidden>{total > 99 ? '99+' : total}</span>}
      </button>
      <InboxDialog
        open={open}
        onClose={() => setOpen(false)}
        news={news}
        onOpenNotices={onOpenNotices && (() => {
          setOpen(false);
          onOpenNotices();
        })}
      />
    </>
  );
}

function InboxDialog({ open, onClose, news, onOpenNotices }: {
  open: boolean;
  onClose: () => void;
  news: number;
  onOpenNotices?: () => void;
}) {
  const { t } = useLocale();
  const social = useSocial();
  const navigate = useNavigate();
  const errorText = useSocialError();
  const [invites, setInvites] = useState<MatchInvite[]>([]);
  const [people, setPeople] = useState<Friend[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const client = social?.client;
  const version = social?.version;
  useEffect(() => {
    if (!open || !client) return;
    let current = true;
    void Promise.all([listMatchInvites(client), listFriends(client)]).then(
      ([nextInvites, nextPeople]) => {
        if (!current) return;
        setInvites(nextInvites);
        setPeople(nextPeople);
      },
      (e) => current && setError(errorText(e)),
    );
    return () => void (current = false);
  }, [open, client, version, errorText]);

  const run = useCallback(async (key: string, task: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
      social?.refresh();
    }
  }, [errorText, social]);

  const requests = people.filter((p) => p.status === 'incoming');
  const unread = people.filter((p) => p.status === 'friend' && p.unread > 0);
  const empty = invites.length === 0 && requests.length === 0 && unread.length === 0 && news === 0;

  return (
    <PixelDialog
      open={open}
      onClose={onClose}
      className="wcs-inbox"
      title={t('social.inbox')}
      actions={
        <>
          <Link className="wc-btn" to="/friends" onClick={onClose}>{t('social.friends')}</Link>
          <button type="button" className="wc-btn primary" data-autofocus onClick={onClose}>{t('social.close')}</button>
        </>
      }
    >
      {error && <p className="wc-error" role="alert">{error}</p>}
      {social && invites.length > 0 && (
        <section className="wcs-inbox-group" aria-labelledby="wcs-inbox-invites">
          <h3 id="wcs-inbox-invites">{t('social.matchInvites')}</h3>
          <ul className="wcs-list">
            {invites.map((invite) => (
              <li key={invite.id} className="wcs-row">
                <PlayerAvatar userId={invite.fromId} name={invite.fromName} size={36} />
                <span className="wcs-row-main">
                  <strong>{t('social.invitedYou', invite.fromName)}</strong>
                  <small>{inviteDetails(t, invite)}</small>
                </span>
                <span className="wcs-row-actions">
                  <button
                    type="button"
                    className="wc-btn primary"
                    disabled={busy !== null}
                    onClick={() => void run(invite.id, async () => {
                      const room = await respondMatchInvite(social.client, invite.id, true);
                      if (!room) return;
                      onClose();
                      navigate(matchRoomPath(room.roomCode), { state: { invite: room } satisfies MatchRoomState });
                    })}
                  >
                    {t('social.join')}
                  </button>
                  <button
                    type="button"
                    className="wc-btn"
                    disabled={busy !== null}
                    onClick={() => void run(invite.id, async () => {
                      await respondMatchInvite(social.client, invite.id, false);
                      setInvites((list) => list.filter((i) => i.id !== invite.id));
                    })}
                  >
                    {t('social.decline')}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {social && requests.length > 0 && (
        <section className="wcs-inbox-group" aria-labelledby="wcs-inbox-requests">
          <h3 id="wcs-inbox-requests">{t('social.friendRequests')}</h3>
          <ul className="wcs-list">
            {requests.map((person) => (
              <li key={person.userId} className="wcs-row">
                <PlayerAvatar userId={person.userId} name={person.name} size={36} />
                <span className="wcs-row-main">
                  <strong>{person.name}</strong>
                  <small>{t('social.rating', person.rating)}</small>
                </span>
                <span className="wcs-row-actions">
                  <button
                    type="button"
                    className="wc-btn primary"
                    disabled={busy !== null}
                    onClick={() => void run(person.userId, () => respondFriendRequest(social.client, person.userId, true).then(() => {}))}
                  >
                    {t('social.accept')}
                  </button>
                  <button
                    type="button"
                    className="wc-btn"
                    disabled={busy !== null}
                    onClick={() => void run(person.userId, () => respondFriendRequest(social.client, person.userId, false).then(() => {}))}
                  >
                    {t('social.decline')}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {social && unread.length > 0 && (
        <section className="wcs-inbox-group" aria-labelledby="wcs-inbox-messages">
          <h3 id="wcs-inbox-messages">{t('social.newMessages')}</h3>
          <ul className="wcs-list">
            {unread.map((person) => (
              <li key={person.userId}>
                <Link className="wcs-row wcs-row-link" to={`/friends?chat=${person.userId}`} onClick={onClose}>
                  <PlayerAvatar userId={person.userId} name={person.name} size={36} />
                  <span className="wcs-row-main">
                    <strong>{person.name}</strong>
                    <small>{t('social.unreadFrom', person.unread)}</small>
                  </span>
                  <span className="wcs-count" aria-hidden>{person.unread}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="wcs-inbox-group" aria-labelledby="wcs-inbox-news">
        <h3 id="wcs-inbox-news">{t('social.news')}</h3>
        <div className="wcs-row">
          <span className="wcs-row-main">
            <strong>{news > 0 ? t('social.newsUnread', news) : t('social.newsNone')}</strong>
          </span>
          <span className="wcs-row-actions">
            {onOpenNotices
              ? <button type="button" className="wc-btn" onClick={onOpenNotices}>{t('social.newsOpen')}</button>
              : <Link className="wc-btn" to="/events" onClick={onClose}>{t('social.newsOpen')}</Link>}
          </span>
        </div>
      </section>
      {empty && <p className="wc-hint">{t('social.inboxEmpty')}</p>}
    </PixelDialog>
  );
}
