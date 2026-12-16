import type { SupabaseClient } from '@supabase/supabase-js';
import { SKINS, type SkinDef } from '../ui/skin';
import { isSunMoonPrizeSkin, sunMoonAccountEventConfigured } from '../events/sunMoonBuild';

/** Đọc Wpoint và skin từ Supabase. Mọi thay đổi số dư nằm trong hàm SQL; trình duyệt chỉ đọc và gọi buy_skin, equip_skin. */

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type SkinSource = 'default' | 'shop' | 'event' | 'topup';
export type CatalogSkin = { id: string; baseTheme: 'dark' | 'light' | null; price: number | null; source: SkinSource; rarity: Rarity; sort: number };
export type ShopState = { skins: CatalogSkin[]; owned: string[]; equipped: string };
export type LedgerReason = 'game_result' | 'game_analysis' | 'purchase' | 'event' | 'topup' | 'refund' | 'admin';
export type LedgerEntry = { id: number; delta: number; balanceAfter: number; reason: LedgerReason; ref: string; createdAt: string };
export type ShopError = 'notEnough' | 'owned' | 'notForSale' | 'failed';
export type GameWpoint = { kind: 'award'; amount: number } | { kind: 'cap'; games: number } | null;
export type CardState = 'equipped' | 'owned' | 'eventOnly' | 'notEnough' | 'buy' | 'preview';

type SkinRow = { id: string; base_theme: 'dark' | 'light' | null; price_wp: number | null; source: SkinSource; rarity: Rarity; active: boolean; sort: number };
type LedgerRow = { id: number; delta: number; balance_after: number; reason: LedgerReason; ref: string; created_at: string };

/** null khi chưa có ví hoặc database chưa có bảng ví. */
export async function loadBalance(client: SupabaseClient, userId: string): Promise<number | null> {
  const { data, error } = await client.from('wallets').select('balance').eq('user_id', userId).maybeSingle();
  const balance = (data as { balance?: unknown } | null)?.balance;
  return !error && typeof balance === 'number' ? balance : null;
}

/** Skin đang bán: active trong database và web có màu, hình cho skin đó. */
export async function loadShop(client: SupabaseClient, userId: string, registry: Record<string, SkinDef> = SKINS): Promise<ShopState> {
  const [skins, owned, profile] = await Promise.all([
    client.from('skins').select('id, base_theme, price_wp, source, rarity, active, sort').eq('active', true).order('sort', { ascending: true }),
    client.from('user_skins').select('skin_id').eq('user_id', userId),
    client.from('profiles').select('equipped_skin').eq('id', userId).maybeSingle(),
  ]);
  if (skins.error) throw new Error(skins.error.message);
  if (owned.error) throw new Error(owned.error.message);
  const visible = (id: string) => sunMoonAccountEventConfigured || !isSunMoonPrizeSkin(id);
  const drawable = ((skins.data ?? []) as SkinRow[]).filter((row) => visible(row.id) && Object.hasOwn(registry, row.id));
  const equipped = (profile.data as { equipped_skin?: string } | null)?.equipped_skin;
  return {
    skins: drawable.map((row) => ({ id: row.id, baseTheme: row.base_theme, price: row.price_wp, source: row.source, rarity: row.rarity, sort: row.sort })),
    owned: ((owned.data ?? []) as { skin_id: string }[]).map((row) => row.skin_id).filter(visible),
    equipped: equipped && visible(equipped) && Object.hasOwn(registry, equipped) ? equipped : 'default',
  };
}

export function cardState(skin: CatalogSkin, { owned, equipped, balance }: { owned: string[]; equipped: string; balance: number | null }): CardState {
  if (skin.id === equipped) return 'equipped';
  if (skin.source === 'default' || owned.includes(skin.id)) return 'owned';
  if (skin.source !== 'shop') return 'eventOnly';
  if (skin.price === null) return 'preview';
  return balance !== null && balance >= skin.price ? 'buy' : 'notEnough';
}

const BUY_ERRORS: Record<string, ShopError> = { P0001: 'notEnough', P0002: 'notForSale', P0003: 'owned' };

export async function buySkin(client: SupabaseClient, skinId: string): Promise<{ balance: number } | { error: ShopError }> {
  if (isSunMoonPrizeSkin(skinId)) return { error: 'notForSale' };
  const { data, error } = await client.rpc('buy_skin', { p_skin_id: skinId });
  if (error) return { error: BUY_ERRORS[error.code ?? ''] ?? 'failed' };
  return typeof data === 'number' ? { balance: data } : { error: 'failed' };
}

export async function equipSkin(client: SupabaseClient, skinId: string): Promise<boolean> {
  if (!sunMoonAccountEventConfigured && isSunMoonPrizeSkin(skinId)) return false;
  const { error } = await client.rpc('equip_skin', { p_skin_id: skinId });
  return !error;
}

export async function loadLedger(client: SupabaseClient, limit = 50): Promise<LedgerEntry[]> {
  const { data, error } = await client
    .from('wpoint_ledger')
    .select('id, delta, balance_after, reason, ref, created_at')
    .order('id', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return ((data ?? []) as LedgerRow[]).map((row) => ({
    id: row.id, delta: row.delta, balanceAfter: row.balance_after, reason: row.reason, ref: row.ref, createdAt: row.created_at,
  }));
}

const VN_OFFSET_MS = 7 * 3_600_000;
const DAY_MS = 86_400_000;

/** Nửa đêm giờ Việt Nam của ngày chứa `now`, dạng ISO UTC. Database đếm giới hạn ván theo mốc này. */
export function vnDayStart(now: Date): string {
  const local = now.getTime() + VN_OFFSET_MS;
  return new Date(local - (local % DAY_MS) - VN_OFFSET_MS).toISOString();
}

/** Wpoint điểm kết quả của một ván, đọc từ sổ sau khi máy chủ đã ghi ván. */
export async function loadGameWpoint(client: SupabaseClient, userId: string, gameId: string, now = new Date()): Promise<GameWpoint> {
  const { data, error } = await client
    .from('wpoint_ledger')
    .select('delta')
    .eq('user_id', userId)
    .eq('reason', 'game_result')
    .eq('ref', gameId)
    .maybeSingle();
  if (error) return null;
  const delta = (data as { delta?: unknown } | null)?.delta;
  if (typeof delta === 'number') return { kind: 'award', amount: delta };

  const [rule, today] = await Promise.all([
    client.from('wpoint_rules').select('value').eq('key', 'daily_rewarded_games').maybeSingle(),
    client.from('wpoint_ledger').select('id', { count: 'exact', head: true })
      .eq('user_id', userId).eq('reason', 'game_result').gte('created_at', vnDayStart(now)),
  ]);
  const cap = Number((rule.data as { value?: unknown } | null)?.value);
  if (rule.error || today.error || !Number.isFinite(cap) || today.count === null) return null;
  return today.count >= cap ? { kind: 'cap', games: cap } : null;
}
