import { describe, expect, it } from 'vitest';
import type { SkinDef } from '../ui/skin';
import { fakeSupabase } from './fakeSupabase';
import { buySkin, cardState, equipSkin, loadBalance, loadGameWpoint, loadLedger, loadShop, vnDayStart } from './wpoint';

const registry: Record<string, SkinDef> = {
  default: { id: 'default', baseTheme: null, pieces: false },
  'sakura-blossom': { id: 'sakura-blossom', baseTheme: 'light', pieces: true },
};

const SKIN_ROWS = [
  { id: 'royal-crimson', base_theme: 'dark', price_wp: 8000, source: 'shop', rarity: 'rare', active: true, sort: 20 },
  { id: 'sakura-blossom', base_theme: 'light', price_wp: 3000, source: 'shop', rarity: 'common', active: true, sort: 10 },
  { id: 'default', base_theme: null, price_wp: null, source: 'default', rarity: 'common', active: true, sort: 0 },
  { id: 'hidden', base_theme: 'dark', price_wp: 100, source: 'shop', rarity: 'common', active: false, sort: 5 },
];

describe('loadBalance', () => {
  it('reads the wallet balance', async () => {
    const { client } = fakeSupabase({ wallets: [{ user_id: 'u1', balance: 420 }] });
    expect(await loadBalance(client, 'u1')).toBe(420);
  });

  it('is null when the wallet is missing or the table does not exist yet', async () => {
    expect(await loadBalance(fakeSupabase({}).client, 'u1')).toBeNull();
  });
});

describe('loadShop', () => {
  it('lists active skins the web can draw, in sort order, with owned and equipped', async () => {
    const { client } = fakeSupabase({
      skins: SKIN_ROWS,
      user_skins: [{ user_id: 'u1', skin_id: 'sakura-blossom' }, { user_id: 'u2', skin_id: 'royal-crimson' }],
      profiles: [{ id: 'u1', equipped_skin: 'sakura-blossom' }],
    });
    const shop = await loadShop(client, 'u1', registry);
    expect(shop.skins.map((s) => s.id)).toEqual(['default', 'sakura-blossom']);
    expect(shop.skins[1]).toMatchObject({ price: 3000, source: 'shop', rarity: 'common', baseTheme: 'light' });
    expect(shop.owned).toEqual(['sakura-blossom']);
    expect(shop.equipped).toBe('sakura-blossom');
  });

  it('falls back to default when the equipped skin is not drawable here', async () => {
    const { client } = fakeSupabase({ skins: SKIN_ROWS, profiles: [{ id: 'u1', equipped_skin: 'royal-crimson' }] });
    expect((await loadShop(client, 'u1', registry)).equipped).toBe('default');
  });
});

describe('cardState', () => {
  const sakura = { id: 'sakura-blossom', baseTheme: 'light' as const, price: 3000, source: 'shop' as const, rarity: 'common' as const, sort: 10 };
  it('covers every card state', () => {
    expect(cardState(sakura, { owned: [], equipped: 'default', balance: 5000 })).toBe('buy');
    expect(cardState(sakura, { owned: [], equipped: 'default', balance: 2999 })).toBe('notEnough');
    expect(cardState(sakura, { owned: [], equipped: 'default', balance: null })).toBe('notEnough');
    expect(cardState(sakura, { owned: ['sakura-blossom'], equipped: 'default', balance: 0 })).toBe('owned');
    expect(cardState(sakura, { owned: ['sakura-blossom'], equipped: 'sakura-blossom', balance: 0 })).toBe('equipped');
    expect(cardState({ ...sakura, source: 'event', price: null }, { owned: [], equipped: 'default', balance: 0 })).toBe('eventOnly');
    expect(cardState({ ...sakura, id: 'default', source: 'default', price: null }, { owned: [], equipped: 'sakura-blossom', balance: 0 })).toBe('owned');
  });
});

