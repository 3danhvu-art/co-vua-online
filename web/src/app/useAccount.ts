import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { loadHistory as fetchHistory, type PastGame } from '../history/games';

export type Profile = { name: string; rating: number };

/** Phiên đăng nhập và hồ sơ. session = undefined nghĩa là chưa biết (đang tải). */
export function useAccount(client: SupabaseClient | null) {
  const [session, setSession] = useState<Session | null | undefined>(client ? undefined : null);
  const [profile, setProfile] = useState<Profile | null>(null);
  /** true khi tải hồ sơ lỗi hoặc không có hàng nào. */
  const [profileFailed, setProfileFailed] = useState(false);
  const [profileAttempt, setProfileAttempt] = useState(0);
  const userId = session?.user.id;

  useEffect(() => {
    if (!client) {
      setSession(null);
      return;
    }
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, [client]);

  useEffect(() => {
    setProfile(null);
    setProfileFailed(false);
    if (!client || !userId) return;
    let current = true;
    const fail = () => current && setProfileFailed(true);
    void Promise.resolve(
      client.from('profiles').select('display_name, rating').eq('id', userId).maybeSingle(),
    ).then(({ data, error }) => {
      if (!current) return;
      if (error || !data) fail();
      else setProfile({ name: data.display_name, rating: data.rating });
    }, fail);
    return () => void (current = false);
  }, [client, userId, profileAttempt]);

  const retryProfile = useCallback(() => setProfileAttempt((n) => n + 1), []);

  const setRating = useCallback((rating: number) => setProfile((old) => old && { ...old, rating }), []);
  const getToken = useCallback(
    async () => (await client?.auth.getSession())?.data.session?.access_token ?? '',
    [client],
  );
  /** Xong khi Supabase đã báo đăng xuất, để trang chuyển đi sau đó không bị đẩy về /menu. */
  const signOut = useCallback(async () => {
    const result = await client?.auth.signOut();
    return { error: result?.error ?? null };
  }, [client]);
  const loadHistory = useCallback(
    (): Promise<PastGame[]> => (client && userId ? fetchHistory(client, userId) : Promise.resolve([])),
    [client, userId],
  );

  return { session, profile, profileFailed, retryProfile, setRating, getToken, signOut, loadHistory };
}
