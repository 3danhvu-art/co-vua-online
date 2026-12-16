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
  delete document.documentElement.dataset.skinId;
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

  it('khóa từng skin quà ở đúng giao diện nhưng không khóa skin Shop gốc', () => {
    const root=document.documentElement;
    for (const [id,theme,next] of [['sun-moon-day-prize','light','dark'],['sun-moon-night-prize','dark','light']] as const) {
      applySkin(id,root);
      expect(root.dataset.skin).toBe('sun-moon-goddess');
      expect(root.dataset.skinId).toBe(id);
      expect(skinTheme(root)).toBe(theme);
      applyTheme(next);
      expect(root.dataset.theme).toBe(theme);
    }
    applySkin('sun-moon-goddess', root);
    expect(root.dataset.skinId).toBeUndefined();
    expect(skinTheme(root)).toBeNull();
    applyTheme('light');
    expect(root.dataset.theme).toBe('light');
  });

  it('skin default vẫn đổi Ngày/Đêm như cũ', () => {
    const root = document.documentElement;
    applySkin('default', root);
    applyTheme('light');
    expect(root.dataset.theme).toBe('light');
    expect(skinTheme(root)).toBeNull();
  });

  it('skin huyền thoại (Horrorfic) đổi Ngày/Đêm theo nút, không ghi giao diện cố định', () => {
    const root = document.documentElement;
    const storage = memory();
    storage.setItem('wc-skin-theme', 'dark');
    saveSkinId('horrorfic-chess', storage);
    expect(storage.getItem('wc-skin-theme')).toBeNull();
    applySkin('horrorfic-chess', root);
    applyTheme('light');
    expect(root.dataset.theme).toBe('light');
    applyTheme('dark');
    expect(root.dataset.theme).toBe('dark');
  });
});

it('skin có bộ quân riêng: đủ 12 hình quân trong web/public/art/skins/<id>/pieces', async () => {
  const { existsSync } = (await import(/* @vite-ignore */ 'node:fs' as string)) as { existsSync: (p: string) => boolean };
  expect(SKINS['sakura-blossom']).toEqual({ id: 'sakura-blossom', baseTheme: 'light', pieces: true, preview: true });
  expect(SKINS['royal-crimson']).toEqual({ id: 'royal-crimson', baseTheme: 'dark', pieces: true, preview: true });
  for (const skin of Object.values(SKINS).filter((s) => s.pieces)) {
    for (const c of ['w', 'b']) for (const p of 'pnbrqk') {
      expect(existsSync(`public/art/skins/${skin.artId ?? skin.id}/pieces/${c}${p}.png`), `${skin.id} ${c}${p}`).toBe(true);
    }
  }
});

type SkinJson = { id: string; baseTheme: 'dark' | 'light'; pieces: boolean; tiles?: boolean; board: Record<string, string>; boardImage?: string; boardImageTokens?: Record<string, string>; preview?: string };

