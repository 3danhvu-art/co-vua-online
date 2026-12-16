import { createClient } from '@supabase/supabase-js';
import type { PlayerInfo } from 'shared';

/** Xác minh token đăng nhập và đọc hồ sơ bằng chính quyền của người dùng đó. */
export function createSupabaseAuthenticator(url: string, publishableKey: string, fetchImpl?: typeof fetch) {
  return async (token: string): Promise<PlayerInfo | null> => {
    const client = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` }, fetch: fetchImpl },
    });
    const { data: auth, error } = await client.auth.getUser(token);
    if (error || !auth.user) return null;
    const { data: profile } = await client
      .from('profiles')
      .select('display_name, rating, avatar, frame')
      .eq('id', auth.user.id)
      .maybeSingle();
    if (!profile) return null;
    return {
      userId: auth.user.id,
      name: profile.display_name,
      rating: profile.rating,
      avatar: profile.avatar ?? null,
      frame: profile.frame ?? null,
    };
  };
}
