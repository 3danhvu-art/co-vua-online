export type VisualThemeId = 'classic-dark' | 'meadow-light' | 'sakura-blossom' | 'royal-crimson';
export type SoundPackId = 'chess-default' | 'pixel-default' | VisualThemeId;

export type SfxName =
  | 'move'
  | 'capture'
  | 'castle'
  | 'check'
  | 'promote'
  | 'illegal'
  | 'game-start'
  | 'game-win'
  | 'game-lose'
  | 'game-draw'
  | 'puzzle-correct'
  | 'clock-low'
  | 'ui-click';

export const SOUND_PACK_IDS: readonly SoundPackId[] = [
  'chess-default',
  'pixel-default',
  'classic-dark',
  'meadow-light',
  'sakura-blossom',
  'royal-crimson',
];

export const SFX_NAMES: readonly SfxName[] = [
  'move',
  'capture',
  'castle',
  'check',
  'promote',
  'illegal',
  'game-start',
  'game-win',
  'game-lose',
  'game-draw',
  'puzzle-correct',
  'clock-low',
  'ui-click',
];

export const SOUND_PACK_LABELS: Record<SoundPackId, string> = {
  'chess-default': 'Mặc định Cờ vua (Gỗ chuẩn chess.com)',
  'pixel-default': 'Mặc định Pixel (Retro sắc nét)',
  'classic-dark': 'Tối cổ điển (Gỗ ấm · Sắc nét)',
  'meadow-light': 'Sáng tự nhiên (Nhẹ dịu · Kalimba/Gỗ mềm)',
  'sakura-blossom': 'Anh đào (Êm ái · Chuông gió mượt)',
  'royal-crimson': 'Hoàng gia Kỵ sĩ (Giáp sắt · Kiếm & Kèn đồng)',
};

export const VISUAL_THEME_MUSIC: Record<VisualThemeId, { label: string; musicPath: string }> = {
  'classic-dark': {
    label: 'Tối cam · Nâu thẫm cổ điển',
    musicPath: 'audio/music/classic-dark.wav',
  },
  'meadow-light': {
    label: 'Sáng ngà · Xanh nhẹ tự nhiên',
    musicPath: 'audio/music/meadow-light.wav',
  },
  'sakura-blossom': {
    label: 'Trắng hồng · Anh đào thơ mộng',
    musicPath: 'audio/music/sakura-blossom.wav',
  },
  'royal-crimson': {
    label: 'Đỏ vàng · Đen hoàng gia quý phái',
    musicPath: 'audio/music/royal-crimson.wav',
  },
};

export function isSoundPackId(value: unknown): value is SoundPackId {
  return typeof value === 'string' && (SOUND_PACK_IDS as readonly string[]).includes(value);
}
