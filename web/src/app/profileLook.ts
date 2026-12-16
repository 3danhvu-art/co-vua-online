import type { SupabaseClient } from '@supabase/supabase-js';
import type { MessageKey } from '../i18n/messages/vi';
import { sunMoonAccountEventConfigured } from '../events/sunMoonBuild';

/** Phải khớp CHECK trong migration 20261216000000_profile_look.sql. */
export const AVATARS = ['auto', 'king', 'queen', 'rook', 'bishop', 'knight', 'pawn'] as const;
export const FRAMES = ['none', 'wood', 'silver', 'gold', 'ruby', 'neon'] as const;
export type AvatarId = (typeof AVATARS)[number];
export const EVENT_FRAMES = ['event-sun-moon','event-sun','event-moon'] as const;
export type EventFrame = (typeof EVENT_FRAMES)[number];
export type FrameId = (typeof FRAMES)[number] | EventFrame;

export const NAME_MIN = 3;
export const NAME_MAX = 20;
/** Đổi tên tối đa 1 lần mỗi chừng này ngày (server kiểm tra lại). */
export const NAME_COOLDOWN_DAYS = 7;

export const AVATAR_PIECE: Record<Exclude<AvatarId, 'auto'>, string> = {
  king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p',
};

export const AVATAR_LABELS: Record<AvatarId, MessageKey> = {
  auto: 'profile.avatar.auto',
  king: 'profile.avatar.king',
  queen: 'profile.avatar.queen',
  rook: 'profile.avatar.rook',
  bishop: 'profile.avatar.bishop',
  knight: 'profile.avatar.knight',
  pawn: 'profile.avatar.pawn',
};

export const FRAME_LABELS: Record<FrameId, MessageKey> = {
  none: 'profile.frame.none',
  wood: 'profile.frame.wood',
  silver: 'profile.frame.silver',
  gold: 'profile.frame.gold',
  ruby: 'profile.frame.ruby',
  neon: 'profile.frame.neon',
  'event-sun-moon': 'profile.frame.event-sun-moon',
  'event-sun': 'profile.frame.event-sun',
  'event-moon': 'profile.frame.event-moon',
};

export const asAvatar = (v: unknown): AvatarId => ((AVATARS as readonly unknown[]).includes(v) ? (v as AvatarId) : 'auto');
export const asFrame = (v: unknown): FrameId => (([...FRAMES,...EVENT_FRAMES] as readonly unknown[]).includes(v) ? (v as FrameId) : 'none');

/** Lần đổi tên kế tiếp được phép, hoặc null nếu đổi được ngay. */
export function nextRenameAt(nameChangedAt: string | null, now = Date.now()): Date | null {
  if (!nameChangedAt) return null;
  const next = Date.parse(nameChangedAt) + NAME_COOLDOWN_DAYS * 86_400_000;
  return Number.isFinite(next) && next > now ? new Date(next) : null;
}

export function validName(name: string): boolean {
  const clean = name.trim();
  // eslint-disable-next-line no-control-regex
  return clean.length >= NAME_MIN && clean.length <= NAME_MAX && !/[\u0000-\u001f\u007f]/.test(clean);
}

export type ProfileError =
  | 'profile.error.invalid'
  | 'profile.error.taken'
  | 'profile.error.tooSoon'
  | 'profile.error.unavailable'
  | 'profile.error.failed';

type RpcError = { code?: string; message?: string; hint?: string | null } | null;

export function profileError(error: RpcError): ProfileError {
  switch (error?.code) {
    case '22023':
    case '23514':
      return 'profile.error.invalid';
    case '23505':
      return 'profile.error.taken';
    case 'P0010':
      return 'profile.error.tooSoon';
    // Hàm chưa có trên database này (chưa chạy migration).
    case 'PGRST202':
    case '42883':
      return 'profile.error.unavailable';
    default:
      return 'profile.error.failed';
  }
}

export async function loadEventFrames(client: SupabaseClient): Promise<EventFrame[]> {
  if (!sunMoonAccountEventConfigured) return [];
  try {
    const {data,error}=await client.rpc('sun_moon_profile_frames', undefined, {get:true});
    return !error&&Array.isArray(data)? data.filter((id): id is EventFrame=>(EVENT_FRAMES as readonly unknown[]).includes(id)):[];
  } catch { return []; }
}

export type SaveResult<T> = { ok: true; value: T } | { ok: false; error: ProfileError; retryAt?: string };

export async function saveLook(client: SupabaseClient, avatar: AvatarId, frame: FrameId): Promise<SaveResult<null>> {
  try {
    const { error } = await client.rpc('set_profile_look', { p_avatar: avatar, p_frame: frame });
    return error ? { ok: false, error: profileError(error) } : { ok: true, value: null };
  } catch {
    return { ok: false, error: 'profile.error.failed' };
  }
}

export async function saveDisplayName(client: SupabaseClient, name: string): Promise<SaveResult<string>> {
  try {
    const { data, error } = await client.rpc('set_display_name', { p_name: name.trim() });
    if (error) {
      const code = profileError(error);
      return code === 'profile.error.tooSoon' && error.hint ? { ok: false, error: code, retryAt: error.hint } : { ok: false, error: code };
    }
    return { ok: true, value: typeof data === 'string' ? data : name.trim() };
  } catch {
    return { ok: false, error: 'profile.error.failed' };
  }
}
