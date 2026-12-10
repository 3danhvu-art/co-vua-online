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
  it('khai báo đủ 6 gói âm thanh và 13 sự kiện SFX chuẩn', () => {
    expect(SOUND_PACK_IDS).toEqual([
      'chess-default',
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
});
