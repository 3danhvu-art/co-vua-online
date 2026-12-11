// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AMBIENT, ONE_SHOT } from './effects';
import { AMBIENT_NAMES, cellOf, ONE_SHOT_NAMES, playEffect, startAmbient } from './index';
import { ALLOWED } from './palette';
import { type Cell, CELL } from './pixels';

const board = { squareSize: 80, orientation: 'white' } as const;
const ALL = { ...ONE_SHOT, ...AMBIENT };
const cellsFor = (name: string): Cell[] => (name === 'ability.bash' ? [{ x: 160, y: 120 }, { x: 160, y: 80 }] : [{ x: 80, y: 200 }, { x: 240, y: 160 }]);

const SPRITE = {
  pixels: Array.from({ length: 20 }, (_, i) => ({ x: 12 + (i % 5), y: 10 + Math.floor(i / 5) * 6, color: '#123456', lum: i / 20 })),
};
type Call = [number, number, number, number, string];
function record(name: string, frame: number) {
  const under: Call[] = [];
  const over: Call[] = [];
  ALL[name].draw({ frame, cells: cellsFor(name), sprite: SPRITE, under: (...a) => under.push(a), over: (...a) => over.push(a) });
  return { under, over };
}

describe('pixel rules', () => {
  for (const [name, effect] of Object.entries(ALL)) {
    it(`${name}: integer coordinates, solid palette colours, every frame`, () => {
      for (let frame = 0; frame < effect.frames; frame++) {
        const { under, over } = record(name, frame);
        for (const [x, y, w, h, color] of [...under, ...over]) {
          expect([x, y, w, h].every(Number.isInteger)).toBe(true);
          expect(w).toBeGreaterThan(0);
          expect(h).toBeGreaterThan(0);
          expect(ALLOWED.has(color) || color === '#123456').toBe(true);
        }
      }
    });
    it(`${name}: valid still frame`, () => {
      expect(effect.still).toBeGreaterThanOrEqual(0);
      expect(effect.still).toBeLessThan(effect.frames);
    });
  }
  it('one-shots last at most 1.2 s at 12 fps', () => {
    for (const e of Object.values(ONE_SHOT)) {
      expect((e.frames * 1000) / e.fps).toBeLessThanOrEqual(1200);
      expect(e.fps).toBe(12);
    }
  });
  it('loops run at 8 fps', () => {
    for (const e of Object.values(AMBIENT)) expect(e.fps).toBe(8);
  });
  it('loops stay inside their own square, on both layers', () => {
    for (const [name, e] of Object.entries(AMBIENT)) {
      for (let frame = 0; frame < e.frames; frame++) {
        const { under, over } = record(name, frame);
        const cells = cellsFor(name);
        for (const [x, y, w, h] of [...under, ...over]) {
          const inOne = cells.some((c) => x >= c.x && y >= c.y && x + w <= c.x + CELL && y + h <= c.y + CELL);
          expect(inOne, `${name} frame ${frame} paints outside its square at ${x},${y}`).toBe(true);
        }
      }
    }
  });
  it('fire carpet: the square is under the piece; only small foot flames are over it', () => {
    for (let frame = 0; frame < AMBIENT['weather.carpet'].frames; frame++) {
      const { under, over } = record('weather.carpet', frame);
      expect(under.length).toBeGreaterThan(0);
      for (const [x, y, , h] of over) {
        const c = cellsFor('weather.carpet').find((k) => x >= k.x && x < k.x + CELL && y >= k.y && y < k.y + CELL)!;
        expect(y - c.y).toBeGreaterThanOrEqual(30);
        expect(y - c.y + h).toBeLessThanOrEqual(CELL);
      }
    }
  });
  it('fire rock starts at least three squares away from its target', () => {
    const { over } = record('weather.rock', 0);
    const minY = Math.min(...over.map(([, y]) => y));
    expect(cellsFor('weather.rock')[0].y + 20 - minY).toBeGreaterThanOrEqual(3 * CELL);
  });
});

