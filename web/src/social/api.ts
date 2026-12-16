/**
 * Bạn bè, chat, lời mời trận và hòm thư: gọi các hàm Supabase trong
 * supabase/migrations/20261216090000_friends_chat_inbox.sql. Trình duyệt chỉ đọc bảng;
 * mọi thay đổi đi qua rpc để database kiểm tra bạn bè, chặn và tần suất.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export type Relation = 'friend' | 'outgoing' | 'incoming' | 'none';
export type FriendStatus = Exclude<Relation, 'none'>;

export type PlayerHit = { userId: string; name: string; rating: number; relation: Relation };
export type Friend = {
  userId: string;
  name: string;
  rating: number;
  status: FriendStatus;
  since: string;
  unread: number;
  lastMessageAt: string | null;
};
export type BlockedPlayer = { userId: string; name: string };
export type DirectMessage = { id: number; sender: string; recipient: string; body: string; createdAt: string; readAt: string | null };
export type MatchMode = 'classic' | 'weird';
export type MatchInvite = {
  id: string;
  fromId: string;
  fromName: string;
  roomCode: string;
  mode: MatchMode;
  rated: boolean;
  timeControl: string | null;
  createdAt: string;
  expiresAt: string;
};
export type InboxSummary = { friendRequests: number; matchInvites: number; unreadMessages: number };
export const EMPTY_SUMMARY: InboxSummary = { friendRequests: 0, matchInvites: 0, unreadMessages: 0 };

/** Mã lỗi database trả về; web dịch sang câu chữ (social.error.*). */
export const SOCIAL_ERRORS = [
  'auth_required', 'invalid_target', 'not_found', 'unavailable', 'not_friends', 'rate_limited',
  'friend_limit', 'invalid_body', 'invalid_room', 'invalid_mode', 'invalid_time_control', 'expired',
] as const;
export type SocialErrorCode = (typeof SOCIAL_ERRORS)[number] | 'unknown';

export class SocialError extends Error {
  constructor(readonly code: SocialErrorCode) {
    super(code);
  }
}

function fail(error: { message?: string } | null | undefined): never {
  const message = error?.message ?? '';
  const code = SOCIAL_ERRORS.find((c) => message === c || message.includes(c)) ?? 'unknown';
  throw new SocialError(code);
}

async function call<T>(client: SupabaseClient, name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await client.rpc(name, args);
  if (error) fail(error);
  return data as T;
}

type Row = Record<string, unknown>;
const rowsOf = (data: unknown): Row[] => (Array.isArray(data) ? (data as Row[]) : data ? [data as Row] : []);

export async function searchPlayers(client: SupabaseClient, query: string): Promise<PlayerHit[]> {
  const text = query.trim();
  if (text.length < 2) return [];
  const data = await call<unknown>(client, 'search_players', { p_query: text.slice(0, 20) });
  return rowsOf(data).map((r) => ({
    userId: String(r.user_id),
    name: String(r.display_name),
    rating: Number(r.rating),
    relation: r.relation as Relation,
  }));
}

export async function listFriends(client: SupabaseClient): Promise<Friend[]> {
  const data = await call<unknown>(client, 'list_friends');
  return rowsOf(data).map((r) => ({
    userId: String(r.user_id),
    name: String(r.display_name),
    rating: Number(r.rating),
    status: r.status as FriendStatus,
    since: String(r.since),
    unread: Number(r.unread ?? 0),
    lastMessageAt: (r.last_message_at as string | null) ?? null,
  }));
}

export async function listBlocked(client: SupabaseClient): Promise<BlockedPlayer[]> {
  const data = await call<unknown>(client, 'list_blocked');
  return rowsOf(data).map((r) => ({ userId: String(r.user_id), name: String(r.display_name) }));
}

/** 'requested' | 'accepted' (người kia đã mời trước) | 'already_friends' | 'already_requested'. */
export const sendFriendRequest = (client: SupabaseClient, target: string) =>
  call<string>(client, 'send_friend_request', { p_target: target });
export const respondFriendRequest = (client: SupabaseClient, from: string, accept: boolean) =>
  call<string>(client, 'respond_friend_request', { p_from: from, p_accept: accept });
/** Hủy kết bạn, hoặc rút lời mời kết bạn mình đã gửi. */
export const removeFriend = (client: SupabaseClient, other: string) =>
  call<void>(client, 'remove_friend', { p_other: other });
export const blockUser = (client: SupabaseClient, target: string) => call<void>(client, 'block_user', { p_target: target });
export const unblockUser = (client: SupabaseClient, target: string) => call<void>(client, 'unblock_user', { p_target: target });

