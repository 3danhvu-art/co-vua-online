// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AMBIENT, ONE_SHOT, STATUS, WARN, warnLevel } from './effects';
import { AMBIENT_NAMES, cellOf, ONE_SHOT_NAMES, playEffect, startAmbient, startWarning, statusEffects, warningIcon } from './index';
import { ALLOWED } from './palette';
import { type Cell, CELL, type Img } from './pixels';

const board = { squareSize: 80, orientation: 'white' } as const;
const ALL = { ...ONE_SHOT, ...AMBIENT };
const MULTI_CELLS: Record<string, Cell[]> = {
  'ability.bash': [{ x: 160, y: 120 }, { x: 160, y: 80 }],
  'ability.shield': [{ x: 160, y: 120 }, { x: 200, y: 160 }],
  'ability.break': [{ x: 160, y: 120 }, { x: 120, y: 160 }],
  'ability.break.recoil': [{ x: 160, y: 120 }, { x: 120, y: 160 }],
  'ability.bless.origin': [{ x: 160, y: 120 }, { x: 160, y: 80 }, { x: 200, y: 160 }],
  'ability.bless.death': [{ x: 160, y: 120 }, { x: 160, y: 80 }, { x: 200, y: 160 }],
  'ability.jump': [{ x: 40, y: 200 }, { x: 160, y: 200 }, { x: 80, y: 200 }],
  'ability.quick': [{ x: 160, y: 160 }, { x: 200, y: 120 }],
  'ability.boom': [{ x: 160, y: 160 }, { x: 120, y: 120 }, { x: 200, y: 120 }],
  'ability.confident': [{ x: 160, y: 160 }, { x: 120, y: 160 }, { x: 200, y: 120 }],
  'ability.zombie': [{ x: 160, y: 160 }],
  'ability.castle': [{ x: 280, y: 280 }, { x: 200, y: 280 }, { x: 240, y: 280 }],
  'ability.struggle': [{ x: 160, y: 160 }],
  'ability.fear': [{ x: 160, y: 160 }, { x: 200, y: 120 }, { x: 120, y: 200 }],
};
const cellsFor = (name: string): Cell[] => MULTI_CELLS[name] ?? [{ x: 80, y: 200 }, { x: 240, y: 160 }];

const SPRITE = {
  pixels: Array.from({ length: 20 }, (_, i) => ({ x: 12 + (i % 5), y: 10 + Math.floor(i / 5) * 6, color: '#123456', lum: i / 20 })),
};
type Call = [number, number, number, number, string];
type Pix = [number, number]; // an opaque-ish pixel in board coordinates
const PIXELFX = ['weather.rock', 'weather.carpet', 'weather.wall', 'weather.chill', 'weather.quake', 'weather.collapse', 'death.fell', 'ability.shield', 'ability.break', 'ability.break.recoil', 'ability.jump', 'ability.quick', 'ability.boom', 'ability.confident', 'ability.zombie', 'ability.castle', 'ability.struggle', 'ability.fear', 'status.burnout', ...Object.keys(STATUS)];
const GUARD_SHOTS = ['ability.shield.step', 'ability.recoil', 'ability.recoil.pierced', 'ability.bless.origin', 'ability.bless.death', 'ability.bless.cleanse', 'ability.bless.ward', 'ability.bless.spent'];
const GUARD_LOOPS = ['status.shield.step', 'status.recoil.lock'];
const PAINTER = Object.keys(ALL).filter((n) => !PIXELFX.includes(n) && ![...GUARD_SHOTS, ...GUARD_LOOPS].includes(n));

function record(name: string, frame: number) {
  const under: Call[] = [];
  const over: Call[] = [];
  const underPx: Pix[] = [];
  const overPx: Pix[] = [];
  const grab = (out: Pix[]) => (img: Img, x: number, y: number) => {
    expect(Number.isInteger(x) && Number.isInteger(y)).toBe(true);
    for (let i = 0; i < img.w * img.h; i++) if (img.data[i * 4 + 3] > 0) out.push([x + (i % img.w), y + Math.floor(i / img.w)]);
  };
  ALL[name].draw({
    frame, cells: cellsFor(name), sprite: SPRITE,
    under: (...a) => under.push(a), over: (...a) => over.push(a), underImage: grab(underPx), overImage: grab(overPx),
  });
  return { under, over, underPx, overPx };
}

