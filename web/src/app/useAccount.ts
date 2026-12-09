import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { loadHistory as fetchHistory, type PastGame } from '../history/games';

export type Profile = { name: string; rating: number };

/** Phiên đăng nhập và hồ sơ. session = undefined nghĩa là chưa biết (đang tải). */
export function useAccount(client: SupabaseClient | null) {
  const [session, setSession] = useState<Session | null | undefined>(client ? undefined : null);
  const [profile, setProfile] = useState<Profile | null>(null);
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
    if (!client || !userId) return;
    let current = true;
    void client
      .from('profiles')
      .select('display_name, rating')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => current && data && setProfile({ name: data.display_name, rating: data.rating }));
    return () => void (current = false);
  }, [client, userId]);

  const setRating = useCallback((rating: number) => setProfile((old) => old && { ...old, rating }), []);
  const getToken = useCallback(
    async () => (await client?.auth.getSession())?.data.session?.access_token ?? '',
    [client],
  );
  /** Xong khi Supabase đã báo đăng xuất, để trang chuyển đi sau đó không bị đẩy về /menu. */
  const signOut = useCallback(async () => {
    await client?.auth.signOut();
  }, [client]);
  const loadHistory = useCallback(
    (): Promise<PastGame[]> => (client && userId ? fetchHistory(client, userId) : Promise.resolve([])),
    [client, userId],
  );

  return { session, profile, setRating, getToken, signOut, loadHistory };
}
