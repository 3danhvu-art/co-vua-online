import type { MessageKey } from '../i18n/messages/vi';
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

export const SOUND_PACK_LABELS: Record<SoundPackId, MessageKey> = {
  'chess-default': "soundPack.chess-default",
  'pixel-default': "soundPack.pixel-default",
  'classic-dark': "soundPack.classic-dark",
  'meadow-light': "soundPack.meadow-light",
  'sakura-blossom': "soundPack.sakura-blossom",
  'royal-crimson': "soundPack.royal-crimson",
};

export const VISUAL_THEME_MUSIC: Record<VisualThemeId, { label: MessageKey; musicPath: string }> = {
  'classic-dark': {
    label: "visualTheme.classic-dark.label",
    musicPath: 'audio/music/classic-dark.wav',
  },
  'meadow-light': {
    label: "visualTheme.meadow-light.label",
    musicPath: 'audio/music/meadow-light.wav',
  },
  'sakura-blossom': {
    label: "visualTheme.sakura-blossom.label",
    musicPath: 'audio/music/sakura-blossom.wav',
  },
  'royal-crimson': {
    label: "visualTheme.royal-crimson.label",
    musicPath: 'audio/music/royal-crimson.wav',
  },
};

export function isSoundPackId(value: unknown): value is SoundPackId {
  return typeof value === 'string' && (SOUND_PACK_IDS as readonly string[]).includes(value);
}
