import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import PlayerAvatar from './PlayerAvatar';
import {
  type DirectMessage, type Friend, loadConversation, markConversationRead, MESSAGE_LIMIT, sendDirectMessage,
} from './api';
import { useSocial } from './SocialContext';
import { useSocialError } from './shared';

/** Khung chat với một người bạn. Tin mới đến qua ping realtime của hòm thư. */
export default function ChatPanel({ friend, onBack }: { friend: Friend; onBack?: () => void }) {
  const { t, locale } = useLocale();
  const social = useSocial();
  const errorText = useSocialError();
  const [messages, setMessages] = useState<DirectMessage[] | null>(null);
  const [hasOlder, setHasOlder] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const stick = useRef(true);

  const client = social?.client;
  const me = social?.userId;
  const event = social?.lastEvent;
  const refresh = social?.refresh;
  const canSend = friend.status === 'friend';

  const loadLatest = useCallback(async () => {
    if (!client || !me) return;
    const latest = await loadConversation(client, me, friend.userId);
    setMessages((old) => {
      if (!old) {
        setHasOlder(latest.length >= 50);
        return latest;
      }
      const seen = new Set(old.map((m) => m.id));
      return [...old, ...latest.filter((m) => !seen.has(m.id))].sort((a, b) => a.id - b.id);
    });
    if (latest.some((m) => m.sender === friend.userId && !m.readAt)) {
      await markConversationRead(client, friend.userId);
      refresh?.();
    }
  }, [client, me, friend.userId, refresh]);

  useEffect(() => {
    setMessages(null);
    setError(null);
    setDraft('');
    stick.current = true;
    void loadLatest().catch((e) => setError(errorText(e)));
    // Chỉ tải lại khi đổi người; tin mới đi qua effect bên dưới.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [friend.userId]);

  useEffect(() => {
    if (event?.kind === 'message' && event.actorId === friend.userId) {
      void loadLatest().catch(() => {});
    }
  }, [event, friend.userId, loadLatest]);

  useEffect(() => {
    const list = listRef.current;
    if (list && stick.current) list.scrollTop = list.scrollHeight;
  }, [messages]);

  async function loadOlder() {
    if (!client || !me || !messages?.length) return;
    try {
      const older = await loadConversation(client, me, friend.userId, messages[0]!.id);
      stick.current = false;
      setHasOlder(older.length >= 50);
      setMessages((old) => [...older, ...(old ?? [])]);
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!client || !me || !body || sending) return;
    setSending(true);
    setError(null);
    try {
      const id = await sendDirectMessage(client, friend.userId, body);
      stick.current = true;
      setMessages((old) => [...(old ?? []), {
        id: Number(id), sender: me, recipient: friend.userId, body, createdAt: new Date().toISOString(), readAt: null,
      }]);
      setDraft('');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSending(false);
    }
  }

  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
  const day = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' });
  const today = new Date().toDateString();
  const stamp = (iso: string) => {
    const d = new Date(iso);
    return d.toDateString() === today ? time.format(d) : `${day.format(d)} ${time.format(d)}`;
  };

  return (
    <section className="wc-panel wcs-chat" aria-label={t('social.chatWith', friend.name)}>
      <header className="wcs-chat-head">
        {onBack && <button type="button" className="wc-btn wcs-chat-back" onClick={onBack}>{t('social.back')}</button>}
        <PlayerAvatar userId={friend.userId} name={friend.name} size={40} />
        <span className="wcs-row-main">
          <strong>{friend.name}</strong>
          <small>{t('social.rating', friend.rating)}</small>
        </span>
      </header>
      <ol className="wcs-messages" ref={listRef} aria-live="polite" aria-relevant="additions">
        {hasOlder && (
          <li className="wcs-older"><button type="button" className="wc-btn ghost" onClick={() => void loadOlder()}>{t('social.olderMessages')}</button></li>
        )}
        {messages === null && !error && <li className="wc-hint" role="status">{t('social.loading')}</li>}
        {messages?.length === 0 && <li className="wc-hint">{t('social.chatEmpty')}</li>}
        {messages?.map((m) => {
          const mine = m.sender === me;
          return (
            <li key={m.id} className={`wcs-msg${mine ? ' mine' : ''}`}>
              <span className="wcs-visually-hidden">{mine ? t('social.you') : friend.name}: </span>
              <p>{m.body}</p>
              <time dateTime={m.createdAt}>{stamp(m.createdAt)}</time>
            </li>
          );
        })}
      </ol>
      {error && <p className="wc-error" role="alert">{error}</p>}
      {canSend ? (
        <form className="wcs-composer" onSubmit={(e) => void onSubmit(e)}>
          <label className="wcs-visually-hidden" htmlFor="wcs-draft">{t('social.chatPlaceholder')}</label>
          <input
            id="wcs-draft"
            value={draft}
            maxLength={MESSAGE_LIMIT}
            autoComplete="off"
            placeholder={t('social.chatPlaceholder')}
            onChange={(e) => setDraft(e.target.value)}
          />
          {draft.length > MESSAGE_LIMIT - 50 && (
            <small className="wcs-counter" aria-live="polite">{t('social.chatCount', draft.length, MESSAGE_LIMIT)}</small>
          )}
          <button type="submit" className="wc-btn primary" disabled={sending || !draft.trim()}>{t('social.send')}</button>
        </form>
      ) : (
        <p className="wc-hint">{t('social.chatNotFriends')}</p>
      )}
    </section>
  );
}
