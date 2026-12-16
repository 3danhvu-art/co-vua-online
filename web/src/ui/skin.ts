/**
 * Skin bàn cờ: đổi bàn, bộ quân và màu giao diện. Mỗi skin ghi đè token của theme.css
 * trong khối [data-skin='<id>']. Skin default và skin huyền thoại theo nút Ngày/Đêm; skin khác có giao diện cố định.
 * Skin huyền thoại có hai bộ giao diện: Ngày theo màu phe trắng, Đêm theo màu phe đen ([data-theme='light'|'dark'] trong ui/skins/<id>.css).
 */
export type SkinDef = {
  id: string;
  /** Fixed-theme event variants can reuse an approved art pack without sharing entitlement. */
  artId?: string;
  /** Giao diện cố định của skin; null = theo nút Ngày/Đêm (skin default và skin huyền thoại). */
  baseTheme: 'dark' | 'light' | null;
  /** Có bộ quân riêng ở /art/skins/<id>/pieces/ không. */
  pieces: boolean;
  /** Có ảnh shop /art/skins/<id>/preview.png (180x180, AI 3 vẽ từ chính bộ hình của skin) không. */
  preview?: boolean;
};

export const HORRORFIC = 'horrorfic-chess';
export const NGUYET_NHAT = 'sun-moon-goddess';

export const SKINS: Record<string, SkinDef> = {
  default: { id: 'default', baseTheme: null, pieces: false },
  // AI 3: web/public/art/skins/<id>/ (bộ quân, khung, ô lát hoặc ảnh cả bàn, ảnh shop); màu ở ui/skins/<id>.css.
  'sakura-blossom': { id: 'sakura-blossom', baseTheme: 'light', pieces: true, preview: true },
  'royal-crimson': { id: 'royal-crimson', baseTheme: 'dark', pieces: true, preview: true },
  'pet-board': { id: 'pet-board', baseTheme: 'light', pieces: true, preview: true },
  // Huyền thoại: theo Ngày/Đêm (Ngày phe trắng, Đêm phe đen).
  [HORRORFIC]: { id: HORRORFIC, baseTheme: null, pieces: true, preview: true },
  [NGUYET_NHAT]: { id: NGUYET_NHAT, baseTheme: null, pieces: true, preview: true },
  'sun-moon-day-prize': {id:'sun-moon-day-prize',artId:NGUYET_NHAT,baseTheme:'light',pieces:true},
  'sun-moon-night-prize': {id:'sun-moon-night-prize',artId:NGUYET_NHAT,baseTheme:'dark',pieces:true},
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

export function skinArt(id:string,registry:Record<string,SkinDef>=SKINS):string {
  return registry[id]?.artId ?? id;
}

export function applySkin(id: string, root: HTMLElement = document.documentElement, registry: Record<string, SkinDef> = SKINS): void {
  const skin = getSkin(id, registry);
  root.dataset.skin = skin.artId ?? skin.id;
  if (skin.artId) root.dataset.skinId = skin.id; else delete root.dataset.skinId;
  if (skin.baseTheme) root.dataset.theme = skin.baseTheme;
  pickMinimalScene(root);
}

/** Hai cảnh của skin Tối Giản: vịnh băng (fjord) và khu Bauhaus trên bàn cờ khổng lồ (campus). */
export const MINIMAL_SCENES = ['fjord', 'campus'] as const;
export type MinimalSceneId = (typeof MINIMAL_SCENES)[number];

/**
 * Cảnh Tối Giản của lần mở trang này: chọn ngẫu nhiên một lần rồi giữ tới khi tải lại (data-min-scene trên root), nên
 * đổi skin qua lại hay đổi Ngày/Đêm vẫn cùng một cảnh. CSS (skins/minimalist.css) và hoạt ảnh nền đều đọc từ đây.
 */
export function pickMinimalScene(root: HTMLElement = document.documentElement, random: () => number = Math.random): MinimalSceneId {
  const now = root.dataset.minScene;
  if (now === 'fjord' || now === 'campus') return now;
  const scene = MINIMAL_SCENES[Math.min(MINIMAL_SCENES.length - 1, Math.floor(random() * MINIMAL_SCENES.length))]!;
  root.dataset.minScene = scene;
  return scene;
}

/** Giao diện cố định của skin đang gắn trên root, hoặc null nếu theo Ngày/Đêm. */
export function skinTheme(root: HTMLElement = document.documentElement, registry: Record<string, SkinDef> = SKINS): 'dark' | 'light' | null {
  return getSkin(root.dataset.skinId ?? root.dataset.skin, registry).baseTheme;
}
