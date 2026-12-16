import { useEffect, useRef } from 'react';
import { cancelMatchInvite } from './api';
import { useSocial } from './SocialContext';

/** Lời mời đã gửi theo mã phòng, để huỷ khi phòng không còn (huỷ phòng, phòng hết hạn, trận đã bắt đầu). */
const sent = new Map<string, Set<string>>();

export function rememberRoomInvite(roomCode: string, inviteId: string): void {
  if (!roomCode || !inviteId) return;
  const ids = sent.get(roomCode) ?? new Set<string>();
  ids.add(inviteId);
  sent.set(roomCode, ids);
}

/** Lấy ra (và quên) các lời mời của một phòng. */
export function takeRoomInvites(roomCode: string): string[] {
  const ids = sent.get(roomCode);
  sent.delete(roomCode);
  return ids ? [...ids] : [];
}

/**
 * Theo dõi phòng đang mở của mình. Khi phòng đó không còn thì huỷ các lời mời còn chờ,
 * để bạn bè không bấm vào một phòng đã đóng. Lời mời đã nhận thì database bỏ qua.
 */
export function useRoomInviteCleanup(roomCode: string | null): void {
  const social = useSocial();
  const client = social?.client;
  const previous = useRef<string | null>(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = roomCode;
    if (!before || before === roomCode || !client) return;
    for (const id of takeRoomInvites(before)) void cancelMatchInvite(client, id).catch(() => {});
  }, [roomCode, client]);
  useEffect(() => () => {
    const code = previous.current;
    if (!code || !client) return;
    for (const id of takeRoomInvites(code)) void cancelMatchInvite(client, id).catch(() => {});
  }, [client]);
}
