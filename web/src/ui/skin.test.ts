// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { SKINS, type SkinDef, applySkin, getSkin, loadSkinId, saveSkinId, skinTheme } from './skin';
import { applyTheme } from './theme';

const night: SkinDef = { id: 'night', baseTheme: 'dark', pieces: true };
const reg: Record<string, SkinDef> = { ...SKINS, night };

function memory(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => { data.delete(k); },
    setItem: (k, v) => { data.set(k, String(v)); },
  };
}

const broken = {
  getItem: () => { throw new Error('blocked'); },
  setItem: () => { throw new Error('blocked'); },
  removeItem: () => { throw new Error('blocked'); },
} as unknown as Storage;

afterEach(() => {
  delete document.documentElement.dataset.skin;
  delete document.documentElement.dataset.theme;
  delete (SKINS as Record<string, SkinDef>).night;
});

describe('loadSkinId', () => {
  it('dùng default khi chưa lưu gì', () => {
    expect(loadSkinId(memory(), reg)).toBe('default');
  });

  it('về default khi skin đã lưu không còn tồn tại', () => {
    const s = memory();
    s.setItem('wc-skin', 'gone');
    expect(loadSkinId(s, reg)).toBe('default');
  });

  it('đọc skin đã lưu', () => {
    const s = memory();
    s.setItem('wc-skin', 'night');
    expect(loadSkinId(s, reg)).toBe('night');
  });

  it('không ném lỗi khi localStorage bị chặn', () => {
    expect(loadSkinId(broken, reg)).toBe('default');
    expect(() => saveSkinId('night', broken, reg)).not.toThrow();
  });
});

describe('saveSkinId', () => {
  it('lưu id và giao diện cố định của skin', () => {
    const s = memory();
    saveSkinId('night', s, reg);
    expect(s.getItem('wc-skin')).toBe('night');
    expect(s.getItem('wc-skin-theme')).toBe('dark');
  });

  it('xóa giao diện cố định khi về default', () => {
    const s = memory();
    saveSkinId('night', s, reg);
    saveSkinId('default', s, reg);
    expect(s.getItem('wc-skin')).toBe('default');
    expect(s.getItem('wc-skin-theme')).toBeNull();
  });
});

describe('applySkin', () => {
  it('đặt data-skin và data-theme theo skin cố định', () => {
    const root = document.documentElement;
    applySkin('night', root, reg);
    expect(root.dataset.skin).toBe('night');
    expect(root.dataset.theme).toBe('dark');
    expect(skinTheme(root, reg)).toBe('dark');
  });

  it('skin lạ thành default', () => {
    const root = document.documentElement;
    applySkin('gone', root, reg);
    expect(root.dataset.skin).toBe('default');
    expect(getSkin('gone', reg).id).toBe('default');
  });

  it('nút Ngày/Đêm không đổi được giao diện của skin cố định', () => {
    (SKINS as Record<string, SkinDef>).night = night;
    const root = document.documentElement;
    applySkin('night', root);
    applyTheme('light');
    expect(root.dataset.theme).toBe('dark');
  });

  it('skin default vẫn đổi Ngày/Đêm như cũ', () => {
    const root = document.documentElement;
    applySkin('default', root);
    applyTheme('light');
    expect(root.dataset.theme).toBe('light');
    expect(skinTheme(root)).toBeNull();
  });
});

it('skin có bộ quân riêng: đủ 12 hình quân trong web/public/art/skins/<id>/pieces', async () => {
  const { existsSync } = (await import(/* @vite-ignore */ 'node:fs' as string)) as { existsSync: (p: string) => boolean };
  expect(SKINS['sakura-blossom']).toEqual({ id: 'sakura-blossom', baseTheme: 'light', pieces: true });
  for (const skin of Object.values(SKINS).filter((s) => s.pieces)) {
    for (const c of ['w', 'b']) for (const p of 'pnbrqk') {
      expect(existsSync(`public/art/skins/${skin.id}/pieces/${c}${p}.png`), `${skin.id} ${c}${p}`).toBe(true);
    }
  }
});
