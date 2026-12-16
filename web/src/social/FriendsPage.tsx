import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useLocale } from '../i18n/LocaleProvider';
import { PixelAvatar, PixelDialog } from '../ui/components';
import {
  type BlockedPlayer, blockUser, type Friend, isUserId, listBlocked, listFriends, type PlayerHit, removeFriend,
  respondFriendRequest, searchPlayers, sendFriendRequest, unblockUser,
} from './api';
import ChatPanel from './ChatPanel';
import { useSocial } from './SocialContext';
import { useSocialError } from './shared';
import './social.css';

type Tab = 'friends' | 'requests' | 'blocked';
type Confirm = { kind: 'unfriend' | 'block'; userId: string; name: string };

/** /friends: tìm người chơi, bạn bè, lời mời, danh sách chặn và khung chat. */
export default function FriendsPage() {
  const { t } = useLocale();
  const social = useSocial();
  const errorText = useSocialError();
  const [params, setParams] = useSearchParams();
  const chatId = params.get('chat');
  const [tab, setTab] = useState<Tab>('friends');
  const [people, setPeople] = useState<Friend[] | null>(null);
  const [blocked, setBlocked] = useState<BlockedPlayer[]>([]);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<PlayerHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const client = social?.client;
  const version = social?.version;

  useEffect(() => {
    if (!client) return;
    let current = true;
    void Promise.all([listFriends(client), listBlocked(client)]).then(
      ([nextPeople, nextBlocked]) => {
        if (!current) return;
        setPeople(nextPeople);
        setBlocked(nextBlocked);
      },
      (e) => current && setError(errorText(e)),
    );
    return () => void (current = false);
  }, [client, version, errorText]);

  // Tìm sau khi ngừng gõ một chút.
  useEffect(() => {
    const text = query.trim();
    if (!client || text.length < 2) {
      setHits(null);
      setSearching(false);
      return;
    }
    let current = true;
    setSearching(true);
    const timer = setTimeout(() => {
      void searchPlayers(client, text).then(
        (next) => current && setHits(next),
        (e) => current && setError(errorText(e)),
      ).finally(() => current && setSearching(false));
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [client, query, version, errorText]);

  const run = useCallback(async (key: string, task: () => Promise<string | null | void>) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      const message = await task();
      if (message) setNotice(message);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
      social?.refresh();
    }
  }, [errorText, social]);

  if (!social) return null;
  const { client: db } = social;

  const friends = people?.filter((p) => p.status === 'friend') ?? [];
  const incoming = people?.filter((p) => p.status === 'incoming') ?? [];
  const outgoing = people?.filter((p) => p.status === 'outgoing') ?? [];
  const chatting = isUserId(chatId) ? people?.find((p) => p.userId === chatId) ?? null : null;
  const openChat = (userId: string | null) => {
    const next = new URLSearchParams(params);
    if (userId) next.set('chat', userId);
    else next.delete('chat');
    setParams(next, { replace: !userId });
  };

  const add = (hit: { userId: string; name: string }) => run(hit.userId, async () => {
    const result = await sendFriendRequest(db, hit.userId);
    return result === 'accepted' || result === 'already_friends'
      ? t('social.nowFriends', hit.name)
      : t('social.requestSent', hit.name);
  });
  const answer = (person: Friend, accept: boolean) => run(person.userId, async () => {
    await respondFriendRequest(db, person.userId, accept);
    return accept ? t('social.nowFriends', person.name) : null;
  });

  function relationAction(hit: PlayerHit) {
    switch (hit.relation) {
      case 'friend':
        return <button type="button" className="wc-btn" onClick={() => openChat(hit.userId)}>{t('social.message')}</button>;
      case 'outgoing':
        return (
          <button type="button" className="wc-btn" disabled={busy !== null} onClick={() => void run(hit.userId, () => removeFriend(db, hit.userId))}>
            {t('social.cancelRequest')}
          </button>
        );
      case 'incoming':
        return (
          <button type="button" className="wc-btn primary" disabled={busy !== null} onClick={() => void add(hit)}>
            {t('social.accept')}
          </button>
        );
      default:
        return (
          <button type="button" className="wc-btn primary" disabled={busy !== null} onClick={() => void add(hit)}>
            {t('social.addFriend')}
          </button>
        );
    }
  }

  return (
    <div className={`wcs-page${chatting ? ' chatting' : ''}`}>
      <div className="wcs-side">
        <h1 className="wcs-title">{t('social.title')}</h1>

        <section className="wc-panel wcs-search" aria-labelledby="wcs-search-label">
          <label className="wc-field" htmlFor="wcs-search-input">
            <span id="wcs-search-label">{t('social.searchLabel')}</span>
            <input
              id="wcs-search-input"
              type="search"
              value={query}
              maxLength={20}
              autoComplete="off"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {query.trim().length < 2 && <p className="wc-hint">{t('social.searchHint')}</p>}
          {searching && <p className="wc-hint" role="status">{t('social.searching')}</p>}
          {!searching && hits?.length === 0 && <p className="wc-hint" role="status">{t('social.searchEmpty')}</p>}
          {hits && hits.length > 0 && (
            <ul className="wcs-list" aria-label={t('social.searchLabel')}>
              {hits.map((hit) => (
                <li key={hit.userId} className="wcs-row">
                  <PixelAvatar name={hit.name} size={36} />
                  <span className="wcs-row-main">
                    <strong>{hit.name}</strong>
                    <small>{t('social.rating', hit.rating)}</small>
                  </span>
                  <span className="wcs-row-actions">{relationAction(hit)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {notice && <p className="wc-hint wcs-notice" role="status">{notice}</p>}
        {error && <p className="wc-error" role="alert">{error}</p>}

        <section className="wc-panel wcs-lists">
          <fieldset className="wc-seg wcs-tabs" aria-label={t('social.title')}>
            {([
              ['friends', t('social.tabFriends', friends.length)],
              ['requests', t('social.tabRequests', incoming.length + outgoing.length)],
              ['blocked', t('social.tabBlocked')],
            ] as const).map(([value, label]) => (
              <label key={value}>
                <input type="radio" name="wcs-tab" checked={tab === value} onChange={() => setTab(value)} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          {people === null && !error && <p className="wc-hint" role="status">{t('social.loading')}</p>}

          {people && tab === 'friends' && (friends.length === 0
            ? <p className="wc-hint">{t('social.noFriends')}</p>
            : (
              <ul className="wcs-list">
                {friends.map((f) => (
                  <li key={f.userId} className={`wcs-row${f.userId === chatId ? ' active' : ''}`}>
                    <PixelAvatar name={f.name} size={36} />
                    <span className="wcs-row-main">
                      <strong>{f.name}</strong>
                      <small>{t('social.rating', f.rating)}</small>
                    </span>
                    {f.unread > 0 && <span className="wcs-count" aria-label={t('social.unreadBadge', f.unread)}>{f.unread}</span>}
                    <span className="wcs-row-actions">
                      <button type="button" className="wc-btn primary" onClick={() => openChat(f.userId)}>{t('social.message')}</button>
                      <details className="wcs-more">
                        <summary className="wc-btn" aria-label={t('social.moreFor', f.name)}>⋯</summary>
                        <div className="wcs-more-menu">
                          <button type="button" className="wc-btn" onClick={() => setConfirm({ kind: 'unfriend', userId: f.userId, name: f.name })}>{t('social.unfriend')}</button>
                          <button type="button" className="wc-btn danger" onClick={() => setConfirm({ kind: 'block', userId: f.userId, name: f.name })}>{t('social.block')}</button>
                        </div>
                      </details>
                    </span>
                  </li>
                ))}
              </ul>
            ))}

          {people && tab === 'requests' && (incoming.length + outgoing.length === 0
            ? <p className="wc-hint">{t('social.noRequests')}</p>
            : (
              <ul className="wcs-list">
                {incoming.map((p) => (
                  <li key={p.userId} className="wcs-row">
                    <PixelAvatar name={p.name} size={36} />
                    <span className="wcs-row-main">
                      <strong>{p.name}</strong>
                      <small>{t('social.incoming')}</small>
                    </span>
                    <span className="wcs-row-actions">
                      <button type="button" className="wc-btn primary" disabled={busy !== null} onClick={() => void answer(p, true)}>{t('social.accept')}</button>
                      <button type="button" className="wc-btn" disabled={busy !== null} onClick={() => void answer(p, false)}>{t('social.decline')}</button>
                      <button type="button" className="wc-btn danger" disabled={busy !== null} onClick={() => setConfirm({ kind: 'block', userId: p.userId, name: p.name })}>{t('social.block')}</button>
                    </span>
                  </li>
                ))}
                {outgoing.map((p) => (
                  <li key={p.userId} className="wcs-row">
                    <PixelAvatar name={p.name} size={36} />
                    <span className="wcs-row-main">
                      <strong>{p.name}</strong>
                      <small>{t('social.outgoing')}</small>
                    </span>
                    <span className="wcs-row-actions">
                      <button type="button" className="wc-btn" disabled={busy !== null} onClick={() => void run(p.userId, () => removeFriend(db, p.userId))}>{t('social.cancelRequest')}</button>
                    </span>
                  </li>
                ))}
              </ul>
            ))}

          {people && tab === 'blocked' && (blocked.length === 0
            ? <p className="wc-hint">{t('social.noBlocked')}</p>
            : (
              <ul className="wcs-list">
                {blocked.map((b) => (
                  <li key={b.userId} className="wcs-row">
                    <PixelAvatar name={b.name} size={36} />
                    <span className="wcs-row-main"><strong>{b.name}</strong></span>
                    <span className="wcs-row-actions">
                      <button type="button" className="wc-btn" disabled={busy !== null} onClick={() => void run(b.userId, () => unblockUser(db, b.userId))}>{t('social.unblock')}</button>
                    </span>
                  </li>
                ))}
              </ul>
            ))}
        </section>
      </div>

      <div className="wcs-main">
        {chatting
          ? <ChatPanel key={chatting.userId} friend={chatting} onBack={() => openChat(null)} />
          : <section className="wc-panel wcs-chat wcs-chat-empty"><p className="wc-hint">{t('social.chatPick')}</p></section>}
      </div>

      <PixelDialog
        open={confirm !== null}
        tone="danger"
        onClose={() => setConfirm(null)}
        title={confirm ? t(confirm.kind === 'block' ? 'social.confirmBlockTitle' : 'social.confirmUnfriendTitle', confirm.name) : ''}
        actions={
          <>
            <button type="button" className="wc-btn" data-autofocus onClick={() => setConfirm(null)}>{t('social.cancel')}</button>
            <button
              type="button"
              className="wc-btn danger"
              onClick={() => {
                const c = confirm;
                setConfirm(null);
                if (!c) return;
                if (c.userId === chatId) openChat(null);
                void run(c.userId, () => (c.kind === 'block' ? blockUser(db, c.userId) : removeFriend(db, c.userId)));
              }}
            >
              {confirm?.kind === 'block' ? t('social.block') : t('social.unfriend')}
            </button>
          </>
        }
      >
        {confirm && <p>{t(confirm.kind === 'block' ? 'social.confirmBlockText' : 'social.confirmUnfriendText')}</p>}
      </PixelDialog>
    </div>
  );
}
