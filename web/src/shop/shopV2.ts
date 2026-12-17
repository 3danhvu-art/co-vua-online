import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizeLoadout, type Loadout, SKIN_PARTS, type SkinPart, SKINS, type SkinDef } from '../ui/skin';
import type { Rarity, ShopError } from './wpoint';

/**
 * Shop v2 (migration 20261217000000): 2 bộ skin đổi mỗi 7 ngày (giảm giá, chỉ mua cả bộ) và 6 món lẻ đổi mỗi 24 giờ.
 * Máy chủ chọn món và giữ giá; trình duyệt chỉ đọc get_shop và gọi buy_shop_item, buy_bundle, equip_skin_part, set_wallpaper.
 */

export type ItemKind = 'skin_part' | 'avatar_frame' | 'avatar' | 'wallpaper' | 'chest';
export type BundlePart = { id: string; part: SkinPart; price: number; owned: boolean };
export type Bundle = {
  slot: number; skinId: string; rarity: Rarity; endsAt: string;
  /** Tổng giá 4 phần. */
  fullPrice: number;
  /** Giá phải trả: các phần chưa có, đã giảm. */
  price: number;
  /** Số phần chưa có; 0 = đã có cả bộ. */
  missing: number;
  parts: BundlePart[];
  /** Avatar và khung avatar của skin, tặng kèm khi mua cả bộ. */
  extras?: BundleExtra[];
};
export type BundleExtra = { id: string; kind: 'avatar' | 'avatar_frame'; value: string; owned: boolean };
export type ChestRarity = 'common' | 'rare' | 'epic';
/** Tỉ lệ trong hòm (0..1) và phần giá hòm hoàn lại khi trùng. */
export type ChestOdds = { frame: number; board: number; pieces: number; set: number; refund: number };
export type ChestPrize = 'frame' | 'board' | 'pieces' | 'set';
export type ChestResult = {
  chest: ChestRarity; skinId: string; prize: ChestPrize;
  /** Món nhận được; rỗng = trùng món đã có, được hoàn refund. */
  items: string[]; refund: number; balance: number;
};
export type Single = {
  slot: number; id: string; kind: ItemKind; skinId: string | null; part: SkinPart | null; value: string;
  rarity: Rarity; price: number; placeholder: boolean; owned: boolean;
};
export type Chest = { id: string; value: string; rarity: Rarity; price: number };
export type ShopV2 = {
  now: string; discount: number;
  bundles: Bundle[]; bundlesEndAt: string;
  singles: Single[]; singlesEndAt: string;
  chests: Chest[];
  chestOdds?: ChestOdds;
};

export type Inventory = {
  /** Skin có đủ cả bộ (user_skins). */
  skins: string[];
  /** Món mua lẻ, theo bộ hoặc từ hòm (user_items). */
  items: string[];
  loadout: Loadout;
  wallpaper: string;
  avatar: string;
  frame: string;
};

const ERRORS: Record<string, ShopError> = { P0001: 'notEnough', P0002: 'notForSale', P0003: 'owned' };

