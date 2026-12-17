import { describe, expect, it } from 'vitest';
import { boardFx } from '../ui/board-fx';
import { loadLoadout, normalizeLoadout, saveLoadout, type SkinDef, uniformLoadout } from '../ui/skin';
import { fakeSupabase } from './fakeSupabase';
import { buyBundle, buyItem, loadInventory, ownedByPart, ownedValues, ownsPart, timeLeft } from './shopV2';

const registry: Record<string, SkinDef> = {
  default: { id: 'default', baseTheme: null, pieces: false },
  'sakura-blossom': { id: 'sakura-blossom', baseTheme: 'light', pieces: true },
  'royal-crimson': { id: 'royal-crimson', baseTheme: 'dark', pieces: true },
};

function memory(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  };
}

describe('loadout', () => {
  it('fills missing or unknown parts from the background skin', () => {
    expect(normalizeLoadout({ background: 'sakura-blossom', board: 'nope', pieces: 'royal-crimson' }, registry)).toEqual({
      background: 'sakura-blossom', board: 'sakura-blossom', pieces: 'royal-crimson', frame: 'sakura-blossom',
    });
    expect(normalizeLoadout(null, registry)).toEqual(uniformLoadout('default'));
  });

  it('keeps a mixed loadout on this device and reads an old single-skin save', () => {
    const storage = memory();
    storage.setItem('wc-skin', 'royal-crimson');
    expect(loadLoadout(storage, registry)).toEqual(uniformLoadout('royal-crimson'));
    saveLoadout({ background: 'default', board: 'sakura-blossom', pieces: 'royal-crimson', frame: 'default' }, storage, registry);
    expect(loadLoadout(storage, registry)).toEqual({ background: 'default', board: 'sakura-blossom', pieces: 'royal-crimson', frame: 'default' });
  });
});

describe('shop v2 client', () => {
  it('maps server errors to shop errors', async () => {
    const codes: Record<string, string> = { a: 'P0001', b: 'P0002', c: 'P0003', d: '42501' };
    const { client } = fakeSupabase({}, (_name, args) => ({ error: { code: codes[String(args.p_item_id ?? args.p_skin_id)], message: 'x' } }));
    expect(await buyItem(client, 'a')).toEqual({ error: 'notEnough' });
    expect(await buyItem(client, 'b')).toEqual({ error: 'notForSale' });
    expect(await buyBundle(client, 'c')).toEqual({ error: 'owned' });
    expect(await buyBundle(client, 'd')).toEqual({ error: 'failed' });
  });

  it('reads owned skins, parts and the equipped loadout', async () => {
    const { client } = fakeSupabase({
      user_skins: [{ user_id: 'u1', skin_id: 'sakura-blossom' }],
      user_items: [{ user_id: 'u1', item_id: 'royal-crimson:pieces' }, { user_id: 'u1', item_id: 'wallpaper:star-field' }, { user_id: 'u2', item_id: 'avatar:x' }],
      profiles: [{ id: 'u1', equipped_skin: 'sakura-blossom', equipped_background: 'sakura-blossom', equipped_board: 'sakura-blossom', equipped_pieces: 'royal-crimson', equipped_frame: 'default', wallpaper: 'star-field', avatar: 'auto', frame: 'none' }],
    });
    const inv = await loadInventory(client, 'u1', registry);
    expect(inv.loadout).toEqual({ background: 'sakura-blossom', board: 'sakura-blossom', pieces: 'royal-crimson', frame: 'default' });
    expect(inv.wallpaper).toBe('star-field');
    expect(ownsPart(inv, 'royal-crimson', 'pieces')).toBe(true);
    expect(ownsPart(inv, 'royal-crimson', 'board')).toBe(false);
    expect(ownedByPart(inv, registry)).toEqual({
      background: ['default', 'sakura-blossom'], board: ['default', 'sakura-blossom'],
      pieces: ['default', 'sakura-blossom', 'royal-crimson'], frame: ['default', 'sakura-blossom'],
    });
    expect(ownedValues(inv, 'wallpaper')).toEqual(['star-field']);
    expect(ownedValues(inv, 'avatar')).toEqual([]);
  });

  it('counts down to the next reset', () => {
    const now = Date.parse('2026-12-17T00:00:00Z');
    expect(timeLeft('2026-12-18T03:04:05Z', now)).toEqual({ d: 1, h: 3, m: 4, s: 5 });
    expect(timeLeft('2026-12-16T00:00:00Z', now)).toEqual({ d: 0, h: 0, m: 0, s: 0 });
  });
});

describe('split effects', () => {
  it('plays the board victory effect from the board skin and the piece victory effect from the piece skin', () => {
    expect(boardFx({ own: 'royal-crimson', board: 'sakura-blossom', result: { square: 'e1', outcome: 'win' } })).toEqual({
      e1: [{ name: 'result-win', skin: 'royal-crimson' }, { name: 'result-win', skin: 'sakura-blossom' }],
    });
    expect(boardFx({ own: 'royal-crimson', result: { square: 'e1', outcome: 'win' } })).toEqual({
      e1: [{ name: 'result-win', skin: 'royal-crimson' }],
    });
  });
});