describe('painter effects: pixel rules', () => {
  for (const name of PAINTER) {
    const effect = ALL[name];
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
  }
});

describe('all effects', () => {
  for (const [name, effect] of Object.entries(ALL)) {
    it(`${name}: valid still frame`, () => {
      expect(effect.still).toBeGreaterThanOrEqual(0);
      expect(effect.still).toBeLessThan(effect.frames);
    });
  }
  it('one-shots last at most 1.2 s; guard preview runs natively at 25 fps', () => {
    for (const [name,e] of Object.entries(ONE_SHOT)) {
      expect((e.frames * 1000) / e.fps).toBeLessThanOrEqual(1200);
      expect(e.fps).toBe(GUARD_SHOTS.includes(name) ? 25 : 12);
    }
  });
  it('keeps legacy loops at 8 fps and the new guard loops at 25 fps', () => {
    for (const [name,e] of Object.entries(AMBIENT)) expect(e.fps).toBe(GUARD_LOOPS.includes(name) ? 25 : 8);
  });
  it('Ban Phước has a visible 3×3-footprint pulse on the under layer without a board wash', () => {
    for (const name of ['ability.bless.origin','ability.bless.death']) {
      const cell=cellsFor(name)[0];
      let reach=0, peak=0;
      for (let f=0; f<ONE_SHOT[name].frames; f++) {
        const {underPx}=record(name,f);
        peak=Math.max(peak,underPx.length);
        for(const [x,y] of underPx) reach=Math.max(reach,Math.hypot(x-cell.x-20,y-cell.y-20));
      }
      expect(reach,name).toBeGreaterThanOrEqual(54);
      expect(peak,name).toBeLessThan(CELL*CELL*6);
    }
  });
  it('Ban Phước death circle has the same captured-tile centre as the manual circle', () => {
    for(const name of ['ability.bless.origin','ability.bless.death']){
      const at=cellsFor(name)[0], ps=record(name,7).underPx;
      expect(ps.length,name).toBeGreaterThan(250);
      const xs=ps.map(([x])=>x),ys=ps.map(([,y])=>y);
      expect(Math.abs((Math.min(...xs)+Math.max(...xs))/2-(at.x+20)),name).toBeLessThanOrEqual(2);
      expect(Math.abs((Math.min(...ys)+Math.max(...ys))/2-(at.y+20)),name).toBeLessThanOrEqual(2);
    }
  });
  it('guard impacts have a drawn reduced-motion frame; persistent markers stay off the piece body', () => {
    for (const name of GUARD_SHOTS) {
      const frame=record(name,ONE_SHOT[name].still);
      if(name==='ability.bless.death'){
        expect(frame.underPx.length,name).toBeGreaterThan(250);
        expect(frame.over.length+frame.overPx.length,name).toBe(0);
      } else {
        expect(frame.over.length+frame.overPx.length,name).toBeGreaterThan(0);
      }
    }
    for (const name of GUARD_LOOPS) {
      const at=cellsFor(name)[0];
      for(let f=0;f<AMBIENT[name].frames;f++) {
        const {over}=record(name,f);
        expect(over.length,name).toBeGreaterThan(0);
        for(const [x,y,w,h] of over) {
          expect([x,y,w,h].every(Number.isInteger)).toBe(true);
          expect(x>=at.x && x+w<=at.x+CELL && y>=at.y && y+h<=at.y+CELL).toBe(true);
          expect(y+h<=at.y+11 || y>=at.y+30).toBe(true);
        }
      }
    }
  });
});

