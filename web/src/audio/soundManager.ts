import { skinSounds } from './skinSfx';
import { isSoundPackId, ONLINE_SFX_NAMES, SFX_NAMES, WEIRD_SFX_NAMES, type SfxName, type SoundPackId, type WeirdSfxName } from './themes';

import { browserStorageKey } from '../beta/storageScope';

export const AUDIO_SETTINGS_KEY = browserStorageKey('co-vua:audio-settings');
const DEDUP_WINDOW_MS = 35;
const DEFAULT_FETCH_TIMEOUT_MS = 4000;
const DEFAULT_RESUME_CUTOFF_MS = 250;
const PRELOAD_CONCURRENCY = 4;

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
  readonly error?: unknown;
  readonly networkState?: number;
  readonly readyState?: number;
  addEventListener?: (type: string, listener: () => void, options?: { once?: boolean }) => void;
  play: () => Promise<void> | void;
}

export interface AudioBufferLike {
  readonly duration?: number;
}

export interface AudioContextLike {
  readonly state: string;
  readonly destination: unknown;
  readonly currentTime?: number;
  resume: () => Promise<void>;
  decodeAudioData: (audioData: ArrayBuffer) => Promise<AudioBufferLike>;
  createGain: () => {
    gain: { value: number };
    connect: (destination: unknown) => unknown;
  };
  createBufferSource: () => {
    buffer: AudioBufferLike | null;
    connect: (destination: unknown) => unknown;
    start: (when?: number) => void;
    stop?: () => void;
    onended: (() => void) | null;
    disconnect?: () => void;
  };
  close?: () => Promise<void>;
}

export type AudioFactory = (url: string) => AudioLike | null;

type ManagerOptions = {
  storage?: Storage | null;
  createAudio?: AudioFactory;
  createAudioContext?: () => AudioContextLike | null;
  fetchBuffer?: (url: string, signal: AbortSignal) => Promise<ArrayBuffer>;
  baseUrl?: string;
  now?: () => number;
  fetchTimeoutMs?: number;
  resumeCutoffMs?: number;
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

function isJsdomEnv(): boolean {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
}

function defaultAudioFactory(): AudioFactory {
  return (url: string) => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined' || isJsdomEnv()) {
      return null;
    }
    const audio = new Audio(url);
    audio.preload = 'auto';
    return audio;
  };
}

function defaultAudioContextFactory(): () => AudioContextLike | null {
  return () => {
    if (typeof window === 'undefined' || isJsdomEnv()) return null;
    const win = window as unknown as {
      AudioContext?: new () => AudioContextLike;
      webkitAudioContext?: new () => AudioContextLike;
    };
    const Ctor = win.AudioContext ?? win.webkitAudioContext;
    if (!Ctor) return null;
    try {
      return new Ctor();
    } catch {
      return null;
    }
  };
}

function defaultFetchBuffer(url: string, signal: AbortSignal): Promise<ArrayBuffer> {
  if (typeof fetch !== 'function') {
    return Promise.reject(new Error('fetch unavailable'));
  }
  return fetch(url, { signal, cache: 'default' }).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.arrayBuffer();
  });
}

function isFallbackHealthy(audio: AudioLike): boolean {
  if (audio.error != null) return false;
  // HTMLMediaElement.NETWORK_NO_SOURCE === 3
  if (audio.networkState === 3) return false;
  return true;
}