const newRequestId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16).padStart(8, '0').slice(-8)}-0000-4000-8000-${Math.random().toString(16).slice(2, 14).padEnd(12, '0')}`);

export async function loadShopV2(client: SupabaseClient): Promise<ShopV2> {
  const { data, error } = await client.rpc('get_shop');
  if (error || !data || typeof data !== 'object') throw new Error(error?.message ?? 'no shop');
  return data as ShopV2;
}

async function spend(client: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<{ balance: number } | { error: ShopError }> {
  const { data, error } = await client.rpc(fn, args);
  if (error) return { error: ERRORS[error.code ?? ''] ?? 'failed' };
  return typeof data === 'number' ? { balance: data } : { error: 'failed' };
}

export const buyItem = (client: SupabaseClient, itemId: string) => spend(client, 'buy_shop_item', { p_item_id: itemId });
export const buyBundle = (client: SupabaseClient, skinId: string) => spend(client, 'buy_bundle', { p_skin_id: skinId });

/** Mở hòm đang có trên kệ hôm nay. Máy chủ quay và trừ Wpoint; trùng món thì hoàn một phần. */
export async function openChest(client: SupabaseClient, chestId: string): Promise<{ result: ChestResult } | { error: ShopError }> {
  const { data, error } = await client.rpc('open_chest', { p_chest_id: chestId, p_request_id: newRequestId() });
  if (error) return { error: ERRORS[error.code ?? ''] ?? 'failed' };
  if (!data || typeof data !== 'object' || typeof (data as ChestResult).balance !== 'number') return { error: 'failed' };
  return { result: data as ChestResult };
}

export async function equipPart(client: SupabaseClient, part: SkinPart, skinId: string): Promise<boolean> {
  const { error } = await client.rpc('equip_skin_part', { p_part: part, p_skin_id: skinId });
  return !error;
}

export async function saveWallpaper(client: SupabaseClient, wallpaper: string): Promise<boolean> {
  const { error } = await client.rpc('set_wallpaper', { p_wallpaper: wallpaper });
  return !error;
}

type ProfileRow = Partial<Record<'equipped_skin' | 'equipped_background' | 'equipped_board' | 'equipped_pieces' | 'equipped_frame' | 'wallpaper' | 'avatar' | 'frame', string>>;

/** Đồ đã có và đang trang bị. Database chưa có shop v2 thì đọc như cũ (cả bộ một skin, không có món lẻ). */
export async function loadInventory(client: SupabaseClient, userId: string, registry: Record<string, SkinDef> = SKINS): Promise<Inventory> {
  const [skins, items, profile] = await Promise.all([
    client.from('user_skins').select('skin_id').eq('user_id', userId),
    client.from('user_items').select('item_id').eq('user_id', userId),
    client.from('profiles')
      .select('equipped_skin, equipped_background, equipped_board, equipped_pieces, equipped_frame, wallpaper, avatar, frame')
      .eq('id', userId).maybeSingle(),
  ]);
  if (skins.error) throw new Error(skins.error.message);
  let row = profile.data as ProfileRow | null;
  if (profile.error) {
    const old = await client.from('profiles').select('equipped_skin, avatar, frame').eq('id', userId).maybeSingle();
    row = old.data as ProfileRow | null;
  }
  const background = row?.equipped_background ?? row?.equipped_skin;
  return {
    skins: ((skins.data ?? []) as { skin_id: string }[]).map((r) => r.skin_id),
    items: items.error ? [] : ((items.data ?? []) as { item_id: string }[]).map((r) => r.item_id),
    loadout: normalizeLoadout({
      background, board: row?.equipped_board ?? background, pieces: row?.equipped_pieces ?? background, frame: row?.equipped_frame ?? background,
    }, registry),
    wallpaper: row?.wallpaper ?? 'none',
    avatar: row?.avatar ?? 'auto',
    frame: row?.frame ?? 'none',
  };
}

/** Skin đã có phần này: default, skin có cả bộ, hoặc phần mua lẻ. */
export function ownsPart(inv: Pick<Inventory, 'skins' | 'items'>, skinId: string, part: SkinPart): boolean {
  return skinId === 'default' || inv.skins.includes(skinId) || inv.items.includes(`${skinId}:${part}`);
}

/** Các skin dùng được cho từng phần, theo thứ tự trong registry. */
export function ownedByPart(inv: Pick<Inventory, 'skins' | 'items'>, registry: Record<string, SkinDef> = SKINS): Record<SkinPart, string[]> {
  const ids = Object.keys(registry);
  return Object.fromEntries(SKIN_PARTS.map((part) => [part, ids.filter((id) => ownsPart(inv, id, part))])) as Record<SkinPart, string[]>;
}

/** Món khác (avatar, khung, ảnh nền) đã có, theo loại; trả giá trị không có tiền tố. */
export function ownedValues(inv: Pick<Inventory, 'items'>, kind: 'avatar' | 'frame' | 'wallpaper'): string[] {
  const prefix = `${kind}:`;
  return inv.items.filter((id) => id.startsWith(prefix)).map((id) => id.slice(prefix.length));
}

/** "2n 5g" / "5g 12p" / "12p" tới mốc đổi kệ. */
export function timeLeft(endsAt: string, now: number): { d: number; h: number; m: number; s: number } {
  const ms = Math.max(0, Date.parse(endsAt) - now);
  const total = Math.floor(ms / 1000);
  return { d: Math.floor(total / 86400), h: Math.floor((total % 86400) / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 };
}
