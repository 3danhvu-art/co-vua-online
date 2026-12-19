/**
 * Phục Sinh / Trợ Quân V5, ported from docs/design/vfx/card-vfx-approved.
 * Only paint the projected cells supplied by cardPresentation. In particular,
 * the private reinforcement cues never infer a piece, turn count, or target.
 */
import { CELL, type Effect, type Img, type Sprite } from './pixels';

const FPS = 25;
type Point = [number, number];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
function ease(a: number, b: number, t: number) {
  const p = clamp((t - a) / (b - a));
  return p * p * (3 - 2 * p);
}

// Rasterize at native resolution once, keeping per-pixel alpha on the underlay.
// Stage caches canvas uploads by Img identity, including for indefinite loops.
class Tile implements Img {
  w = CELL;
  h = CELL;
  data = new Uint8ClampedArray(CELL * CELL * 4);
  dot(x: number, y: number, rgb: number, a = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= CELL || y < 0 || y >= CELL || a <= 0) return;
    const i = (CELL * y + x) * 4;
    this.data[i] = rgb >>> 16;
    this.data[i + 1] = (rgb >>> 8) & 255;
    this.data[i + 2] = rgb & 255;
    this.data[i + 3] = a * 255;
  }
  line(points: Point[], color: number, alpha: number, width = 1) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1];
      const dx = points[i][0] - x, dy = points[i][1] - y;
      const n = Math.max(Math.abs(dx), Math.abs(dy), 1);
      for (let j = 0; j <= n; j++) {
        for (let k = 0; k < width; k++) this.dot(x + dx * j / n, y + dy * j / n + k, color, alpha);
      }
    }
  }
}

function art(frames: number, still: number, paint: (img: Tile, seconds: number, frame: number) => void,
  layer: 'underImage' | 'overImage' = 'underImage'): Effect {
  const images: Tile[] = [];
  return { frames, fps: FPS, still, draw(ctx) {
    const { cells, frame } = ctx, place = ctx[layer];
    if (!cells.length || !place) return;
    if (!images[frame]) {
      const img = new Tile();
      paint(img, frame / FPS, frame);
      images[frame] = img;
    }
    place(images[frame], cells[0].x, cells[0].y);
  } };
}

// Phục Sinh: the four facets have gaps, rather than an unbroken floor disk.
const facets: Point[][] = [
  [[4,30],[8,26],[13,26],[15,24],[18,24]], [[22,24],[25,24],[27,26],[32,26],[36,30]],
  [[36,33],[32,37],[27,37],[24,39],[22,39]], [[18,39],[16,39],[13,37],[8,37],[4,33]],
];
function seal(img: Tile, t: number, returning: boolean) {
  const p = ease(0, .23, t), lock = ease(.1, .36, t), calm = ease(.36, .83, t);
  const scale = returning ? .63 + .39 * p : 1.22 - .22 * lock;
  const alpha = returning ? (.3 + .62 * p) * (1 - ease(.48, .98, t))
    : (.14 + .83 * ease(0, .22, t)) * (1 - calm);
  const light = returning ? .97 : 1 - calm;
  const shift = returning ? 2 * (1 - p) : 0;
  const coords = (line: Point[]): Point[] => line.map(([x,y]) =>
    [Math.round(19.5 + (x - 19.5) * scale), Math.round(31.6 + shift + (y - 31.6) * scale)]);
  facets.forEach((path, i) => {
    const pts = coords(path);
    img.line(pts.map(([x,y]) => [x,y + 1]), 0x482a2b, .78 * alpha, 2);
    img.line(pts, 0xd69240, alpha);
    img.line(i % 2 ? pts.slice(2) : pts.slice(0,3), 0xffdf91, alpha * (.46 + .49 * light));
    img.dot(...pts[0], 0xffb94d, alpha);
  });
  for (const s of [-1, 1]) {
    const hinge = returning ? 0 : Math.round(2 * (1 - lock));
    img.line(coords([[20+s*8,33],[20+s*5,35],[20+s*3,35],[20+s,37]]), 0xd69240, alpha * (.75 + .2 * light));
    img.line(coords([[20+s*10,30],[20+s*13,30],[20+s*15,28-hinge]]), 0xffdf91, alpha * (.48 + .5 * light));
  }
  const sparks = [[5,30,-2],[11,26,-1],[29,26,1],[34,29,2],[8,36,0],[32,36,0],[17,37,-1],[22,37,1]];
  sparks.forEach(([x,y,dx], i) => {
    const age = (t - (returning ? .12 : .07) - .021 * i) / (.27 + .02 * (i % 3));
    if (age <= 0 || age >= 1) return;
    const k = Math.sin(Math.PI * age);
    img.dot(x + dx * age, y - k * (2 + i % 3) + (returning ? 0 : 2 * age), i % 3 ? 0xffdf91 : 0xd69240, .78 * k);
  });
  if (!returning) {
    const k = (1 - ease(.3, .64, t)) * ease(.02, .15, t);
    for (const [x,y,s] of [[3,24,1],[36,24,-1],[4,37,1],[35,37,-1]]) {
      const q = Math.round(x + s * 5 * lock);
      img.line([[q,y],[q+s*2,y]], 0xffb94d, .72 * k);
    }
  }
}

