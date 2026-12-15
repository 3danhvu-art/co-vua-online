import { describe, expect, it, vi } from 'vitest';
import {
  AUDIO_SETTINGS_KEY,
  createSoundManager,
  DEFAULT_AUDIO_SETTINGS,
  loadAudioSettings,
  saveAudioSettings,
  sfxUrl,
} from './soundManager';
import { SFX_NAMES, SOUND_PACK_IDS } from './themes';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      data.delete(key);
    },
    setItem: (key, value) => {
      data.set(key, String(value));
    },
  };
}

describe('Audio themes constants', () => {
  it('khai báo đủ 7 gói âm thanh và 13 sự kiện SFX chuẩn', () => {
    expect(SOUND_PACK_IDS).toEqual([
      'chess-default',
      'chess-electronic',
      'pixel-default',
      'classic-dark',
      'meadow-light',
      'sakura-blossom',
      'royal-crimson',
    ]);
    expect(SFX_NAMES).toHaveLength(13);
  });
});

describe('AudioSettings & SoundManager', () => {
  it('dùng chess-default và tắt vfx làm mặc định', () => {
    expect(DEFAULT_AUDIO_SETTINGS.soundPack).toBe('chess-default');
    expect(DEFAULT_AUDIO_SETTINGS.sfxEnabled).toBe(true);
    expect(DEFAULT_AUDIO_SETTINGS.vfxEnabled).toBe(false);
    expect(loadAudioSettings(memoryStorage())).toEqual(DEFAULT_AUDIO_SETTINGS);
  });

  it('ánh xạ tương thích ngược soundPack="default" về "chess-default" và giữ mọi SoundPackId hợp lệ', () => {
    const legacy = memoryStorage({
      [AUDIO_SETTINGS_KEY]: JSON.stringify({ soundPack: 'default', sfxVolume: 1.5 }),
    });
    expect(loadAudioSettings(legacy)).toEqual({
      ...DEFAULT_AUDIO_SETTINGS,
      soundPack: 'chess-default',
      sfxVolume: 1,
    });

    for (const pack of SOUND_PACK_IDS) {
      const s = memoryStorage();
      saveAudioSettings({ ...DEFAULT_AUDIO_SETTINGS, soundPack: pack }, s);
      expect(loadAudioSettings(s).soundPack).toBe(pack);
    }

    const corrupted = memoryStorage({ [AUDIO_SETTINGS_KEY]: '{invalid-json' });
    expect(loadAudioSettings(corrupted)).toEqual(DEFAULT_AUDIO_SETTINGS);
  });

  it('tạo đúng đường dẫn sfxUrl theo từng gói âm thanh', () => {
    expect(sfxUrl('move', 'chess-default', '/')).toBe('/audio/sfx/chess-default/move.wav');
    expect(sfxUrl('check', 'pixel-default', '/co-vua')).toBe('/co-vua/audio/sfx/pixel-default/check.wav');
    expect(sfxUrl('game-win', 'sakura-blossom', '/app/')).toBe('/app/audio/sfx/sakura-blossom/game-win.wav');
    for (const pack of ['chess-default', 'chess-electronic'] as const) {
      expect(sfxUrl('online-reconnected', pack, '/app/')).toBe('/app/audio/sfx/online/online-reconnected.wav');
      expect(sfxUrl('weird-shield', pack, '/app/')).toBe('/app/audio/sfx/weird/weird-shield.wav');
    }
  });

  it('schedules a preloaded Weird cue against the audio clock and can cancel it', async () => {
    const start = vi.fn();
    const stop = vi.fn();
    const gain = { value: 1 };
    const mgr = createSoundManager({
      storage: memoryStorage(),
      fetchBuffer: async () => new ArrayBuffer(8),
      createAudioContext: () => ({
        state: 'running',
        currentTime: 4,
        destination: {},
        resume: async () => {},
        decodeAudioData: async () => ({ duration: 1.04 }),
        createGain: () => ({ gain, connect: () => {} }),
        createBufferSource: () => ({ buffer: null, connect: () => {}, start, stop, onended: null }),
      }),
    });

    await mgr.preloadWeirdSfx();
    mgr.updateSettings({ sfxVolume: 0.4 });
    const cancel = mgr.scheduleWeirdSfx('weird-shield', 120);
    expect(start).toHaveBeenCalledWith(4.12);
    expect(gain.value).toBe(0.4);
    cancel();
    expect(stop).toHaveBeenCalledOnce();
    mgr.updateSettings({ sfxEnabled: false });
    mgr.scheduleWeirdSfx('weird-shield', 120);
    expect(start).toHaveBeenCalledOnce();
  });

  it('phát âm thanh qua factory, cache theo gói+tên, chống spam lặp nhanh và bắt lỗi play() bị chặn', () => {
    let clock = 1000;
    const playSpy = vi.fn(() => Promise.reject(new Error('Autoplay blocked')));
    const createAudio = vi.fn((url: string) => ({
      url,
      volume: 1,
      currentTime: 5,
      play: playSpy,
    }));

    const mgr = createSoundManager({
      storage: memoryStorage(),
      createAudio,
      baseUrl: '/',
      now: () => clock,
    });

    expect(mgr.playSfx('move')).toBe(true);
    expect(createAudio).toHaveBeenCalledTimes(1);
    expect(createAudio).toHaveBeenCalledWith('/audio/sfx/chess-default/move.wav');
    expect(playSpy).toHaveBeenCalledTimes(1);

    // Gọi lại quá sát nhau (< 35ms) cho cùng SFX thì bỏ qua.
    clock += 10;
    expect(mgr.playSfx('move')).toBe(false);
    expect(playSpy).toHaveBeenCalledTimes(1);

    // Sau 40ms dùng lại instance đã cache, không tạo Audio mới.
    clock += 40;
    expect(mgr.playSfx('move')).toBe(true);
    expect(createAudio).toHaveBeenCalledTimes(1);
    expect(playSpy).toHaveBeenCalledTimes(2);

    // Đổi gói sang pixel-default thì tải URL gói mới.
    mgr.updateSettings({ soundPack: 'pixel-default', sfxVolume: 0.4 });
    clock += 50;
    expect(mgr.playSfx('move')).toBe(true);
    expect(createAudio).toHaveBeenLastCalledWith('/audio/sfx/pixel-default/move.wav');
    expect(playSpy).toHaveBeenCalledTimes(3);

    // Tắt SFX thì không phát.
    mgr.updateSettings({ sfxEnabled: false });
    clock += 50;
    expect(mgr.playSfx('capture')).toBe(false);
    expect(playSpy).toHaveBeenCalledTimes(3);
  });

  it('tự động giải phóng và tải lại khi fallback AudioLike bị lỗi mạng hoặc đơ (networkState=3 / NotSupportedError)', async () => {
    let clock = 1000;
    const broken = {
      volume: 1,
      currentTime: 0,
      error: null as unknown,
      networkState: 1,
      play: vi.fn(() => Promise.reject(Object.assign(new Error('bad source'), { name: 'NotSupportedError' }))),
    };
    const healthy = {
      volume: 1,
      currentTime: 0,
      error: null as unknown,
      networkState: 1,
      play: vi.fn(() => Promise.resolve()),
    };
    const createAudio = vi
      .fn()
      .mockReturnValueOnce(broken)
      .mockReturnValueOnce(healthy);

    const mgr = createSoundManager({
      storage: memoryStorage(),
      createAudio,
      baseUrl: '/',
      now: () => clock,
    });

    expect(mgr.playSfx('capture')).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(createAudio).toHaveBeenCalledTimes(1);

    // Lần gọi tiếp theo tạo mới AudioLike thay vì dùng lại instance hỏng.
    clock += 50;
    expect(mgr.playSfx('capture')).toBe(true);
    expect(createAudio).toHaveBeenCalledTimes(2);
    expect(healthy.play).toHaveBeenCalledTimes(1);

    // Nếu instance hiện tại chuyển sang networkState = 3 (NETWORK_NO_SOURCE), cũng tự tạo mới.
    healthy.networkState = 3;
    const recovered = { volume: 1, currentTime: 0, networkState: 1, play: vi.fn(() => Promise.resolve()) };
    createAudio.mockReturnValueOnce(recovered);
    clock += 50;
    expect(mgr.playSfx('capture')).toBe(true);
    expect(createAudio).toHaveBeenCalledTimes(3);
    expect(recovered.play).toHaveBeenCalledTimes(1);
  });

  it('nạp trước gói SFX bằng Web Audio và tự tải lại bình thường sau khi fetch bị lag/lỗi', async () => {
    let clock = 2000;
    const starts: number[] = [];
    let state: string = 'running';
    let failCheckOnce = true;

    const createAudioContext = () => ({
      get state() {
        return state;
      },
      destination: {},
      resume: vi.fn(async () => {
        state = 'running';
      }),
      decodeAudioData: vi.fn(async () => ({ duration: 0.1 })),
      createGain: () => ({ gain: { value: 1 }, connect: vi.fn() }),
      createBufferSource: () => ({
        buffer: null,
        connect: vi.fn(),
        start: vi.fn((when = 0) => starts.push(when)),
        onended: null,
        disconnect: vi.fn(),
      }),
    });

    const fetchedUrls: string[] = [];
    const fetchBuffer = vi.fn(async (url: string) => {
      fetchedUrls.push(url);
      if (url.endsWith('/check.wav') && failCheckOnce) {
        failCheckOnce = false;
        throw new Error('Network lag');
      }
      return new ArrayBuffer(16);
    });
    const fallbackSpy = vi.fn(() => ({ volume: 1, currentTime: 0, play: vi.fn(() => Promise.resolve()) }));

    const mgr = createSoundManager({
      storage: memoryStorage(),
      createAudioContext,
      fetchBuffer,
      createAudio: fallbackSpy,
      baseUrl: '/',
      now: () => clock,
    });

    await mgr.preloadPack('chess-default');
    expect(fetchedUrls).toHaveLength(13);

    // 'move.wav' đã decode xong -> phát thẳng bằng Web Audio (0 lần tạo HTMLAudioElement fallback).
    expect(mgr.playSfx('move')).toBe(true);
    expect(starts).toHaveLength(1);
    expect(fallbackSpy).not.toHaveBeenCalled();

    // 'check.wav' bị lỗi ở lần preload đầu -> kích hoạt playSfx('check') sẽ thử tải lại ngay và phục hồi buffer.
    clock += 50;
    expect(mgr.playSfx('check')).toBe(true);
    await new Promise((done) => setTimeout(done, 0));
    clock += 50;
    fallbackSpy.mockClear();
    expect(mgr.playSfx('check')).toBe(true);
    expect(starts).toHaveLength(2);
    expect(fallbackSpy).not.toHaveBeenCalled();

    // Nếu AudioContext bị treo > 250ms mới resume xong thì bỏ qua âm thanh cũ để không bị dội tiếng trễ.
    state = 'suspended';
    const slowMgr = createSoundManager({
      storage: memoryStorage(),
      createAudioContext: () => ({
        state: 'suspended',
        destination: {},
        resume: vi.fn(async () => {
          clock += 500;
        }),
        decodeAudioData: vi.fn(async () => ({ duration: 0.1 })),
        createGain: () => ({ gain: { value: 1 }, connect: vi.fn() }),
        createBufferSource: () => ({
          buffer: null,
          connect: vi.fn(),
          start: vi.fn((when = 0) => starts.push(when)),
          onended: null,
        }),
      }),
      fetchBuffer: vi.fn(async () => new ArrayBuffer(16)),
      baseUrl: '/',
      now: () => clock,
    });
    await slowMgr.preloadPack('chess-default');
    clock += 50;
    slowMgr.playSfx('move');
    await new Promise((done) => setTimeout(done, 0));
    expect(starts).toHaveLength(2);
  });
});