it('skin khớp skin.json của AI 3: giao diện, bộ quân, ảnh shop, token bàn cờ trong ui/skins/<id>.css', async () => {
  const { existsSync, readFileSync } = (await import(/* @vite-ignore */ 'node:fs' as string)) as {
    existsSync: (p: string) => boolean; readFileSync: (p: string, e: 'utf8') => string;
  };
  const theme = readFileSync('src/ui/theme.css', 'utf8');
  for (const skin of Object.values(SKINS).filter((s) => s.id !== 'default' && !s.artId)) {
    const json = JSON.parse(readFileSync(`public/art/skins/${skin.id}/skin.json`, 'utf8')) as SkinJson;
    expect(json.id).toBe(skin.id);
    // Skin huyền thoại theo nút Ngày/Đêm (Ngày phe trắng, Đêm phe đen) dù skin.json ghi một giao diện gốc.
    if ((json as { rarity?: string }).rarity === 'legendary') {
      expect(skin.baseTheme, `${skin.id} theo Ngày/Đêm`).toBeNull();
      const css = readFileSync(`src/ui/skins/${skin.id}.css`, 'utf8');
      expect(css).toContain(`[data-skin='${skin.id}'][data-theme='light']`);
      expect(css).toContain(`[data-skin='${skin.id}'][data-theme='dark']`);
    } else {
      expect(skin.baseTheme).toBe(json.baseTheme);
    }
    expect(skin.pieces).toBe(json.pieces);
    if (skin.preview) expect(existsSync(`public/art/skins/${skin.id}/${json.preview ?? 'preview.png'}`), `${skin.id} preview`).toBe(true);
    expect(theme).toContain(`@import './skins/${skin.id}.css';`);
    const css = readFileSync(`src/ui/skins/${skin.id}.css`, 'utf8');
    const tokens = { ...json.board, ...(json.boardImage ? json.boardImageTokens : {}) };
    for (const [name, value] of Object.entries(tokens)) {
      // Skin vẽ cả bàn: ô trong suốt nằm ở --board-light, --board-dark; --sq-light, --sq-dark giữ màu đặc của "board".
      const cssName = json.boardImage && value === 'transparent' ? name.replace('--sq-', '--board-') : name;
      expect(css, `${skin.id} ${cssName}`).toContain(`${cssName}: ${value};`);
    }
    if (json.boardImage) expect(css).toContain(`--board-img: url('/art/skins/${skin.id}/${json.boardImage}');`);
    if (json.tiles && !json.boardImage) {
      expect(css).toContain(`--sq-light-img: url('/art/skins/${skin.id}/light.png');`);
      expect(css).toContain(`--sq-dark-img: url('/art/skins/${skin.id}/dark.png');`);
    }
  }
});

it('mọi ảnh mà ui/skins/<id>.css trỏ tới đều có trong web/public (họa tiết nền, ô, khung...)', async () => {
  const { existsSync, readFileSync, readdirSync } = (await import(/* @vite-ignore */ 'node:fs' as string)) as {
    existsSync: (p: string) => boolean; readFileSync: (p: string, e: 'utf8') => string; readdirSync: (p: string) => string[];
  };
  for (const file of readdirSync('src/ui/skins').filter((f) => f.endsWith('.css'))) {
    const css = readFileSync(`src/ui/skins/${file}`, 'utf8');
    const urls = [...css.matchAll(/url\('(\/art\/[^']+)'\)/g)].map((m) => m[1]);
    for (const u of urls) expect(existsSync(`public${u}`), `${file} ${u}`).toBe(true);
  }
});

it('họa tiết nền cố định chỉ vẽ trên body, không lọt vào sân khấu thẻ shop', async () => {
  const { readFileSync } = (await import(/* @vite-ignore */ 'node:fs' as string)) as { readFileSync: (p: string, e: 'utf8') => string };
  expect(readFileSync('src/styles.css', 'utf8')).toContain('background: var(--page-decor), var(--page-art), var(--page);');
  expect(readFileSync('src/ui/theme.css', 'utf8')).toContain('background: var(--page-decor), var(--page-art), var(--page);');
  expect(readFileSync('src/shop/shop.css', 'utf8')).not.toContain('--page-decor');
});

it('nút chính và viền bảng đổi theo skin qua token, mỗi khối Ngày/Đêm đặt lại để thẻ skin khác không bị lây', async () => {
  const { readFileSync } = (await import(/* @vite-ignore */ 'node:fs' as string)) as { readFileSync: (p: string, e: 'utf8') => string };
  const theme = readFileSync('src/ui/theme.css', 'utf8');
  expect(theme).toContain('.wc-btn.primary, .wc-btn.accent { --b-bg: var(--btn-fill, var(--accent)); --b-ink: var(--btn-ink, var(--accent-ink)); }');
  expect(theme).toContain('content: var(--panel-collar);');
  expect(theme).toContain('content: var(--panel-stitch);');
  // Ngày, Đêm và khối theo máy đều đặt lại về mặc định.
  expect(theme.match(/--panel-collar: none;/g)?.length).toBe(3);
  expect(theme.match(/--btn-fill: var\(--accent\);/g)?.length).toBe(3);
  const pet = readFileSync('src/ui/skins/pet-board.css', 'utf8');
  expect(pet).toContain("--panel-collar: '';");
  expect(pet).toContain("--panel-stitch: '';");
  expect(pet).toContain('--btn-fill: #efbc63;');
});