describe('cellOf', () => {
  it('maps squares to pixels by orientation', () => {
    expect(cellOf('a8', 'white')).toEqual({ x: 0, y: 0 });
    expect(cellOf('h1', 'white')).toEqual({ x: 7 * CELL, y: 7 * CELL });
    expect(cellOf('a8', 'black')).toEqual({ x: 7 * CELL, y: 7 * CELL });
    expect(cellOf('z9', 'white')).toBeNull();
  });
});

function fakeCanvas() {
  const fill = vi.fn();
  const ctx = { fillRect: fill, clearRect: vi.fn(), imageSmoothingEnabled: true, fillStyle: '' };
  const canvas = document.createElement('canvas');
  canvas.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
  return { canvas, fill, ctx };
}

describe('stage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout'] });
    delete document.documentElement.dataset.motion;
    delete document.documentElement.dataset.moveEffects;
  });
  afterEach(() => vi.useRealTimers());

  it('unknown name: does not throw', async () => {
    const { canvas } = fakeCanvas();
    await expect(playEffect(canvas, 'nope', ['e4'], board)).resolves.toBeUndefined();
    expect(typeof startAmbient(canvas, 'nope', ['e4'], board)).toBe('function');
    expect(() => startAmbient(canvas, 'nope', ['e4'], board)()).not.toThrow();
  });

  it('invalid square: ignored', async () => {
    const { canvas, fill } = fakeCanvas();
    await expect(playEffect(canvas, 'ability.bash', ['xx'], board)).resolves.toBeUndefined();
    expect(fill).not.toHaveBeenCalled();
  });

  it('a one-shot finishes within 1.2 s and paints in whole-number pixel multiples', async () => {
    const { canvas, fill } = fakeCanvas();
    let done = false;
    void playEffect(canvas, 'weather.rock', ['c3'], board).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(1200);
    expect(done).toBe(true);
    expect(canvas.width).toBe(320 * 2);
    expect(fill.mock.calls.length).toBeGreaterThan(0);
    for (const call of fill.mock.calls) expect(call.every((n: number) => Number.isInteger(n) && n % 2 === 0)).toBe(true);
  });

  it('delayMs postpones painting', async () => {
    const { canvas, fill } = fakeCanvas();
    void playEffect(canvas, 'ability.bash', ['e5', 'e6'], board, { delayMs: 180 });
    await vi.advanceTimersByTimeAsync(100);
    expect(fill).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(fill).toHaveBeenCalled();
  });

  it('reduced motion: one still frame for 300 ms', async () => {
    document.documentElement.dataset.motion = 'reduce';
    const { canvas } = fakeCanvas();
    let done = false;
    void playEffect(canvas, 'death.burned', ['e4'], board).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(200);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(done).toBe(true);
  });

  it('move effects off: paints nothing', async () => {
    document.documentElement.dataset.moveEffects = 'off';
    const { canvas, fill } = fakeCanvas();
    await playEffect(canvas, 'ability.bash', ['e5', 'e6'], board);
    expect(fill).not.toHaveBeenCalled();
  });

  it('a loop and a one-shot share a canvas; stopping the loop clears it', async () => {
    const { canvas, fill, ctx } = fakeCanvas();
    const stop = startAmbient(canvas, 'weather.wall', ['d4', 'e5'], board);
    void playEffect(canvas, 'weather.rock', ['d4'], board);
    await vi.advanceTimersByTimeAsync(100);
    expect(fill).toHaveBeenCalled();
    stop();
    ctx.clearRect.mockClear();
    await vi.advanceTimersByTimeAsync(1500);
    expect(ctx.clearRect).toHaveBeenCalled();
  });

  it('two canvases: under-layer goes to the under canvas', async () => {
    const top = fakeCanvas();
    const bottom = fakeCanvas();
    void playEffect({ under: bottom.canvas, over: top.canvas }, 'weather.rock', ['d4'], board);
    await vi.advanceTimersByTimeAsync(700);
    expect(bottom.fill).toHaveBeenCalled();
    expect(top.fill).toHaveBeenCalled();
  });

  it('name lists match the effect tables', () => {
    expect([...ONE_SHOT_NAMES].sort()).toEqual(Object.keys(ONE_SHOT).sort());
    expect([...AMBIENT_NAMES].sort()).toEqual(Object.keys(AMBIENT).sort());
  });
});
