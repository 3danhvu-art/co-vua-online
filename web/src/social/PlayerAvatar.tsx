import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { type AvatarId, asAvatar, asFrame, type FrameId } from '../app/profileLook';
import { ProfileAvatar } from '../ui/components';
import { useSocial } from './SocialContext';

export type Look = { avatar: AvatarId; frame: FrameId };
const PLAIN: Look = { avatar: 'auto', frame: 'none' };
/** Giữ ảnh hồ sơ trong 2 phút rồi hỏi lại, để đổi avatar/khung thì bạn bè thấy mà không tải lại trang. */
const TTL_MS = 120_000;

const cache = new Map<string, { look: Look; at: number }>();
let queued: { client: SupabaseClient; ids: Set<string>; waiters: Map<string, ((look: Look) => void)[]> } | null = null;

/** Gom mọi avatar cần trong cùng một lượt render thành một truy vấn `profiles`. */
export function loadLook(client: SupabaseClient, userId: string, now = Date.now()): Promise<Look> {
  const hit = cache.get(userId);
  if (hit && now - hit.at < TTL_MS) return Promise.resolve(hit.look);
  return new Promise((resolve) => {
    if (!queued || queued.client !== client) {
      const batch = { client, ids: new Set<string>(), waiters: new Map<string, ((look: Look) => void)[]>() };
      queued = batch;
      queueMicrotask(() => void flush(batch));
    }
    queued.ids.add(userId);
    queued.waiters.set(userId, [...(queued.waiters.get(userId) ?? []), resolve]);
  });
}

async function flush(batch: NonNullable<typeof queued>) {
  if (queued === batch) queued = null;
  const ids = [...batch.ids];
  const looks = new Map<string, Look>();
  try {
    const { data } = await batch.client.from('profiles').select('id, avatar, frame').in('id', ids);
    for (const row of (data ?? []) as { id: string; avatar?: unknown; frame?: unknown }[]) {
      looks.set(row.id, { avatar: asAvatar(row.avatar), frame: asFrame(row.frame) });
    }
  } catch {
    // Mạng lỗi: vẽ avatar theo tên, lần sau hỏi lại.
  }
  const at = Date.now();
  for (const id of ids) {
    const look = looks.get(id);
    if (look) cache.set(id, { look, at });
    for (const done of batch.waiters.get(id) ?? []) done(look ?? PLAIN);
  }
}

/** Avatar và khung thật của một người chơi khác (đọc từ hồ sơ). Chưa tải xong thì vẽ avatar theo tên. */
export default function PlayerAvatar({ userId, name, size = 36 }: { userId: string | null | undefined; name: string; size?: number }) {
  const client = useSocial()?.client;
  const [look, setLook] = useState<Look>(() => (userId && cache.get(userId)?.look) || PLAIN);
  useEffect(() => {
    if (!client || !userId) return;
    let live = true;
    void loadLook(client, userId).then((next) => live && setLook(next));
    return () => void (live = false);
  }, [client, userId]);
  return <ProfileAvatar name={name} avatar={look.avatar} frame={look.frame} size={size} />;
}
