import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { loadHistory as fetchHistory, type PastGame } from '../history/games';
import { asAvatar, asFrame, type AvatarId, type FrameId, loadEventFrames, saveDisplayName, saveLook } from './profileLook';

export type Profile = {
  name: string;
  rating: number;
  avatar: AvatarId;
  frame: FrameId;
  /** Lần đổi tên gần nhất (ISO), null nếu chưa đổi lần nào. */
  nameChangedAt: string | null;
};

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
      // '*' để web vẫn chạy khi database chưa có cột avatar/frame (chưa chạy migration).
      client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    ).then(({ data, error }) => {
      if (!current) return;
      if (error || !data) fail();
      else setProfile({
        name: data.display_name,
        rating: data.rating,
        avatar: asAvatar(data.avatar),
        frame: asFrame(data.frame),
        nameChangedAt: typeof data.name_changed_at === 'string' ? data.name_changed_at : null,
      });
    }, fail);
    return () => void (current = false);
  }, [client, userId, profileAttempt]);

  const retryProfile = useCallback(() => setProfileAttempt((n) => n + 1), []);

  const setRating = useCallback((rating: number) => setProfile((old) => old && { ...old, rating }), []);
  const updateLook = useCallback(async (avatar: AvatarId, frame: FrameId) => {
    if (!client) return { ok: false as const, error: 'profile.error.unavailable' as const };
    const result = await saveLook(client, avatar, frame);
    if (result.ok) setProfile((old) => old && { ...old, avatar, frame });
    return result;
  }, [client]);
  const rename = useCallback(async (name: string) => {
    if (!client) return { ok: false as const, error: 'profile.error.unavailable' as const };
    const result = await saveDisplayName(client, name);
    if (result.ok) {
      setProfile((old) => old && (old.name === result.value ? old : { ...old, name: result.value, nameChangedAt: new Date().toISOString() }));
    }
    return result;
  }, [client]);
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

  const eventFrames = useCallback(async () => client && userId ? loadEventFrames(client) : [], [client,userId]);

  return { session, profile, eventFrames, profileFailed, retryProfile, setRating, updateLook, rename, getToken, signOut, loadHistory };
}