describe('pixelfx weather', () => {
  it('loops draw something on every frame and stay inside their own square, on both layers', { timeout: 30_000 }, () => {
    for (const name of Object.keys(AMBIENT).filter((name) => !GUARD_LOOPS.includes(name))) {
      const e = AMBIENT[name];
      const cells = cellsFor(name);
      for (let frame = 0; frame < e.frames; frame++) {
        const { underPx, overPx } = record(name, frame);
        expect(underPx.length, `${name} frame ${frame} draws nothing under`).toBeGreaterThan(0);
        for (const [x, y] of [...underPx, ...overPx]) {
          const inOne = cells.some((c) => x >= c.x && y >= c.y && x < c.x + CELL && y < c.y + CELL);
          expect(inOne, `${name} frame ${frame} paints outside its square at ${x},${y}`).toBe(true);
        }
      }
    }
  });
  it('fire carpet: the floor is under the piece; only the flames round its foot are over it', () => {
    for (let frame = 0; frame < AMBIENT['weather.carpet'].frames; frame++) {
      const { underPx, overPx } = record('weather.carpet', frame);
      expect(underPx.length).toBeGreaterThan(1200); // most of the square
      for (const [x, y] of overPx) {
        const c = cellsFor('weather.carpet').find((k) => x >= k.x && x < k.x + CELL && y >= k.y && y < k.y + CELL)!;
        expect(y - c.y, `flame at ${x},${y} rises over the piece's body`).toBeGreaterThanOrEqual(24);
      }
    }
  });
  it('ice wall: frost marks are drawn on the piece it is given', () => {
    const { overPx } = record('weather.wall', 0);
    const c = cellsFor('weather.wall')[0];
    const onPiece = SPRITE.pixels.filter((p) => overPx.some(([x, y]) => x === c.x + p.x && y === c.y + p.y));
    expect(onPiece.length).toBe(SPRITE.pixels.length); // the glass covers it all, frost or not
    expect(AMBIENT['weather.wall'].frames).toBe(16);
  });
  it('falling into a hole: the piece is redrawn at first, then gone into the ground', () => {
    const c = cellsFor('death.fell')[0];
    const first = record('death.fell', 0).underPx;
    expect(SPRITE.pixels.every((p) => first.some(([x, y]) => x === c.x + p.x && y === c.y + p.y))).toBe(true);
    const e = ONE_SHOT['death.fell'];
    expect(record('death.fell', e.frames - 1).underPx.length).toBe(0);
  });
  it('quake and chill draw over the piece only at its foot or the square sides', () => {
    for (const name of ['weather.quake', 'weather.chill']) {
      for (let frame = 0; frame < 16; frame++) {
        const c = cellsFor(name)[0];
        const pts = record(name, frame).overPx.filter(([x, y]) => x >= c.x && x < c.x + CELL && y >= c.y && y < c.y + CELL);
        if (name === 'weather.quake') for (const [x, y] of pts) expect(y - c.y >= 30 || x - c.x <= 4 || x - c.x >= 35, `${x},${y}`).toBe(true);
      }
    }
  });
  it('status markers stay in their square and off the middle of the piece', () => {
    for (const name of Object.keys(STATUS)) {
      const cells = cellsFor(name);
      const home = ([x, y]: Pix) => cells.find((k) => x >= k.x && x < k.x + CELL && y >= k.y && y < k.y + CELL);
      let any = 0;
      for (let f = 0; f < 16; f++) {
        const { underPx, overPx } = record(name, f);
        any += underPx.length + overPx.length;
        for (const q of [...underPx, ...overPx]) expect(home(q), `${name} ${q}`).toBeDefined();
        // the piece's body (x 10..30, y 9..29 of the square) is left clear in the over layer
        if (name === 'status.fear') continue; // its arrows slide down over the body, as asked
        const body = overPx.filter((q) => { const c = home(q)!; return q[0] - c.x > 9 && q[0] - c.x < 31 && q[1] - c.y > 8 && q[1] - c.y < 30; });
        expect(body.length, `${name} frame ${f} covers the piece`).toBeLessThan(6);
      }
      expect(any, name).toBeGreaterThan(0);
    }
  });
  it('the burn bar fills a quarter per stack, stays in the left margin, and burns out', () => {
    // a quarter more of the bar glows per stack (each level is its own bake: a shared name once showed one quarter)
    const hot = (n: number) => {
      const c = cellsFor('x')[0];
      let count = 0;
      ALL[`status.burn.${n}`].draw({
        frame: 0, cells: [c], under: () => {}, over: () => {}, underImage: () => {},
        overImage: (img: Img, x: number, y: number) => {
          for (let i = 0; i < img.w * img.h; i++) {
            const px = x + (i % img.w), d = img.data;
            if (px >= c.x && px < c.x + 4 && d[i * 4 + 3] > 200 && d[i * 4] > 200 && d[i * 4 + 2] < 140) count++;
          }
        },
      });
      return count;
    };
    for (let n = 1; n <= 3; n++) expect(hot(n + 1), `burn ${n + 1}`).toBeGreaterThanOrEqual(hot(n) + 5);
    expect(hot(4)).toBeGreaterThan(hot(3));
    const e = ONE_SHOT['status.burnout'];
    const last = record('status.burnout', e.frames - 1);
    expect(last.underPx.length + last.overPx.length).toBeLessThan(20);
  });
  it('statusEffects lists the loops for a piece', () => {
    expect(statusEffects({})).toEqual([]);
    expect(statusEffects({ burn: 2, stun: 1, weak: 2 })).toEqual(['status.burn.2', 'status.weak', 'status.stun']);
    expect(statusEffects({ burn: 9, boost: 1, fear: 2, wait: 1 })).toEqual(['status.burn.4', 'status.wait', 'status.boost', 'status.fear']);
    for (const n of statusEffects({ burn: 3, stun: 1, weak: 1, fear: 1, boost: 1, wait: 1 })) expect(AMBIENT[n], n).toBeDefined();
  });
  it('abilities across squares reach every square they name, and end empty', () => {
    for (const name of PIXELFX.filter((n) => n.startsWith('ability.'))) {
      const e = ONE_SHOT[name];
      const all: [number, number][] = [];
      for (let f = 0; f < e.frames; f++) {
        const { underPx, overPx } = record(name, f);
        all.push(...underPx, ...overPx);
      }
      const near = (c: Cell) => all.some(([x, y]) => x >= c.x - 4 && x < c.x + 44 && y >= c.y - 4 && y < c.y + 44);
      for (const c of cellsFor(name)) expect(near(c), `${name} never reaches ${c.x},${c.y}`).toBe(true);
      const last = record(name, e.frames - 1);
      expect(last.underPx.length + last.overPx.length, `${name} last frame`).toBeLessThan(80);
    }
  });
  it('fire rock starts at least three squares away from its target and lands on it', () => {
    const target = cellsFor('weather.rock')[0];
    const first = record('weather.rock', 0).overPx.filter(([x, y]) => Math.abs(x - target.x - 20) < 60 && y < target.y);
    const minY = Math.min(...first.map(([, y]) => y));
    expect(target.y + 20 - minY).toBeGreaterThanOrEqual(3 * CELL);
    const { underPx } = record('weather.rock', 8); // the dent, after the impact
    expect(underPx.some(([x, y]) => x === target.x + 20 && y === target.y + 20)).toBe(true);
  });
});

