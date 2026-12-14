/**
 * Skin bàn cờ: đổi bàn, bộ quân và màu giao diện. Mỗi skin ghi đè token của theme.css
 * trong khối [data-skin='<id>']. Skin default và skin huyền thoại theo nút Ngày/Đêm; skin khác có giao diện cố định.
 * Skin huyền thoại có hai bộ giao diện: Ngày theo màu phe trắng, Đêm theo màu phe đen ([data-theme='light'|'dark'] trong ui/skins/<id>.css).
 */
export type SkinDef = {
  id: string;
  /** Giao diện cố định của skin; null = theo nút Ngày/Đêm (skin default và skin huyền thoại). */
  baseTheme: 'dark' | 'light' | null;
  /** Có bộ quân riêng ở /art/skins/<id>/pieces/ không. */
  pieces: boolean;
  /** Có ảnh shop /art/skins/<id>/preview.png (180x180, AI 3 vẽ từ chính bộ hình của skin) không. */
  preview?: boolean;
};

export const HORRORFIC = 'horrorfic-chess';

export const SKINS: Record<string, SkinDef> = {
  default: { id: 'default', baseTheme: null, pieces: false },
  // AI 3: web/public/art/skins/<id>/ (bộ quân, khung, ô lát hoặc ảnh cả bàn, ảnh shop); màu ở ui/skins/<id>.css.
  'sakura-blossom': { id: 'sakura-blossom', baseTheme: 'light', pieces: true, preview: true },
  'royal-crimson': { id: 'royal-crimson', baseTheme: 'dark', pieces: true, preview: true },
  'pet-board': { id: 'pet-board', baseTheme: 'light', pieces: true, preview: true },
  // Huyền thoại: theo Ngày/Đêm (Ngày phe trắng, Đêm phe đen).
  [HORRORFIC]: { id: HORRORFIC, baseTheme: null, pieces: true, preview: true },
  'sun-moon-goddess': { id: 'sun-moon-goddess', baseTheme: null, pieces: true, preview: true },
  'minimalist': { id: 'minimalist', baseTheme: null, pieces: true, preview: true },
};

const KEY = 'wc-skin';
const THEME_KEY = 'wc-skin-theme';

export function getSkin(id: string | undefined, registry: Record<string, SkinDef> = SKINS): SkinDef {
  return (id && Object.hasOwn(registry, id) ? registry[id] : undefined) ?? registry.default ?? SKINS.default;
}

export function loadSkinId(storage: Storage = localStorage, registry: Record<string, SkinDef> = SKINS): string {
  try {
    return getSkin(storage.getItem(KEY) ?? undefined, registry).id;
  } catch {
    return 'default';
  }
}

export function saveSkinId(id: string, storage: Storage = localStorage, registry: Record<string, SkinDef> = SKINS): void {
  const skin = getSkin(id, registry);
  try {
    storage.setItem(KEY, skin.id);
    if (skin.baseTheme) storage.setItem(THEME_KEY, skin.baseTheme);
    else storage.removeItem(THEME_KEY);
  } catch {
    // localStorage bị chặn: skin vẫn áp trong phiên này.
  }
}

export function applySkin(id: string, root: HTMLElement = document.documentElement, registry: Record<string, SkinDef> = SKINS): void {
  const skin = getSkin(id, registry);
  root.dataset.skin = skin.id;
  if (skin.baseTheme) root.dataset.theme = skin.baseTheme;
}

/** Giao diện cố định của skin đang gắn trên root, hoặc null nếu theo Ngày/Đêm. */
export function skinTheme(root: HTMLElement = document.documentElement, registry: Record<string, SkinDef> = SKINS): 'dark' | 'light' | null {
  return getSkin(root.dataset.skin, registry).baseTheme;
}
