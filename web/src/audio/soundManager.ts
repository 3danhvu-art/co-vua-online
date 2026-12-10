import { isSoundPackId, type SfxName, type SoundPackId } from './themes';

export const AUDIO_SETTINGS_KEY = 'co-vua:audio-settings';
const DEDUP_WINDOW_MS = 35;

export interface AudioSettings {
  soundPack: SoundPackId;
  sfxEnabled: boolean;
  sfxVolume: number;
  musicEnabled: boolean;
  musicVolume: number;
  vfxEnabled: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  soundPack: 'chess-default',
  sfxEnabled: true,
  sfxVolume: 0.85,
  musicEnabled: false,
  musicVolume: 0.35,
  vfxEnabled: false,
};

export interface AudioLike {
  volume: number;
  currentTime: number;
  preload?: string;
  play: () => Promise<void> | void;
}

export type AudioFactory = (url: string) => AudioLike | null;

type ManagerOptions = {
  storage?: Storage | null;
  createAudio?: AudioFactory;
  baseUrl?: string;
  now?: () => number;
};

function clamp01(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

function normalizeSoundPack(raw: unknown): SoundPackId {
  // Tương thích ngược nếu localStorage cũ đang lưu `soundPack: 'default'`.
  if (raw === 'default') return 'chess-default';
  return isSoundPackId(raw) ? raw : DEFAULT_AUDIO_SETTINGS.soundPack;
}

function safeBrowserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function defaultAudioFactory(): AudioFactory {
  return (url: string) => {
    const isJsdom = typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
    if (typeof window === 'undefined' || typeof Audio === 'undefined' || isJsdom) {
      return null;
    }
    const audio = new Audio(url);
    audio.preload = 'auto';
    return audio;
  };
}

export function sfxUrl(
  name: SfxName,
  pack: SoundPackId = DEFAULT_AUDIO_SETTINGS.soundPack,
  baseUrl = import.meta.env.BASE_URL ?? '/',
): string {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}audio/sfx/${pack}/${name}.wav`;
}

export function loadAudioSettings(storage: Storage | null = safeBrowserStorage()): AudioSettings {
  if (!storage) return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    const raw = storage.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Record<keyof AudioSettings, unknown>> | null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_AUDIO_SETTINGS };
    return {
      soundPack: normalizeSoundPack(parsed.soundPack),
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : DEFAULT_AUDIO_SETTINGS.sfxEnabled,
      sfxVolume: clamp01(parsed.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_AUDIO_SETTINGS.musicEnabled,
      musicVolume: clamp01(parsed.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
      vfxEnabled: typeof parsed.vfxEnabled === 'boolean' ? parsed.vfxEnabled : DEFAULT_AUDIO_SETTINGS.vfxEnabled,
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(
  settings: AudioSettings,
  storage: Storage | null = safeBrowserStorage(),
): AudioSettings {
  const normalized: AudioSettings = {
    soundPack: normalizeSoundPack(settings.soundPack),
    sfxEnabled: Boolean(settings.sfxEnabled),
    sfxVolume: clamp01(settings.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
    musicEnabled: Boolean(settings.musicEnabled),
    musicVolume: clamp01(settings.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
    vfxEnabled: Boolean(settings.vfxEnabled),
  };
  if (storage) {
    try {
      storage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(normalized));
    } catch {
      // Bộ nhớ cục bộ bị chặn: giữ cấu hình trong bộ nhớ phiên.
    }
  }
  return normalized;
}

export function createSoundManager(options: ManagerOptions = {}) {
  const storage = options.storage !== undefined ? options.storage : safeBrowserStorage();
  const createAudio = options.createAudio ?? defaultAudioFactory();
  const now = options.now ?? (() => Date.now());
  const cache = new Map<string, AudioLike>();
  const lastPlayed = new Map<SfxName, number>();

  let settings = loadAudioSettings(storage);

  function getSettings(): AudioSettings {
    return { ...settings };
  }

  function updateSettings(patch: Partial<AudioSettings>): AudioSettings {
    settings = saveAudioSettings({ ...settings, ...patch }, storage);
    return getSettings();
  }

  function reloadSettings(): AudioSettings {
    settings = loadAudioSettings(storage);
    return getSettings();
  }

  function playSfx(name: SfxName, packOverride?: SoundPackId): boolean {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return false;
    const t = now();
    const prev = lastPlayed.get(name);
    if (prev !== undefined && t - prev < DEDUP_WINDOW_MS) return false;
    lastPlayed.set(name, t);

    const pack = normalizeSoundPack(packOverride ?? settings.soundPack);
    const key = `${pack}:${name}`;
    let audio = cache.get(key) ?? null;
    if (!audio) {
      audio = createAudio(sfxUrl(name, pack, options.baseUrl));
      if (!audio) return false;
      cache.set(key, audio);
    }

    try {
      audio.volume = settings.sfxVolume;
      audio.currentTime = 0;
      const result = audio.play();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  function clearCache() {
    cache.clear();
    lastPlayed.clear();
  }

  return {
    getSettings,
    updateSettings,
    reloadSettings,
    playSfx,
    clearCache,
  };
}

export type SoundManager = ReturnType<typeof createSoundManager>;

export const soundManager: SoundManager = createSoundManager();

export function playSfx(name: SfxName, packOverride?: SoundPackId): boolean {
  return soundManager.playSfx(name, packOverride);
}

/** Gắn âm thanh click toàn cục cho nút UI (bỏ qua ô bàn cờ và nút có data-sfx="none"). */
export function installUiClickSfx(
  doc: Document | null = typeof document !== 'undefined' ? document : null,
  manager: Pick<SoundManager, 'playSfx'> = soundManager,
): () => void {
  if (!doc) return () => {};
  const onClick = (event: Event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest('[data-sfx], [data-square], [data-sq], .board, .wcb, .wcb-frame')) return;
    const control = target.closest('button, [role="button"], [role="tab"], [role="switch"], a.wc-btn');
    if (!control) return;
    if (control.matches(':disabled') || control.getAttribute('aria-disabled') === 'true') return;
    manager.playSfx('ui-click');
  };
  doc.addEventListener('click', onClick, { capture: true });
  return () => doc.removeEventListener('click', onClick, { capture: true });
}
