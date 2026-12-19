import { describe, expect, it } from 'vitest';
import { classifyChessMoveSfx, outcomeSfx } from './chessSfx';
import { skinMoveSfx, skinSounds } from './skinSfx';
import { sfxUrl } from './soundManager';

describe('skin cues', () => {
  it.each([
    ['sakura-blossom', 7, 'sakura-move', 'sakura-move', 'sakura-capture', 'sakura-capture'],
    ['royal-crimson', 13, 'crimson-move', 'crimson-move', 'crimson-pawn-w', 'crimson-royal'],
    ['sun-moon-goddess', 16, 'sun-move', 'moon-move', 'sun-light', 'moon-capture'],
    ['horrorfic-chess', 14, 'horror-move-w', 'horror-move-b', 'horror-capture-w', 'horror-capture-b'],
    ['pet-board', 11, 'pet-move', 'pet-move', 'pet-capture', 'pet-capture'],
  ] as const)('%s uses the moving side and piece', (skinId, count, ...expected) => {
    const names = skinSounds(skinId);
    expect(names).toHaveLength(count);
    const line = ['e4', 'd5', 'exd5', 'Qxd5'];
    expected.forEach((cue, i) => {
      const name = classifyChessMoveSfx(line.slice(0, i + 1), { skinId });
      expect(name).toBe('skin-' + cue);
      expect(names).toContain(name);
      expect(sfxUrl(name!, 'chess-electronic', '/test')).toBe('/test/audio/sfx/skins/' + name + '.wav');
    });
  });

  it('follows the checking pet on a direct, discovered and double check', () => {
    const skinId = 'pet-board';
    expect(classifyChessMoveSfx(['e4', 'd5', 'Bb5+'], { skinId })).toBe('skin-pet-check-b');
    const fen = '4k3/8/8/8/8/8/4B3/4R2K w - - 0 1';
    expect(classifyChessMoveSfx(['Bd3+'], { skinId, fen })).toBe('skin-pet-check-r');
    expect(classifyChessMoveSfx(['Bb5+'], { skinId, fen })).toBe('skin-pet-check-b');
    expect(skinMoveSfx(skinId, 'b', 'check')).toBe('check');
  });

  it('keeps game results above check and falls back on unknown skins', () => {
    expect(classifyChessMoveSfx(['e4', 'd5', 'Bb5+'], { skinId: 'sakura-blossom' })).toBe('skin-sakura-check');
    expect(classifyChessMoveSfx(['f3', 'e5', 'g4', 'Qh4#'], { skinId: 'pet-board', perspectiveColor: 'w' })).toBe('skin-pet-lose');
    expect(classifyChessMoveSfx(['e4'], { skinId: 'missing' })).toBe('move');
    expect(skinSounds('default')).toEqual([]);
  });
});

describe('skin promotion and ending cues', () => {
  it.each([
    ['sakura-blossom', 'sakura', 'sakura'],
    ['pet-board', 'pet', 'pet'],
    ['royal-crimson', 'crimson', 'crimson'],
    ['horrorfic-chess', 'white', 'black'],
    ['sun-moon-goddess', 'sun', 'moon'],
  ])('%s selects promotion by mover and outcome by listener', (skinId, white, black) => {
    expect(classifyChessMoveSfx(['e8=Q+'], { skinId, fen: '7k/4P3/8/8/8/8/8/K7 w - - 0 1' })).toBe('skin-' + white + '-promote');
    expect(classifyChessMoveSfx(['e1=Q+'], { skinId, fen: 'k7/8/8/8/8/8/4p3/7K b - - 0 1' })).toBe('skin-' + black + '-promote');
    for (const color of ['w', 'b'] as const) {
      const voice = color === 'w' ? white : black;
      expect(outcomeSfx(color, color, skinId)).toBe('skin-' + voice + '-win');
      expect(outcomeSfx(color === 'w' ? 'b' : 'w', color, skinId)).toBe('skin-' + voice + '-lose');
      expect(outcomeSfx(null, color, skinId)).toBe('skin-' + voice + '-draw');
    }
    expect(outcomeSfx('b', undefined, skinId)).toBe('skin-' + black + '-win');
  });
});
