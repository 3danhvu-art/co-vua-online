import { describe, expect, it } from 'vitest';
import { approvedCardShotsA } from '../vfx/approvedCardsA';
import { fogTimeline } from './ApprovedCardFog';
import { MIST_H, MIST_W, paintMist } from './approvedFogField';

describe('approved terrain at 25 fps', () => {
  it('has separate material endpoints, no instant rock or illegal shift of a pit', () => {
    expect(Object.keys(approvedCardShotsA)).toHaveLength(19);
    for (const kind of ['wall', 'carpet', 'chill', 'quake', 'collapse']) {
      expect(approvedCardShotsA['card.breakTile.' + kind].frames).toBe(19);
      expect(approvedCardShotsA['card.shorten.expire.' + kind].frames).toBe(23);
      if (kind !== 'collapse') {
        expect(approvedCardShotsA['card.shiftTile.source.' + kind].frames).toBe(9);
        expect(approvedCardShotsA['card.shiftTile.target.' + kind].frames).toBe(24);
      }
    }
    expect(approvedCardShotsA['card.shorten'].frames).toBe(18);
    for (const shot of Object.values(approvedCardShotsA)) {
      expect(shot.fps).toBe(25);
      expect(shot.still).toBeLessThan(shot.frames);
    }
  });
});

describe('Sương Mù V5 timing and continuity', () => {
  it('only enters for a new cast, not during an extension, reload, undo or settings change', () => {
    const first = fogTimeline(null, 'w', 1, 3, 1000, 190, false);
    expect(first.start).toBe(1190);
    expect(fogTimeline(first, 'w', 1, 3, 1200, 0, false)).toEqual(first);
    const later = fogTimeline(first, 'w', 3, 3, 4000, 0, false);
    expect(later.changed).toBe(4000);
    for (const phase of [
      fogTimeline(later, 'w', 1, 4, 6000, 190, false),
      fogTimeline(later, 'w', 1, undefined, 6000, 0, false),
      fogTimeline(null, 'w', 3, undefined, 6000, 0, false),
      fogTimeline(null, 'w', 1, 3, 6000, 190, true),
    ]) expect(6000 - phase.start).toBeGreaterThanOrEqual(41 * 40);
    const expired = fogTimeline(later, 'w', 6, 3, 6000, 0, false);
    expect(expired.changed).toBe(6000);
    expect(fogTimeline(expired, 'w', 1, 7, 7000, 190, false).start).toBe(7190);
  });

  it('rises from the home edge, has a soft fringe at the midline and recedes to zero', () => {
    const pixels = new Uint8ClampedArray(MIST_H * MIST_W * 4);
    const row = (y: number) => {
      let sum = 0;
      for (let x = 0; x < MIST_W; ++x) sum += pixels[(y * MIST_W + x) * 4 + 3];
      return sum / MIST_W;
    };
    paintMist(pixels, 10, 1, 10, 10);
    expect(row(10)).toBeGreaterThan(row(70) + 90);
    paintMist(pixels, 41, 1, 41, 41);
    expect(row(80)).toBeGreaterThan(20);
    expect(Math.abs(row(79) - row(80))).toBeLessThan(30);
    expect(row(95)).toBeLessThan(5);
    paintMist(pixels, 41, 4, 19, 41);
    expect(row(60)).toBeLessThan(1);
    expect(row(20)).toBeGreaterThan(100);
    paintMist(pixels, 41, 6, 16, 41);
    expect(pixels.some((a, i) => i % 4 === 3 && a !== 0)).toBe(false);
  });
});
