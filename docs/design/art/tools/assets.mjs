// Board tiles, frame and card chrome for style A "Antique Gold".
import { Canvas, hex } from './pixel.mjs';
import { GREY, RAMPS } from './theme.mjs';

export const CELL = 40;
const ACC = RAMPS.gold[2];
const ACC_HI = RAMPS.gold[3];

export function tile(base, seed) {
  const c = new Canvas(CELL, CELL);
  const b = hex(base);
  const shade = (k) => [0, 1, 2].map((i) => Math.max(0, Math.min(255, b[i] + k))).concat(255);
  for (let y = 0; y < CELL; y++)
    for (let x = 0; x < CELL; x++) {
      const n = Math.abs(Math.sin((x + seed) * 12.9898 + (y + seed * 3) * 78.233) * 43758.5453) % 1;
      let k = n < 0.08 ? 7 : n < 0.15 ? -7 : 0;
      if (y === 0 || x === 0) k += 12;
      if (y === CELL - 1 || x === CELL - 1) k -= 12;
      c.set(x, y, shade(k));
    }
  return c;
}
export const lightTile = () => tile(GREY.light, 3);
export const darkTile = () => tile(GREY.dark, 11);

// 360x360, 20px border, transparent 320x320 hole at (20,20)
export function frame() {
  const S = 360;
  const F = 20;
  const c = new Canvas(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = Math.min(x, y, S - 1 - x, S - 1 - y);
      if (d >= F) continue;
      let col;
      if (d === 0) col = '#050608';
      else if (d === 1) col = '#4f5360';
      else if (d === 2) col = '#3a3d48';
      else if (d <= 13) col = (x + y) % 8 === 0 && d >= 5 && d <= 11 ? '#22252d' : '#1c1e25';
      else if (d === 14) col = '#101116';
      else if (d === 15) col = ACC;
      else if (d === 16) col = ACC_HI;
      else if (d === 17) col = ACC;
      else if (d === 18) col = '#0a0b0e';
      else col = '#000000';
      c.set(x, y, col);
    }
  for (const [gx, gy] of [[10, 10], [S - 11, 10], [10, S - 11], [S - 11, S - 11]])
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const m = Math.abs(dx) + Math.abs(dy);
        if (m <= 4) c.set(gx + dx, gy + dy, m === 4 ? '#050608' : m === 3 ? ACC : m === 2 ? ACC_HI : RAMPS.gold[4]);
      }
  return c;
}

export const CARD_W = 48;
export const CARD_H = 64;
// art window inner area: x 7..40, y 8..41 (34x34)
export const WIN = { x: 7, y: 8, w: 34, h: 34 };

export function cardBase() {
  const W = CARD_W;
  const H = CARD_H;
  const c = new Canvas(W, H);
  c.rect(0, 0, W - 1, H - 1, '#050608');
  c.rect(1, 1, W - 2, H - 2, GREY.panelRaised);
  c.rect(1, 1, W - 2, 1, '#555a68');
  c.rect(1, 1, 1, H - 2, '#555a68');
  c.rect(W - 2, 2, W - 2, H - 2, '#1c1e25');
  c.rect(2, H - 2, W - 2, H - 2, '#1c1e25');
  c.rect(3, 3, W - 4, 3, ACC);
  c.rect(3, H - 4, W - 4, H - 4, ACC);
  c.rect(3, 3, 3, H - 4, ACC);
  c.rect(W - 4, 3, W - 4, H - 4, ACC);
  for (const [x, y] of [[3, 3], [W - 4, 3], [3, H - 4], [W - 4, H - 4]]) c.rect(x - 1, y - 1, x + 1, y + 1, ACC_HI);
  for (const [x, y] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]]) c.set(x, y, [0, 0, 0, 0]);
  c.rect(6, 7, 41, 42, '#050608');
  for (let y = WIN.y; y < WIN.y + WIN.h; y++)
    for (let x = WIN.x; x < WIN.x + WIN.w; x++) {
      const t = (y - WIN.y) / (WIN.h - 1);
      const v = Math.round(18 + t * 14 + ((x + y) & 1 && t > 0.6 ? 3 : 0));
      c.set(x, y, [v, v + 1, v + 5, 255]);
    }
  c.rect(6, 45, 41, 53, '#050608');
  c.rect(7, 46, 40, 52, '#1b1d24');
  c.rect(7, 46, 40, 46, ACC);
  c.rect(6, 55, 41, 60, '#050608');
  c.rect(7, 56, 40, 59, '#23262e');
  return c;
}

export function cardBack() {
  const c = cardBase();
  for (let y = 8; y <= 59; y++)
    for (let x = 7; x <= 40; x++) {
      if (!(y <= 41 || y >= 46)) continue;
      c.set(x, y, (x + y) % 8 === 0 || (x - y + 64) % 8 === 0 ? '#2a2d36' : '#16181d');
    }
  c.rect(6, 43, 41, 44, GREY.panelRaised);
  const cx = 24;
  const cy = 33;
  for (let y = 12; y <= 54; y++)
    for (let x = 8; x <= 39; x++) {
      const m = Math.abs(x + 0.5 - cx) + Math.abs(y - cy);
      if (m <= 15 && m > 13) c.set(x, y, '#050608');
      else if (m <= 13 && m > 11) c.set(x, y, ACC);
      else if (m <= 11 && m > 9) c.set(x, y, ACC_HI);
      else if (m <= 9 && m > 7) c.set(x, y, '#050608');
      else if (m <= 7) c.set(x, y, m <= 3 ? RAMPS.gold[4] : m <= 5 ? ACC_HI : ACC);
    }
  return c;
}
