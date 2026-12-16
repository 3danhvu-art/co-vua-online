import type { SupabaseClient } from '@supabase/supabase-js';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { EMPTY_SUMMARY, type InboxSummary, loadInboxSummary, type SocialEvent, toSocialEvent } from './api';

export type Social = {
  client: SupabaseClient;
  userId: string;
  summary: InboxSummary;
  /** Tăng mỗi khi có thay đổi (ping realtime hoặc tự mình đổi): danh sách nào đang mở thì tải lại. */
  version: number;
  /** Ping mới nhất, để khung chat biết có tin của ai. */
  lastEvent: SocialEvent | null;
  /** Gọi sau khi tự mình đổi gì đó (kết bạn, đọc tin...). */
  refresh: () => void;
};

const Ctx = createContext<Social | null>(null);

/** Khi realtime không chạy (mạng chặn websocket), vẫn cập nhật hòm thư theo chu kỳ này. */
const POLL_MS = 60_000;

/**
 * Hòm thư của người đã đăng nhập (null khi chưa đăng nhập). Nghe bảng social_events qua Realtime;
 * mỗi hàng là một ping cho đúng người này, nên chỉ cần tải lại số đếm và danh sách đang mở.
 */
export function SocialProvider({ client, userId, children }: { client: SupabaseClient | null; userId: string | null; children: ReactNode }) {
  const [summary, setSummary] = useState<InboxSummary>(EMPTY_SUMMARY);
  const [version, setVersion] = useState(0);
  const [lastEvent, setLastEvent] = useState<SocialEvent | null>(null);
  const current = useRef(0);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    setSummary(EMPTY_SUMMARY);
    setLastEvent(null);
  }, [client, userId]);

  useEffect(() => {
    if (!client || !userId) return;
    const ticket = ++current.current;
    void loadInboxSummary(client).then(
      (next) => ticket === current.current && setSummary(next),
      () => {
        // Chưa áp migration hoặc ngoại tuyến: giữ số cũ, hòm thư vẫn mở được.
      },
    );
  }, [client, userId, version]);

  useEffect(() => {
    if (!client || !userId || typeof client.channel !== 'function') return;
    const channel = client
      .channel(`social:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'social_events', filter: `user_id=eq.${userId}` },
        (payload: { new: Record<string, unknown> }) => {
          setLastEvent(toSocialEvent(payload.new));
          setVersion((v) => v + 1);
        },
      )
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [client, userId]);

  useEffect(() => {
    if (!client || !userId) return;
    const timer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') setVersion((v) => v + 1);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [client, userId]);

  const value = useMemo<Social | null>(
    () => (client && userId ? { client, userId, summary, version, lastEvent, refresh } : null),
    [client, userId, summary, version, lastEvent, refresh],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSocial = () => useContext(Ctx);

export const socialTotal = (s: InboxSummary) => s.friendRequests + s.matchInvites + s.unreadMessages;
