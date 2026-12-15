import type { SkinSfxName } from './skinSfx';
import type { MessageKey } from '../i18n/messages/vi';
export type VisualThemeId = 'classic-dark' | 'meadow-light' | 'sakura-blossom' | 'royal-crimson';
export type SoundPackId = 'chess-default' | 'chess-electronic' | 'pixel-default' | VisualThemeId;

export const ONLINE_SFX_NAMES = [
  'online-game-canceled',
  'online-draw-offered',
  'online-disconnected',
  'online-reconnected',
] as const;

export const WEIRD_SFX_NAMES = [
  'weird-shield', 'weird-break', 'weird-jump', 'weird-quick', 'weird-boom', 'weird-confident',
  'weird-zombie', 'weird-castle', 'weird-struggle', 'weird-fear', 'weird-bash',
  'weird-wall', 'weird-chill', 'weird-carpet', 'weird-rock', 'weird-quake', 'weird-collapse',
  'weird-burned', 'weird-fell', 'weird-pass-extra', 'weird-pass-stunned',
] as const;

export type WeirdSfxName = typeof WEIRD_SFX_NAMES[number];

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
  | 'ui-click'
  | typeof ONLINE_SFX_NAMES[number]
  | SkinSfxName
  | WeirdSfxName;

export const SOUND_PACK_IDS: readonly SoundPackId[] = [
  'chess-default',
  'chess-electronic',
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
  'chess-electronic': "soundPack.chess-electronic",
  'pixel-default': "soundPack.pixel-default",
  'classic-dark': "soundPack.classic-dark",
  'meadow-light': "soundPack.meadow-light",
  'sakura-blossom': "soundPack.sakura-blossom",
  'royal-crimson': "soundPack.royal-crimson",
};

// Enable only after all four tracks are included in public/audio/music.
export const MUSIC_ASSETS_AVAILABLE = false;

export const VISUAL_THEME_MUSIC: Record<VisualThemeId, { label: MessageKey; musicPath: string | null }> = {
  'classic-dark': {
    label: "visualTheme.classic-dark.label",
    musicPath: MUSIC_ASSETS_AVAILABLE ? 'audio/music/classic-dark.ogg' : null,
  },
  'meadow-light': {
    label: "visualTheme.meadow-light.label",
    musicPath: MUSIC_ASSETS_AVAILABLE ? 'audio/music/meadow-light.ogg' : null,
  },
  'sakura-blossom': {
    label: "visualTheme.sakura-blossom.label",
    musicPath: MUSIC_ASSETS_AVAILABLE ? 'audio/music/sakura-blossom.ogg' : null,
  },
  'royal-crimson': {
    label: "visualTheme.royal-crimson.label",
    musicPath: MUSIC_ASSETS_AVAILABLE ? 'audio/music/royal-crimson.ogg' : null,
  },
};

export function isSoundPackId(value: unknown): value is SoundPackId {
  return typeof value === 'string' && (SOUND_PACK_IDS as readonly string[]).includes(value);
}