export function sfxUrl(
  name: SfxName,
  pack: SoundPackId = DEFAULT_AUDIO_SETTINGS.soundPack,
  baseUrl = import.meta.env.BASE_URL ?? '/',
): string {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const folder = name.startsWith('skin-') ? 'skins' : name.startsWith('weird-') ? 'weird' : name.startsWith('online-') ? 'online' : pack;
  return `${normalizedBase}audio/sfx/${folder}/${name}.wav`;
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
  // Nếu caller truyền createAudio giả lập riêng trong test mà không truyền createAudioContext, tắt Web Audio mặc định để test fallback gọn.
  const createAudioContext =
    options.createAudioContext ?? (options.createAudio ? () => null : defaultAudioContextFactory());
  const fetchBuffer = options.fetchBuffer ?? defaultFetchBuffer;
  const now = options.now ?? (() => Date.now());
  const fetchTimeoutMs = options.fetchTimeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS;
  const resumeCutoffMs = options.resumeCutoffMs ?? DEFAULT_RESUME_CUTOFF_MS;

  const bufferCache = new Map<string, AudioBufferLike>();
  const inFlight = new Map<string, Promise<AudioBufferLike | null>>();
  const preloadedPacks = new Map<SoundPackId, number>();
  const fallbackCache = new Map<string, AudioLike>();
  const lastPlayed = new Map<SfxName, number>();

  let settings = loadAudioSettings(storage);
  let audioCtx: AudioContextLike | null = null;
  let webAudioDisabled = false;

  function ensureContext(): AudioContextLike | null {
    if (webAudioDisabled) return null;
    if (audioCtx && audioCtx.state !== 'closed') return audioCtx;
    audioCtx = createAudioContext();
    if (!audioCtx) {
      webAudioDisabled = true;
      return null;
    }
    return audioCtx;
  }

  function loadBuffer(name: SfxName, pack: SoundPackId): Promise<AudioBufferLike | null> {
    const key = sfxUrl(name, pack, options.baseUrl);
    const cached = bufferCache.get(key);
    if (cached) return Promise.resolve(cached);

    const existing = inFlight.get(key);
    if (existing) return existing;

    const ctx = ensureContext();
    if (!ctx) return Promise.resolve(null);

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer =
      controller && typeof setTimeout === 'function'
        ? setTimeout(() => controller.abort(), fetchTimeoutMs)
        : null;

    const task = fetchBuffer(key, controller ? controller.signal : ({} as AbortSignal))
      .then((ab) => {
        const activeCtx = ensureContext();
        if (!activeCtx) return null;
        // slice(0) tránh lỗi detached ArrayBuffer ở một số trình duyệt.
        return activeCtx.decodeAudioData(ab.slice(0));
      })
      .then((decoded) => {
        if (decoded) bufferCache.set(key, decoded);
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        if (timer !== null && typeof clearTimeout === 'function') clearTimeout(timer);
        // Luôn xóa inFlight kể cả khi lỗi/timeout để lần sau tự động tải lại thay vì kẹt vĩnh viễn.
        inFlight.delete(key);
      });

    inFlight.set(key, task);
    return task;
  }

  async function preloadPack(pack: SoundPackId = settings.soundPack): Promise<void> {
    const targetPack = normalizeSoundPack(pack);
    if (!ensureContext()) return;
    const prevAttempt = preloadedPacks.get(targetPack);
    if (prevAttempt !== undefined) {
      const missing = SFX_NAMES.filter((name) => !bufferCache.has(sfxUrl(name, targetPack, options.baseUrl)));
      if (missing.length === 0) return;
      // Chỉ thử nạp lại toàn gói khi đã qua 3s kể từ lần thử trước để tránh spam mạng khi ngoại tuyến.
      if (now() - prevAttempt < 3000) return;
      preloadedPacks.set(targetPack, now());
      await Promise.all(missing.map((name) => loadBuffer(name, targetPack)));
      return;
    }
    preloadedPacks.set(targetPack, now());
    for (let i = 0; i < SFX_NAMES.length; i += PRELOAD_CONCURRENCY) {
      const batch = SFX_NAMES.slice(i, i + PRELOAD_CONCURRENCY);
      await Promise.all(batch.map((name) => loadBuffer(name, targetPack)));
    }
  }

  async function preloadSkinSfx(id: string): Promise<void> {
    if (!settings.sfxEnabled) return;
    const names = skinSounds(id);
    for (let i = 0; i < names.length; i += PRELOAD_CONCURRENCY) {
      await Promise.all(names.slice(i, i + PRELOAD_CONCURRENCY).map(name => loadBuffer(name, settings.soundPack)));
    }
  }

  async function preloadOnlineSfx(): Promise<void> {
    if (!settings.sfxEnabled) return;
    await Promise.all(ONLINE_SFX_NAMES.map((name) => loadBuffer(name, settings.soundPack)));
  }

  async function preloadWeirdSfx(): Promise<void> {
    if (!settings.sfxEnabled || !ensureContext()) return;
    for (let i = 0; i < WEIRD_SFX_NAMES.length; i += PRELOAD_CONCURRENCY) {
      const batch = WEIRD_SFX_NAMES.slice(i, i + PRELOAD_CONCURRENCY);
      await Promise.all(batch.map((name) => loadBuffer(name, settings.soundPack)));
    }
  }

  function unlock(): void {
    const ctx = ensureContext();
    if (ctx && ctx.state !== 'running') {
      ctx.resume().catch(() => {});
    }
    if (settings.sfxEnabled) {
      void preloadPack(settings.soundPack);
    }
  }

  function playDecodedBuffer(ctx: AudioContextLike, buffer: AudioBufferLike, volume: number, when = 0): (() => void) | null {
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        try {
          source.disconnect?.();
          (gain as { disconnect?: () => void }).disconnect?.();
        } catch {
          // ignore
        }
      };
      source.start(when);
      return () => {
        try {
          source.stop?.();
        } catch {
          // The source already ended.
        }
      };
    } catch {
      return null;
    }
  }

  /** Queue a decoded Weird cue on the audio clock so canvas work cannot delay its start. */
  function scheduleWeirdSfx(name: WeirdSfxName, delayMs: number): () => void {
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return () => {};
    const ctx = ensureContext();
    const key = sfxUrl(name, settings.soundPack, options.baseUrl);
    const buffer = bufferCache.get(key);
    if (buffer && ctx?.state === 'running' && ctx.currentTime !== undefined) {
      const stop = playDecodedBuffer(ctx, buffer, settings.sfxVolume, ctx.currentTime + delayMs / 1000);
      if (stop) return stop;
    }
    const timer = setTimeout(() => playSfx(name), delayMs);
    return () => clearTimeout(timer);
  }

  function playViaFallback(name: SfxName, pack: SoundPackId): boolean {
    const key = sfxUrl(name, pack, options.baseUrl);
    let audio = fallbackCache.get(key) ?? null;
    if (audio && !isFallbackHealthy(audio)) {
      fallbackCache.delete(key);
      audio = null;
    }
    if (!audio) {
      audio = createAudio(key);
      if (!audio) return false;
      fallbackCache.set(key, audio);
      const evict = () => {
        if (fallbackCache.get(key) === audio) fallbackCache.delete(key);
      };
      audio.addEventListener?.('error', evict, { once: true });
      audio.addEventListener?.('abort', evict, { once: true });
      audio.addEventListener?.('stalled', evict, { once: true });
    }

    try {
      audio.volume = settings.sfxVolume;
      if (typeof audio.readyState !== 'number' || audio.readyState >= 1) {
        audio.currentTime = 0;
      }
      const result = audio.play();
      if (result && typeof result.catch === 'function') {
        result.catch((err: unknown) => {
          const errName = (err as { name?: string } | null)?.name;
          // Lỗi do hỏng nguồn/hủy tải khi lag: xóa cache để lần sau tự động tải lại.
          if ((errName === 'NotSupportedError' || errName === 'AbortError') && fallbackCache.get(key) === audio) {
            fallbackCache.delete(key);
          }
        });
      }
      return true;
    } catch {
      fallbackCache.delete(key);
      return false;
    }
  }

  function getSettings(): AudioSettings {
    return { ...settings };
  }

  function updateSettings(patch: Partial<AudioSettings>): AudioSettings {
    settings = saveAudioSettings({ ...settings, ...patch }, storage);
    if (settings.sfxEnabled) void preloadPack(settings.soundPack);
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
    const key = sfxUrl(name, pack, options.baseUrl);
    const ctx = ensureContext();

    if (ctx) {
      // Nền: bảo đảm gói hiện tại đang được nạp sẵn vào RAM.
      void preloadPack(pack);
      const buffer = bufferCache.get(key);
      if (buffer) {
        if (ctx.state === 'running') {
          if (playDecodedBuffer(ctx, buffer, settings.sfxVolume)) return true;
        } else {
          const requestedAt = now();
          ctx
            .resume()
            .then(() => {
              // Bỏ qua nếu trình duyệt/CPU treo quá lâu trước khi mở lại AudioContext (tránh dội âm thanh trễ).
              if (now() - requestedAt <= resumeCutoffMs && audioCtx?.state === 'running') {
                playDecodedBuffer(audioCtx, buffer, settings.sfxVolume);
              }
            })
            .catch(() => {});
          return true;
        }
      } else {
        void loadBuffer(name, pack);
      }
    }

    return playViaFallback(name, pack);
  }

  function clearCache() {
    bufferCache.clear();
    inFlight.clear();
    preloadedPacks.clear();
    fallbackCache.clear();
    lastPlayed.clear();
  }

  return {
    getSettings,
    updateSettings,
    reloadSettings,
    preloadPack,
    preloadSkinSfx,
    preloadOnlineSfx,
    preloadWeirdSfx,
    scheduleWeirdSfx,
    unlock,
    playSfx,
    clearCache,
  };
}

