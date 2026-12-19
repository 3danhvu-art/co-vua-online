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
  /** Có ảnh nhỏ món "Nền web" trong shop: /art/skins/<id>/shop-bg-<light|dark>.webp (192x192, một ảnh cho mỗi giao diện
   * skin có; vẽ bằng web/scripts/skin-decor/shop_bg_thumbs.py từ chính các lớp nền trang của skin). */
  shopBg?: boolean;
  /** Có ảnh nhỏ món "Bàn cờ" trong shop: /art/skins/<id>/shop-board.webp (192x192, phóng to một vùng 3x3 ô của mặt bàn, không quân, không khung;
   * một ảnh vì bàn giống nhau ở Ngày và Đêm; vẽ bằng web/scripts/skin-decor/shop_board_thumbs.py từ chính ô lát hoặc ảnh bàn của skin). */
  shopBoard?: boolean;
};

export const HORRORFIC = 'horrorfic-chess';
export const NGUYET_NHAT = 'sun-moon-goddess';

export const SKINS: Record<string, SkinDef> = {
  default: { id: 'default', baseTheme: null, pieces: false },
  // AI 3: web/public/art/skins/<id>/ (bộ quân, khung, ô lát hoặc ảnh cả bàn, ảnh shop); màu ở ui/skins/<id>.css.
  'sakura-blossom': { id: 'sakura-blossom', baseTheme: 'light', pieces: true, preview: true, shopBg: true, shopBoard: true },
  'royal-crimson': { id: 'royal-crimson', baseTheme: 'dark', pieces: true, preview: true, shopBg: true, shopBoard: true },
  'pet-board': { id: 'pet-board', baseTheme: 'light', pieces: true, preview: true, shopBg: true, shopBoard: true },
  // Huyền thoại: theo Ngày/Đêm (Ngày phe trắng, Đêm phe đen).
  [HORRORFIC]: { id: HORRORFIC, baseTheme: null, pieces: true, preview: true, shopBg: true, shopBoard: true },
  [NGUYET_NHAT]: { id: NGUYET_NHAT, baseTheme: null, pieces: true, preview: true, shopBg: true, shopBoard: true },
  'minimalist': { id: 'minimalist', baseTheme: null, pieces: true, preview: true, shopBg: true, shopBoard: true },
  // Thường nhưng theo Ngày/Đêm như skin huyền thoại (theo yêu cầu): Ngày phe trắng, Đêm phe đen.
  picasso: { id: 'picasso', baseTheme: null, pieces: true, preview: true, shopBg: true, shopBoard: true },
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
  return getSkin(root.dataset.skin, registry).baseTheme;
}

/**
 * Shop v2: skin bán lẻ theo 4 phần. Mỗi phần giữ hiệu ứng của nó (không tắt được):
 *   background: ảnh nền trang, màu giao diện, hoạt ảnh nền (PageAmbience), nút Ngày/Đêm.
 *   board: ô cờ, cảnh bàn (Horrorfic), hiệu ứng chiến thắng của bàn, hiệu ứng nền bàn (ambient).
 *   pieces: hình quân, hiệu ứng đi, ăn, phong cấp, chiếu, chiếu hết, chờ (idle) và chiến thắng của quân.
 *   frame: khung bàn cờ (--board-frame).
 */
export const SKIN_PARTS = ['background', 'board', 'pieces', 'frame'] as const;
export type SkinPart = (typeof SKIN_PARTS)[number];
export type Loadout = Record<SkinPart, string>;

const PARTS_KEY = 'wc-skin-parts';

export const uniformLoadout = (id: string): Loadout => ({ background: id, board: id, pieces: id, frame: id });

/** Chuẩn hoá: phần lạ hoặc thiếu lấy theo nền, nền lạ thành default. */
export function normalizeLoadout(value: Partial<Record<string, unknown>> | null | undefined, registry: Record<string, SkinDef> = SKINS): Loadout {
  const pick = (v: unknown, fallback: string) => (typeof v === 'string' && Object.hasOwn(registry, v) ? v : fallback);
  const background = pick(value?.background, 'default');
  return {
    background,
    board: pick(value?.board, background),
    pieces: pick(value?.pieces, background),
    frame: pick(value?.frame, background),
  };
}

export function loadLoadout(storage: Storage = localStorage, registry: Record<string, SkinDef> = SKINS): Loadout {
  const background = loadSkinId(storage, registry);
  try {
    const raw = storage.getItem(PARTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
    return normalizeLoadout({ ...parsed, background }, registry);
  } catch {
    return uniformLoadout(background);
  }
}

export function saveLoadout(loadout: Loadout, storage: Storage = localStorage, registry: Record<string, SkinDef> = SKINS): void {
  saveSkinId(loadout.background, storage, registry);
  try {
    storage.setItem(PARTS_KEY, JSON.stringify(normalizeLoadout(loadout, registry)));
  } catch {
    // localStorage bị chặn.
  }
}
