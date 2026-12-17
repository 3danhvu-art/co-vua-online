import type { SupabaseClient } from '@supabase/supabase-js';
import type { MessageKey } from '../i18n/messages/vi';

/** Phải khớp CHECK trong migration 20261216000000_profile_look.sql. */
export const AVATARS = ['auto', 'king', 'queen', 'rook', 'bishop', 'knight', 'pawn'] as const;
export const FRAMES = ['none', 'wood', 'silver', 'gold', 'ruby', 'neon'] as const;

/**
 * Avatar và khung bán trong shop (shop_items 'avatar:<id>', 'frame:<id>', migration 20261217000000).
 * Các ID này giữ nguyên khi thay hình; hình Vua và khung bàn cờ cũ dùng làm dự phòng.
 */
export const SHOP_AVATAR_SKIN = {
  'pet-king': 'pet-board',
  'sakura-king': 'sakura-blossom',
  'crimson-king': 'royal-crimson',
  'horrorfic-king': 'horrorfic-chess',
  'sunmoon-king': 'sun-moon-goddess',
  'minimal-king': 'minimalist',
} as const;
export const SHOP_FRAME_SKIN = {
  pet: 'pet-board',
  sakura: 'sakura-blossom',
  crimson: 'royal-crimson',
  horrorfic: 'horrorfic-chess',
  sunmoon: 'sun-moon-goddess',
  minimal: 'minimalist',
} as const;
export type ShopAvatarId = keyof typeof SHOP_AVATAR_SKIN;
export type ShopFrameId = keyof typeof SHOP_FRAME_SKIN;
export type AvatarId = (typeof AVATARS)[number] | ShopAvatarId;
export type FrameId = (typeof FRAMES)[number] | ShopFrameId;
export const isShopAvatar = (v: string): v is ShopAvatarId => Object.hasOwn(SHOP_AVATAR_SKIN, v);
export const isShopFrame = (v: string): v is ShopFrameId => Object.hasOwn(SHOP_FRAME_SKIN, v);

// Keep the art mapping separate from purchase/ownership and database rarity.
const SHOP_AVATAR_ART_FRAME = {
  'pet-king': 'pet',
  'sakura-king': 'sakura',
  'crimson-king': 'crimson',
  'horrorfic-king': 'horrorfic',
  'sunmoon-king': 'sunmoon',
  'minimal-king': 'minimal',
} as const satisfies Record<ShopAvatarId, ShopFrameId>;

const ANIMATED_SHOP_ART = new Set<ShopFrameId>(['horrorfic', 'sunmoon', 'minimal']);

export function shopFrameAvatar(frame: FrameId): AvatarId {
  return (Object.entries(SHOP_AVATAR_ART_FRAME) as [ShopAvatarId, ShopFrameId][])
    .find(([, artId]) => artId === frame)?.[0] ?? 'king';
}

export function shopAvatarSources(avatar: ShopAvatarId, animate: boolean): string[] {
  const id = SHOP_AVATAR_ART_FRAME[avatar];
  const base = `/art/shop/profile/${id}`;
  return [
    ...(animate && ANIMATED_SHOP_ART.has(id) ? [`${base}/avatar-motion.webp`] : []),
    `${base}/avatar.webp`,
    `/art/skins/${SHOP_AVATAR_SKIN[avatar]}/pieces/wk.png`,
  ];
}

export function shopFrameSources(frame: ShopFrameId, animate: boolean): string[] {
  const base = `/art/shop/profile/${frame}`;
  return [
    ...(animate && ANIMATED_SHOP_ART.has(frame) ? [`${base}/frame-motion.webp`] : []),
    `${base}/frame.png`,
  ];
}

/** Đường dẫn hình quân cờ mặc định hoặc dự phòng. auto không có hình. */
export function avatarSrc(avatar: AvatarId): string | null {
  if (avatar === 'auto') return null;
  if (isShopAvatar(avatar)) return `/art/skins/${SHOP_AVATAR_SKIN[avatar]}/pieces/wk.png`;
  return `/art/pieces/w${AVATAR_PIECE[avatar]}.png`;
}

export const NAME_MIN = 3;
export const NAME_MAX = 20;
/** Đổi tên tối đa 1 lần mỗi chừng này ngày (server kiểm tra lại). */
export const NAME_COOLDOWN_DAYS = 7;

export const AVATAR_PIECE: Record<Exclude<(typeof AVATARS)[number], 'auto'>, string> = {
  king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p',
};

export const AVATAR_LABELS: Record<(typeof AVATARS)[number], MessageKey> = {
  auto: 'profile.avatar.auto',
  king: 'profile.avatar.king',
  queen: 'profile.avatar.queen',
  rook: 'profile.avatar.rook',
  bishop: 'profile.avatar.bishop',
  knight: 'profile.avatar.knight',
  pawn: 'profile.avatar.pawn',
};

export const FRAME_LABELS: Record<(typeof FRAMES)[number], MessageKey> = {
  none: 'profile.frame.none',
  wood: 'profile.frame.wood',
  silver: 'profile.frame.silver',
  gold: 'profile.frame.gold',
  ruby: 'profile.frame.ruby',
  neon: 'profile.frame.neon',
};

export const asAvatar = (v: unknown): AvatarId =>
  (AVATARS as readonly unknown[]).includes(v) || (typeof v === 'string' && isShopAvatar(v)) ? (v as AvatarId) : 'auto';
export const asFrame = (v: unknown): FrameId =>
  (FRAMES as readonly unknown[]).includes(v) || (typeof v === 'string' && isShopFrame(v)) ? (v as FrameId) : 'none';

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