const shaft = art(25, 9, (img, t) => {
  const strength = ease(.009, .123, t) * (1 - ease(.51, .96, t));
  const extent = Math.round(41 * ease(0, .206, t));
  for (let y = 0; y < Math.min(CELL, extent); y++) {
    const spread = 2.6 + 9.8 * (y / 39) ** 1.15;
    const hot = (.84 - .22 * y / 39) * (1 - .056 * ease(.24, .35, t));
    for (let x = 3; x < 37; x++) {
      const v = Math.abs(x - 19.5) / spread;
      const glint = (x === 18 || x === 21) && y % 6 !== 5 ? 1.13 : 1;
      const a = (1 - ease(.48, 1.22, v)) * hot * ease(0, 3, extent - y) * strength * glint;
      img.dot(x, y, v < .32 ? 0xffebb2 : v < .69 ? 0xfac16d : 0xd38a4d, a);
    }
  }
  if (t > .19) {
    const p = ease(.193, .41, t);
    [[9,34],[13,35],[17,35],[20,36],[25,35],[29,34],[32,34]].forEach(([x,y], i) => {
      img.dot(x + (x - 20) * .32 * p, y - Math.sin(Math.PI * p) * (1 + i % 3),
        0xffe091, strength * (1 - ease(.39, .7, t)) * (i % 3 ? .66 : .91));
    });
  }
  seal(img, t, true);
});

// A narrow welding edge only on the projected sprite. The real DOM art is
// revealed from the base up by supportPose; never bake in a Queen silhouette.
const welds = new WeakMap<Sprite, Tile[]>();
const revived: Effect = { ...shaft, draw(ctx) {
  shaft.draw(ctx);
  const { sprite, overImage, cells, frame } = ctx;
  if (!sprite || !overImage || !cells.length || frame < 4 || frame > 22) return;
  let images = welds.get(sprite);
  if (!images) welds.set(sprite, images = []);
  if (!images[frame]) {
    const img = new Tile();
    for (const { x,y } of sprite.pixels) {
      const [lo,hi,start] = y >= 30 ? [30,37,.165] : y >= 22 ? [22,30,.3] : y >= 13 ? [13,22,.445] : [4,13,.592];
      const age = frame / FPS - start - .134 * (hi - y - .5 + .65 * Math.sin(x * .82 + start * 11)) / (hi - lo);
      if (age >= 0) img.dot(x, y, 0xffda87, .54 * (1 - ease(.02, .135, age)));
    }
    images[frame] = img;
  }
  overImage(images[frame], cells[0].x, cells[0].y);
} };

const revenge = art(1, 0, img => {
  // Leave the upper-right corner free for the live ⚔ turn badge. Put the
  // tiny wing above the sprite so tall Rook battlements cannot hide it.
  const palette: Record<string, number> = { d:0x513c46, s:0xc39764, a:0xe5bf87, g:0xe8b76a, i:0xf7e5b9, w:0xfff4d0 };
  ['........d','id.....di','sid...dis','dai...iad','.asi.iss.','..aigis..','.daigia..','..dsgsd..','...dwd...','....d....']
    .forEach((row,y) => [...row].forEach((c,x) => { if (c !== '.') img.dot(6 + x, y, palette[c]); }));
}, 'overImage');