describe('buySkin and equipSkin', () => {
  it('returns the new balance', async () => {
    const { client, calls } = fakeSupabase({}, () => ({ data: 500 }));
    expect(await buySkin(client, 'sakura-blossom')).toEqual({ balance: 500 });
    expect(calls.rpc).toEqual([['buy_skin', { p_skin_id: 'sakura-blossom' }]]);
  });

  it.each([
    ['P0001', 'notEnough'],
    ['P0003', 'owned'],
    ['P0002', 'notForSale'],
    ['42501', 'failed'],
  ])('maps database error %s to %s', async (code, error) => {
    const { client } = fakeSupabase({}, () => ({ error: { code, message: 'x' } }));
    expect(await buySkin(client, 'sakura-blossom')).toEqual({ error });
  });

  it('equips through the database function', async () => {
    const ok = fakeSupabase({});
    expect(await equipSkin(ok.client, 'default')).toBe(true);
    expect(ok.calls.rpc).toEqual([['equip_skin', { p_skin_id: 'default' }]]);
    const failed = fakeSupabase({}, () => ({ error: { code: 'P0004', message: 'x' } }));
    expect(await equipSkin(failed.client, 'royal-crimson')).toBe(false);
  });
});

describe('loadLedger', () => {
  it('maps rows newest first', async () => {
    const { client } = fakeSupabase({
      wpoint_ledger: [
        { id: 1, user_id: 'u1', delta: 65, balance_after: 65, reason: 'game_result', ref: 'g1', created_at: '2026-12-11T01:00:00Z' },
        { id: 2, user_id: 'u1', delta: -50, balance_after: 15, reason: 'purchase', ref: 'sakura-blossom', created_at: '2026-12-11T02:00:00Z' },
      ],
    });
    const rows = await loadLedger(client);
    expect(rows.map((r) => r.id)).toEqual([2, 1]);
    expect(rows[0]).toEqual({ id: 2, delta: -50, balanceAfter: 15, reason: 'purchase', ref: 'sakura-blossom', createdAt: '2026-12-11T02:00:00Z' });
  });
});

describe('loadGameWpoint', () => {
  const now = new Date('2026-12-11T12:00:00Z'); // 19:00 giờ Việt Nam

  it('starts the Vietnam day at 17:00 UTC the day before', () => {
    expect(vnDayStart(now)).toBe('2026-12-10T17:00:00.000Z');
    expect(vnDayStart(new Date('2026-12-11T17:30:00Z'))).toBe('2026-12-11T17:00:00.000Z');
  });

  it('shows the award row for the game', async () => {
    const { client } = fakeSupabase({
      wpoint_ledger: [{ user_id: 'u1', reason: 'game_result', ref: 'g1', delta: 65, created_at: '2026-12-11T11:00:00Z' }],
    });
    expect(await loadGameWpoint(client, 'u1', 'g1', now)).toEqual({ kind: 'award', amount: 65 });
  });

  it('says the daily cap is reached when there is no row and today is full', async () => {
    const today = Array.from({ length: 2 }, (_, i) => ({ user_id: 'u1', reason: 'game_result', ref: `x${i}`, delta: 10, created_at: '2026-12-11T10:00:00Z' }));
    const { client } = fakeSupabase({ wpoint_ledger: today, wpoint_rules: [{ key: 'daily_rewarded_games', value: 2 }] });
    expect(await loadGameWpoint(client, 'u1', 'g1', now)).toEqual({ kind: 'cap', games: 2 });
  });

  it('shows nothing when there is no row for another reason', async () => {
    const { client } = fakeSupabase({
      wpoint_ledger: [{ user_id: 'u1', reason: 'game_result', ref: 'old', delta: 10, created_at: '2026-12-10T10:00:00Z' }],
      wpoint_rules: [{ key: 'daily_rewarded_games', value: 1 }],
    });
    expect(await loadGameWpoint(client, 'u1', 'g1', now)).toBeNull();
  });
});