export type SoundManager = ReturnType<typeof createSoundManager>;

export const soundManager: SoundManager = createSoundManager();

export function playSfx(name: SfxName, packOverride?: SoundPackId): boolean {
  return soundManager.playSfx(name, packOverride);
}

/** Phát âm thanh điều khiển UI toàn cục và mở khóa AudioContext sớm. */
export function installUiClickSfx(
  doc: Document | null = typeof document !== 'undefined' ? document : null,
  manager: Pick<SoundManager, 'playSfx'> & Partial<Pick<SoundManager, 'unlock' | 'preloadPack'>> = soundManager,
): () => void {
  if (!doc) return () => {};

  // Tự động tải trước gói SFX mặc định (chỉ chạy trong trình duyệt có Web Audio; an toàn trong JSDOM).
  void manager.preloadPack?.();

  const onUnlock = () => {
    manager.unlock?.();
  };

  function playControl(target: EventTarget | null, selector: string): void {
    if (!(target instanceof Element)) return;
    if (target.closest('[data-sfx], [data-square], [data-sq]')) return;
    if (target.closest('.board, .wcb, .wcb-frame') && !target.closest('dialog')) return;
    const control = target.closest(selector);
    if (!control) return;
    if (control.matches(':disabled') || control.getAttribute('aria-disabled') === 'true') return;
    manager.playSfx('ui-click');
  }

  const onClick = (event: Event) => {
    manager.unlock?.();
    playControl(event.target, 'button, [role="button"], [role="tab"], [role="switch"]:not(input), a[href], summary');
  };

  const onChange = (event: Event) => {
    playControl(event.target, 'select, input[type="radio"], input[type="checkbox"]');
  };

  doc.addEventListener('pointerdown', onUnlock, { capture: true, passive: true });
  doc.addEventListener('keydown', onUnlock, { capture: true, passive: true });
  doc.addEventListener('click', onClick, { capture: true });
  doc.addEventListener('change', onChange, { capture: true });
  return () => {
    doc.removeEventListener('pointerdown', onUnlock, { capture: true });
    doc.removeEventListener('keydown', onUnlock, { capture: true });
    doc.removeEventListener('click', onClick, { capture: true });
    doc.removeEventListener('change', onChange, { capture: true });
  };
}
