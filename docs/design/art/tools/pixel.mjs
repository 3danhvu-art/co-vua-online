// Tiny pixel-art toolkit: RGBA canvas, PNG encoder, and a part-based sprite
// builder with automatic outline + 5-tone lathe shading (light from top-left).
// No dependencies. Used by gen-samples.mjs (and later by the full-set generator).
import zlib from 'node:zlib';

export const hex = (s) => {
  const n = parseInt(s.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
};

// ---------- canvas ----------
export class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = new Uint8Array(w * h * 4);
  }
  set(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    const rgba = typeof c === 'string' ? hex(c) : c;
    this.d[i] = rgba[0];
    this.d[i + 1] = rgba[1];
    this.d[i + 2] = rgba[2];
    this.d[i + 3] = rgba[3];
  }
  get(x, y) {
    const i = (y * this.w + x) * 4;
    return [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]];
  }
  rect(x0, y0, x1, y1, c) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c);
  }
  blit(src, dx, dy) {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const p = src.get(x, y);
        if (p[3] > 0) this.set(dx + x, dy + y, p);
      }
  }
  png() {
    return encodePng(this.w, this.h, this.d);
  }
}

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
export function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- sprite builder ----------
// Part kinds: body (side ramp), trim (accent ramp), gem (accent gem), cut (dark detail).
export class Sprite {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.cx = w / 2;
    this.g = new Int16Array(w * h); // 0 = empty, else part index + 1
    this.parts = [];
  }
  part(name, kind) {
    this.parts.push({ name, kind });
    return this.parts.length; // id (1-based)
  }
  px(id, x, y) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y * this.w + x] = id;
  }
  rect(id, x0, y0, x1, y1) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.px(id, x, y);
  }
  // symmetric rows: half-width list starting at y0
  lathe(id, y0, hws) {
    hws.forEach((hw, i) => {
      for (let x = this.cx - hw; x < this.cx + hw; x++) this.px(id, x, y0 + i);
    });
  }
  taper(id, y0, y1, hw0, hw1) {
    const n = y1 - y0;
    const hws = [];
    for (let i = 0; i <= n; i++) hws.push(Math.round(hw0 + ((hw1 - hw0) * i) / (n || 1)));
    this.lathe(id, y0, hws);
  }
  ell(id, cx, cy, rx, ry) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.px(id, x, y);
      }
  }
  poly(id, pts) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const X = x + 0.5;
        const Y = y + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i];
          const [xj, yj] = pts[j];
          if (yi > Y !== yj > Y && X < ((xj - xi) * (Y - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.px(id, x, y);
      }
  }
  // Bresenham line with a square brush of `th` pixels
  line(id, x0, y0, x1, y1, th = 1) {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.rect(id, x0, y0, x0 + th - 1, y0 + th - 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  ring(id, cx, cy, r, th = 1) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d <= r && d > r - th) this.px(id, x, y);
      }
  }
  at(x, y) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.g[y * this.w + x];
  }

  // pal: { body: ramp[5] deep..hi, trim: ramp[5], gem: ramp[5], outline, cut }
  render(pal) {
    const { w, h } = this;
    const out = new Canvas(w, h);
    // per-row extent for each part
    const ext = new Map();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const id = this.at(x, y);
        if (!id) continue;
        const k = id + ':' + y;
        const e = ext.get(k) || [x, x];
        e[0] = Math.min(e[0], x);
        e[1] = Math.max(e[1], x);
        ext.set(k, e);
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const id = this.at(x, y);
        if (!id) continue;
        const kind = this.parts[id - 1].kind;
        if (kind === 'cut') {
          out.set(x, y, pal.cut);
          continue;
        }
        const ramp = pal[kind] || pal.body;
        const [x0, x1] = ext.get(id + ':' + y);
        const wd = x1 - x0 + 1;
        const u = (x - x0 + 0.5) / wd;
        let t;
        if (wd <= 2) t = x === x0 ? 3 : 2;
        else if (u < 0.17) t = 4;
        else if (u < 0.42) t = 3;
        else if (u < 0.7) t = 2;
        else if (u < 0.9) t = 1;
        else t = 0;
        if (kind === 'gem') t = x === x0 || this.at(x, y - 1) !== id ? 4 : y > 0 && this.at(x, y + 1) !== id ? 1 : 3;
        else {
          const up = this.at(x, y - 1);
          const dn = this.at(x, y + 1);
          if (up !== id) t = Math.min(4, t + 1); // top rim catches light
          if (dn && dn !== id) t = Math.max(0, t - 2); // contact shadow on lower part
        }
        out.set(x, y, ramp[t]);
      }
    // outer outline (4-neighbour), drawn on empty pixels only
    if (pal.outline) for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (this.at(x, y)) continue;
        if (this.at(x - 1, y) || this.at(x + 1, y) || this.at(x, y - 1) || this.at(x, y + 1)) out.set(x, y, pal.outline);
      }
    return out;
  }
}