const halo = art(40, 9, (img, _, frame) => {
  const q = .5 - .5 * Math.cos(2 * Math.PI * frame / 40);
  const tone = (r: number, g: number, b: number, rr: number, gg: number, bb: number) =>
    (Math.round(r + (rr-r)*q) << 16) | (Math.round(g + (gg-g)*q) << 8) | Math.round(b + (bb-b)*q);
  const high = tone(190,153,108,255,236,183), low = tone(164,125,85,246,204,142);
  const rows = ['  ..##############. ',' .#####.........###.','.##....######..###. ',' .#####      ###..  ','  .....      ...    '];
  rows.forEach((row,y) => [...row].forEach((c,i) => {
    const x = i + 10;
    if (c === '.') img.dot(x, y, 0xf6be6a, (x >= 11 && x <= 28 ? 19 + 45*q : 10 + 24*q) / 255);
    if (c === '#') img.dot(x, y, y <= 1 ? high : low);
  }));
  for (const [x,y] of [[24,0],[25,0],[26,1]]) img.dot(x, y, tone(220,189,144,255,250,220));
});

// Trợ Quân: only the owner gets the confirmation brackets and the teal foot
// crest. The real countdown is already rendered by the projected board tag.
const reinforce = art(16, 5, (img,t) => {
  const alive = (.52 + .48 * ease(0, .105, t)) * (1 - ease(.315, .638, t));
  const enter = Math.round(2 * (1 - ease(0, .145, t)));
  for (const [s,x,hue,pearl] of [[1,5,0x71bcb2,0x8fdac4],[-1,34,0xbbafe4,0xd3c8f5]]) {
    const a = x - s * enter;
    const path: Point[] = [[a,28],[a,33],[a+s*4,37],[a+s*9,37]];
    img.line(path.map(([px,py]) => [px,py + 1]), 0x222441, .57 * alive);
    img.line(path, hue, .91 * alive);
    img.line([[a,31],[a,33]], pearl, .87 * alive);
    img.dot(a+s*4, 37, pearl, .94 * alive);
    img.dot(a+s*8, 37, hue, .89 * alive);
    [[x+s,31,.065],[x+s*2,34,.137],[x,35,.208]].forEach(([px,py,start], i) => {
      const age = (t - start) / (.3 - .02 * i);
      if (age > 0 && age < 1) img.dot(px - s * Math.round(age * (2 + i % 2)), py - (3 + i)*ease(0,1,age),
        pearl, .8 * Math.sin(Math.PI * age));
    });
  }
  const touch = (.5 + .28 * ease(.025, .31, t)) * (1 - ease(.225, .455, t));
  for (const x of [13,15,18,22,25,27]) img.dot(x, 38, x < 20 ? 0x8fdac4 : 0xd3c8f5, touch);
});
const wait = art(1, 0, img => {
  const crest: Point[] = [[8,34],[9,36],[13,37],[16,37],[19,39],[21,39],[24,37],[27,37],[31,36],[32,34]];
  img.line(crest, 0x315f68, 1, 2);
  img.line(crest, 0x7bd7bb, 1);
  img.dot(19,38,0xe0f9d3);
  img.dot(20,38,0xefffdf);
});
const lost = art(17, 4, (img,t) => {
  const move = ease(0, .24, t), fall = ease(.12, .59, t), k = 1 - ease(.07, .65, t);
  for (const [x,s] of [[10,-1],[29,1]]) {
    const a = Math.round(x + s * 5 * move), y = Math.round(34 + 3 * fall);
    const path: Point[] = [[a,y-3],[a-s*3,y-1],[a-s*4,y],[a-s*7,y],[a-s*9,y+1]];
    img.line(path, 0x234a51, .8 * k, 2);
    img.line(path, 0x74d4c1, .85 * k);
    if (t < .35) img.dot(a-s*6, y-2, 0xcafae1, .76 * k);
  }
  [[10,35],[15,37],[19,34],[23,37],[28,35]].forEach(([x,y], i) => {
    const p = (t - .04 - .013*i) / .4;
    if (p > 0 && p < 1) img.dot(x + (x - 19)*.27*p, y - Math.sin(p*Math.PI)*(2 + i%2), 0x74d4c1, .66*(1-p));
  });
});