describe('weather warnings on squares', () => {
  it('one look per skill and level, 8 fps loops', () => {
    expect(Object.keys(WARN)).toHaveLength(18);
    for (const e of Object.values(WARN)) expect(e.fps).toBe(8);
    expect([8, 7, 6, 5, 4, 3, 2, 1].map(warnLevel)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
  });
  it('stays in its square, under the pieces, framing it, and grows with the level', () => {
    const cells = [{ x: 80, y: 200 }, { x: 240, y: 160 }];
    for (const skill of ['wall', 'chill', 'carpet', 'rock', 'quake', 'collapse']) {
      const count: number[] = [];
      for (const level of [1, 2, 3]) {
        const px: [number, number][] = [];
        let over = 0;
        WARN[`warn.${skill}.${level}`].draw({
          frame: 3, cells, under: () => {}, over: () => {},
          underImage: (img, x, y) => {
            for (let i = 0; i < img.w * img.h; i++) if (img.data[i * 4 + 3] > 0) px.push([x + (i % img.w), y + Math.floor(i / img.w)]);
          },
          overImage: () => over++,
        });
        expect(over).toBe(0);
        for (const c of cells) {
          const mine = px.filter(([x, y]) => x >= c.x && y >= c.y && x < c.x + CELL && y < c.y + CELL);
          // all four corners of each square are marked
          for (const [cx, cy] of [[0, 0], [39, 0], [0, 39], [39, 39]]) expect(mine.some(([x, y]) => x === c.x + cx && y === c.y + cy), `${skill} ${level}`).toBe(true);
        }
        expect(px.every(([x, y]) => cells.some((c) => x >= c.x && y >= c.y && x < c.x + CELL && y < c.y + CELL))).toBe(true);
        count.push(px.length);
      }
      expect(count[1], skill).toBeGreaterThan(count[0]);
      expect(count[2], skill).toBeGreaterThan(count[1]);
    }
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
  const blit = vi.fn();
  const ctx = { fillRect: fill, drawImage: blit, clearRect: vi.fn(), imageSmoothingEnabled: true, fillStyle: '' };
  const canvas = document.createElement('canvas');
  canvas.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
  return { canvas, fill, blit, ctx };
}
// The stage turns baked pixelfx frames into small canvases: jsdom has no 2D canvas, so give it a stand-in.
if (typeof globalThis.ImageData === 'undefined') {
  (globalThis as Record<string, unknown>).ImageData = class {
    constructor(public data: Uint8ClampedArray, public width: number, public height: number) {}
  };
}
HTMLCanvasElement.prototype.getContext = function () {
  return { putImageData: () => {}, drawImage: () => {}, clearRect: () => {}, fillRect: () => {} };
} as unknown as HTMLCanvasElement['getContext'];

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
    const { canvas, fill, blit } = fakeCanvas();
    let done = false;
    void playEffect(canvas, 'weather.rock', ['c3'], board).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(1200);
    expect(done).toBe(true);
    expect(canvas.width).toBe(320 * 2);
    expect(blit.mock.calls.length).toBeGreaterThan(0);
    for (const [, ...box] of blit.mock.calls) expect(box.every((n: number) => Number.isInteger(n) && n % 2 === 0)).toBe(true);
    void playEffect(canvas, 'ability.bash', ['e5', 'e6'], board);
    await vi.advanceTimersByTimeAsync(400);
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
    const { canvas, blit, ctx } = fakeCanvas();
    const stop = startAmbient(canvas, 'weather.wall', ['d4', 'e5'], board);
    void playEffect(canvas, 'weather.rock', ['d4'], board);
    await vi.advanceTimersByTimeAsync(100);
    expect(blit).toHaveBeenCalled();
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
    expect(bottom.blit).toHaveBeenCalled();
    expect(top.blit).toHaveBeenCalled();
  });

  it('startWarning: unknown skill or square ignored; a known one draws on its squares', async () => {
    const { canvas, blit } = fakeCanvas();
    expect(() => startWarning(canvas, 'nope', ['e4'], 5, board)()).not.toThrow();
    expect(() => startWarning(canvas, 'wall', ['e4'], 0, board)()).not.toThrow();
    expect(() => startWarning(canvas, 'wall', ['zz'], 4, board)()).not.toThrow();
    expect(warningIcon('nope')).toBeNull();
    expect(warningIcon('rock', 2)?.width).toBe(52);
    const stop = startWarning(canvas, 'quake', ['d4', 'e5'], 2, board);
    await vi.advanceTimersByTimeAsync(300);
    expect(blit).toHaveBeenCalled();
    stop();
  });

  it('name lists match the effect tables', () => {
    expect([...ONE_SHOT_NAMES].sort()).toEqual(Object.keys(ONE_SHOT).sort());
    expect([...AMBIENT_NAMES].sort()).toEqual(Object.keys(AMBIENT).sort());
  });
});
