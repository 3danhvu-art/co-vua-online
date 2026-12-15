// Exact V5 authoring constants (full moving sprite, all distances in board squares).
import type { PieceCode, Side } from '../game-data';

export type Kind = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export const V5 = {
  p: [160, 120, .88], n: [200, 140, 2.10], b: [180, 140, 2.28],
  r: [220, 160, 2.52], q: [220, 160, 2.49], k: [160, 125, .94],
} as const satisfies Record<Kind, readonly [transitMs: number, decayMs: number, maxTiles: number]>;
export const SHUTTER_SAMPLES = 68;
export const V5_BLUR = .61 / 44;
export type Point = { x: number; y: number };
export type TrailCue = { id: string; from: string; to: string; sprite: PieceCode; handDrop?: boolean };

export function quietTrail(cue: TrailCue | undefined, permitted: boolean): TrailCue | undefined {
  if (!permitted || !cue || cue.from === cue.to || !/^[a-h][1-8]$/.test(cue.from) ||
      !/^[a-h][1-8]$/.test(cue.to) || !/^[wb][pnbrqk]$/.test(cue.sprite)) return;
  return cue;
}

/** Only animate with both visible endpoints and an unchanged public sprite, never a private ID/type. */
export function disclosedTrail(before: PieceCode | undefined, after: PieceCode | undefined): PieceCode | undefined {
  return before === after ? before : undefined;
}

export function tileCenter(square: string, facing: Side): Point {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  return facing === 'w' ? { x: file + .5, y: 7.5 - rank } : { x: 7.5 - file, y: rank + .5 };
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => { const x = clamp(n); return x * x * (3 - 2 * x); };
const progress = (n: number) => .29 * clamp(n) + .71 * smooth(n);
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const weights = Array.from({ length: SHUTTER_SAMPLES }, (_, i) => {
  const t = (i + .5) / SHUTTER_SAMPLES;
  return (1 - t) ** .75 * (.99 - .17 * t);
});
const weightSum = weights.reduce((a, b) => a + b);
export const V5_WEIGHTS = weights.map((w) => w / weightSum);

export function trailPoint(kind: Kind, from: Point, to: Point, q: number): Point {
  return {
    x: from.x + (to.x - from.x) * q,
    y: from.y + (to.y - from.y) * q - (kind === 'n' && q > 0 && q < 1 ? .18 * Math.sin(Math.PI * q) ** 1.22 : 0),
  };
}

export function trailExposure(kind: Kind, from: Point, to: Point, elapsed: number) {
  const [travel, decay, cap] = V5[kind];
  const q = progress(elapsed / travel);
  const head = trailPoint(kind, from, to, q);
  if (elapsed <= 0 || elapsed >= travel + decay) return { q, head, opacity: 0, cover: 1, oldest: q, stretch: 0 };
  const age = clamp((elapsed - travel) / decay);
  const limit = cap * (1 - smooth(age)) ** .79;
  let low = 0;
  let high = q;
  if (distance(head, from) > limit) {
    for (let i = 0; i < 15; i++) {
      const mid = (low + high) / 2;
      if (distance(head, trailPoint(kind, from, to, mid)) > limit) low = mid;
      else high = mid;
    }
  } else high = 0;
  const stretch = distance(head, trailPoint(kind, from, to, high));
  const opacity = .94 * smooth((stretch - .027) / (.28 - .027)) * smooth(elapsed / 35) * (1 - age ** 1.30);
  return { q, head, oldest: high, opacity: opacity < .0005 ? 0 : opacity, stretch, cover: 1.31 + .91 * clamp(stretch / 2.12) };
}

/** Never paint the head or any part of its wake through a concealed tile. */
export function trailClearOfFog(from: string, to: string, sprite: PieceCode, fog: Partial<Record<string, 'thin' | 'thick'>>) {
  if (fog[from] === 'thick' || fog[to] === 'thick') return false;
  const thick: Point[] = [];
  for (const [tile, type] of Object.entries(fog)) if (type === 'thick') thick.push(tileCenter(tile, 'w'));
  if (!thick.length) return true;
  const a = tileCenter(from, 'w'), b = tileCenter(to, 'w');
  for (let i = 0; i <= 32; i++) {
    // A conservative whole-piece rectangle also accounts for both orientations'
    // upward knight lift and the very soft edge blur.
    const p = trailPoint('p', a, b, i / 32);
    const yPad = sprite[1] === 'n' ? 1.24 : 1.06;
    if (thick.some((tile) => Math.abs(tile.x - p.x) < 1.06 && Math.abs(tile.y - p.y) < yPad)) return false;
  }
  return true;
}