// The translucent piece itself is the board's .wcb-piece.ghost, not a second
// copy of the real sprite. A decoy hit dissipates without breaking the crest.
const ghost = art(1, 0, img => {
  for (const [x,s] of [[8,1],[31,-1]]) {
    img.dot(x,34,0xb1abce,.71);
    img.dot(x+s,36,0xa49ec6,.52);
    img.dot(x+2*s,36,0xa49ec6,.52);
  }
});
const ghostMove: Effect = { frames: 7, fps: FPS, still: 6, draw(ctx) {
  const [a,b] = ctx.cells;
  if (!a || !b) return;
  const k = ease(0, 6, ctx.frame);
  ghost.draw({ ...ctx, frame: 0, cells: [{ x: Math.round(a.x + (b.x-a.x)*k), y: Math.round(a.y + (b.y-a.y)*k) }] });
} };
const dissolve = art(10, 2, (img,t) => {
  [[11,30],[15,35],[18,32],[22,35],[24,31],[27,34]].forEach(([x,y], i) => {
    const p = clamp((t - .013*i) / .29);
    img.dot(x + (x - 19)*.25*p, y - 5*p, 0xada2ca, (1-p)**1.5 * .52);
  });
});

export const approvedCardShotsSupport: Record<string, Effect> = {
  'card.revive': art(21, 8, (img,t) => seal(img,t,false)),
  'card.revived': revived,
  'card.reinforce': reinforce,
  'card.reinforceLost': lost,
  'card.ghostMove': ghostMove,
  'card.ghostHit': dissolve,
  'card.ghostEnd': dissolve,
};
export const approvedCardLoopsSupport: Record<string, Effect> = {
  'card.revenge': revenge, 'card.halo': halo, 'card.wait': wait, 'card.ghost': ghost,
};

/** Animate only the already projected DOM piece. Cancelling a pose must never
 * leave a transformed ghost or clipped piece behind on the next revision. */
export function supportPose(anchor: Element, name: string, squares: readonly string[], delayMs: number): (() => void) | undefined {
  if (typeof document === 'undefined') return;
  const { moveEffects, motion } = document.documentElement.dataset;
  if (moveEffects === 'off' || motion === 'reduce' ||
    (motion !== 'full' && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const cell = (s: string) => /^[a-h][1-8]$/.test(s) ? anchor.querySelector<HTMLElement>('[data-sq="' + s + '"]') : null;
  const from = cell(squares[0]);
  if (!from) return;
  const delay = Math.max(0, delayMs);
  if (name === 'card.revived') {
    const piece = from.querySelector<HTMLElement>('.wcb-piece:not(.ghost)');
    if (!piece?.animate) return;
    const frames = [[0,40],[165,37],[300,30],[445,22],[592,13],[730,0]].map(([ms,y]) => ({
      offset: ms / 730, clipPath: 'inset(' + (100*y/CELL) + '% 0 0 0)',
    }));
    const anim = piece.animate(frames, { duration: 730, delay, fill: 'backwards' });
    return () => anim.cancel();
  }
  if (name === 'card.ghostMove') {
    const to = cell(squares[1]);
    const piece = to?.querySelector<HTMLElement>('.wcb-piece.ghost');
    if (!to || !piece?.animate) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const anim = piece.animate([
      { transform: 'translate(' + (a.left-b.left) + 'px,' + (a.top-b.top) + 'px)', opacity: .2 },
      { transform: 'translate(0,0)', opacity: .45 },
    ], { duration: 280, delay, easing: 'cubic-bezier(.333,0,.667,1)', fill: 'backwards' });
    return () => anim.cancel();
  }
}