export const MESSAGE_LIMIT = 500;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUserId = (value: string | null | undefined): value is string => !!value && UUID.test(value);

export async function loadConversation(client: SupabaseClient, me: string, other: string, before?: number): Promise<DirectMessage[]> {
  if (!isUserId(me) || !isUserId(other)) throw new SocialError('invalid_target');
  let query = client
    .from('direct_messages')
    .select('id, sender, recipient, body, created_at, read_at')
    .or(`and(sender.eq.${me},recipient.eq.${other}),and(sender.eq.${other},recipient.eq.${me})`);
  if (before !== undefined) query = query.lt('id', before);
  const { data, error } = await query.order('id', { ascending: false }).limit(50);
  if (error) fail(error);
  return rowsOf(data).map(toMessage).reverse();
}

const toMessage = (r: Row): DirectMessage => ({
  id: Number(r.id),
  sender: String(r.sender),
  recipient: String(r.recipient),
  body: String(r.body),
  createdAt: String(r.created_at),
  readAt: (r.read_at as string | null) ?? null,
});

export const sendDirectMessage = (client: SupabaseClient, to: string, body: string) =>
  call<number>(client, 'send_direct_message', { p_to: to, p_body: body });
export const markConversationRead = (client: SupabaseClient, other: string) =>
  call<number>(client, 'mark_conversation_read', { p_other: other });

export type MatchInviteRequest = {
  /** id người bạn được mời. */
  to: string;
  /** Mã phòng do server trận đấu cấp: 4–12 ký tự A–Z, 0–9. */
  roomCode: string;
  mode: MatchMode;
  rated?: boolean;
  /** Dạng "phút+giây", ví dụ "10+5". */
  timeControl?: string | null;
};

/** Gửi lời mời vào phòng đấu. Mỗi cặp chỉ giữ một lời mời đang chờ; lời mời hết hạn sau 10 phút. */
export const sendMatchInvite = (client: SupabaseClient, invite: MatchInviteRequest) =>
  call<string>(client, 'send_match_invite', {
    p_to: invite.to,
    p_room_code: invite.roomCode,
    p_mode: invite.mode,
    p_rated: invite.rated ?? false,
    p_time_control: invite.timeControl ?? null,
  });

export const cancelMatchInvite = (client: SupabaseClient, inviteId: string) =>
  call<void>(client, 'cancel_match_invite', { p_invite: inviteId });

export type JoinedRoom = { roomCode: string; mode: MatchMode; rated: boolean; timeControl: string | null };

/** Nhận lời mời thì trả về phòng để vào; từ chối thì null. */
export async function respondMatchInvite(client: SupabaseClient, inviteId: string, accept: boolean): Promise<JoinedRoom | null> {
  const data = await call<unknown>(client, 'respond_match_invite', { p_invite: inviteId, p_accept: accept });
  const [r] = rowsOf(data);
  if (!accept || !r) return null;
  return { roomCode: String(r.room_code), mode: r.mode as MatchMode, rated: !!r.rated, timeControl: (r.time_control as string | null) ?? null };
}

export async function listMatchInvites(client: SupabaseClient): Promise<MatchInvite[]> {
  const data = await call<unknown>(client, 'list_match_invites');
  return rowsOf(data).map((r) => ({
    id: String(r.id),
    fromId: String(r.from_id),
    fromName: String(r.from_name),
    roomCode: String(r.room_code),
    mode: r.mode as MatchMode,
    rated: !!r.rated,
    timeControl: (r.time_control as string | null) ?? null,
    createdAt: String(r.created_at),
    expiresAt: String(r.expires_at),
  }));
}

export async function loadInboxSummary(client: SupabaseClient): Promise<InboxSummary> {
  const [r] = rowsOf(await call<unknown>(client, 'inbox_summary'));
  if (!r) return EMPTY_SUMMARY;
  return {
    friendRequests: Number(r.friend_requests ?? 0),
    matchInvites: Number(r.match_invites ?? 0),
    unreadMessages: Number(r.unread_messages ?? 0),
  };
}

export type SocialEventKind =
  | 'friend_request' | 'friend_accepted' | 'friends_changed' | 'message' | 'messages_read'
  | 'match_invite' | 'match_invite_answered';
export type SocialEvent = { id: number; kind: SocialEventKind; actorId: string | null; ref: string | null };

export const toSocialEvent = (r: Row): SocialEvent => ({
  id: Number(r.id),
  kind: r.kind as SocialEventKind,
  actorId: (r.actor_id as string | null) ?? null,
  ref: (r.ref as string | null) ?? null,
});
