// Sakura skin, direction C: textured squares + a relief frame where two cherry branches twine around the rail.
// Two options to compare. Writes only docs/design/art/skins/sakura/texture/<one|two>/ and .../texture/index.html.
// Run from the repo root: node docs/design/art/tools/gen-sakura-texture.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';
import { PAL, PIECE_ORDER, pieceC } from './sakura-lib.mjs';
import { circle, ellipse, capsule, rot, drawLayer } from './vector.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const out = path.join(root, 'docs', 'design', 'art', 'skins', 'sakura', 'texture');
const save = (rel, c) => {
  const f = path.join(out, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
};

// ---------------- colour helpers ----------------
const rgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ---------------- seamless noise on a 40px tile ----------------
const tnoise = (seed, cells) => {
  const h = (ix, iy) => hash(((ix % cells) + cells) % cells * 131 + ((iy % cells) + cells) % cells * 17 + seed * 7.7);
  return (x, y) => {
    const fx = (x / 40) * cells;
    const fy = (y / 40) * cells;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const ux = (fx - ix) ** 2 * (3 - 2 * (fx - ix));
    const uy = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
    const a = h(ix, iy) * (1 - ux) + h(ix + 1, iy) * ux;
    const b = h(ix, iy + 1) * (1 - ux) + h(ix + 1, iy + 1) * ux;
    return a * (1 - uy) + b * uy;
  };
};
// a tile from a per-pixel colour function, with a soft raised bevel (light top-left, shade bottom-right)
function tile(fn) {
  const c = new Canvas(40, 40);
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      let col = fn(x, y);
      if (x === 0 || y === 0) col = mix(col, [255, 255, 255], 0.28);
      else if (x === 39 || y === 39) col = mix(col, [110, 50, 80], 0.16);
      c.set(x, y, toHex(col));
    }
  return c;
}
// wrap-around strokes (fibres) painted into a colour grid
function strokes(grid, seed, n, lenMin, lenMax, colours, dirs) {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash(seed + i * 3.1) * 40);
    const y = Math.floor(hash(seed + i * 5.7) * 40);
    const len = lenMin + Math.floor(hash(seed + i * 9.3) * (lenMax - lenMin + 1));
    const [dx, dy] = dirs[Math.floor(hash(seed + i * 2.9) * dirs.length)];
    const col = colours[Math.floor(hash(seed + i * 4.3) * colours.length)];
    for (let k = 0; k < len; k++) grid[(((y + dy * k) % 40) + 40) % 40][(((x + dx * k) % 40) + 40) % 40] = col;
  }
}
const gridTile = (fn, post) => {
  const g = Array.from({ length: 40 }, (_, y) => Array.from({ length: 40 }, (_, x) => fn(x, y)));
  post(g);
  return tile((x, y) => g[y][x]);
};

// fine per-pixel grain so flat colours never look plastic (wraps nothing: it is per pixel, so it tiles)
const grain = (x, y, k) => (hash(x * 12.9898 + y * 78.233) - 0.5) * k;
const plus = (c, d) => c.map((v) => v + d);
// ---- option one: washi paper (light) and linen (dark)
const washi = () => {
  const n1 = tnoise(1, 5);
  const n2 = tnoise(2, 10);
  const base = rgb('#fff2f5');
  return gridTile(
    (x, y) => plus(mix(base, rgb('#f4d9e4'), Math.max(0, (n1(x, y) * 0.6 + n2(x, y) * 0.4 - 0.42) * 0.8)), grain(x, y, 5)),
    (g) => strokes(g, 11, 16, 2, 4, [rgb('#f6dde7')], [[1, 0], [0, 1]]),
  );
};
const linen = () => {
  const n1 = tnoise(3, 5);
  const base = rgb('#eda3bb');
  return gridTile(
    (x, y) => {
      const weave = (((x >> 1) + (y >> 1)) & 1) === 0;
      const c = weave ? mix(base, rgb('#f6b4ca'), 0.2) : mix(base, rgb('#d98aa6'), 0.14);
      return plus(mix(c, rgb('#d9809f'), Math.max(0, n1(x, y) - 0.55) * 0.5), grain(x, y, 5));
    },
    () => {},
  );
};
// ---- option two: pearl (light) and rose quartz (dark)
const pearl = () => {
  const n1 = tnoise(4, 4);
  const n2 = tnoise(5, 8);
  const n3 = tnoise(12, 5);
  return gridTile(
    (x, y) => {
      const v = n1(x, y) * 0.6 + n2(x, y) * 0.4;
      const w = n3(x, y);
      let c = rgb('#fff6f8');
      c = mix(c, rgb('#ffe0ea'), Math.max(0, 0.55 - v) * 1.3);
      c = mix(c, rgb('#f0e2fb'), Math.max(0, v - 0.5) * 1.2);
      c = mix(c, rgb('#ffe9dc'), Math.max(0, w - 0.58) * 1.1);
      return plus(c, grain(x, y, 3));
    },
    (g) => {
      for (const [x, y] of [[8, 11], [29, 6], [20, 30], [34, 24], [5, 33]]) {
        g[y][x] = rgb('#ffffff');
        g[y][x + 1] = rgb('#fff0f6');
      }
    },
  );
};
const marble = () => {
  const n1 = tnoise(6, 4);
  const n2 = tnoise(7, 8);
  return gridTile(
    (x, y) => {
      const v = n1(x, y) * 0.6 + n2(x, y) * 0.4;
      const c = v < 0.5 ? mix(rgb('#e690ad'), rgb('#d57495'), (0.5 - v) * 1.8) : mix(rgb('#e690ad'), rgb('#f6b2c8'), (v - 0.5) * 1.8);
      return plus(c, grain(x, y, 6));
    },
    (g) => {
      for (const [x, y] of [[6, 9], [31, 14], [17, 27], [35, 34]]) g[y][x] = rgb('#ffd9e6');
    },
  );
};

// ---------------- sakura flower sprite: five separate petals, each with a notch at the tip ----------------
function flowerSprite(size, tones, ink) {
  const petal = (k) => rot(ellipse(50, 27, 17, 25), 50, 50, k * 72);
  const notch = (k) => rot(circle(50, 4, 6), 50, 50, k * 72);
  const ks = [0, 1, 2, 3, 4];
  const union = (u, v) => ks.some((k) => petal(k)(u, v)) && !ks.some((k) => notch(k)(u, v));
  const gaps = (u, v) => ks.some((k) => rot(capsule(50, 50, 50, -6, 3.4), 50, 50, 36 + k * 72)(u, v));
  const c = new Canvas(size, size);
  const box = { box: [1, 1, size - 2, size - 2] };
  drawLayer(c, { add: [union], tones: { ...tones, o: ink }, outline: 1 }, box);
  drawLayer(c, { add: [(u, v) => union(u, v) && gaps(u, v)], tones: { H: tones.S, B: tones.S, S: tones.S, o: ink }, flat: true, outline: 0 }, box);
  drawLayer(c, { add: [circle(50, 50, 11)], tones: { H: '#fff1b6', B: '#ffd56f', S: '#e09a2c', o: ink }, flat: true, outline: 0 }, box);
  return c;
}

// ---------------- relief frame ----------------
const S = 360;
function disc(c, x, y, r, col) {
  for (let yy = Math.floor(y - r); yy <= Math.ceil(y + r); yy++)
    for (let xx = Math.floor(x - r); xx <= Math.ceil(x + r); xx++) if ((xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2 <= r * r) c.set(xx, yy, col);
}
function rail(p) {
  const c = new Canvas(S, S);
  const F = 20;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = Math.min(x, y, S - 1 - x, S - 1 - y);
      if (d >= F) continue;
      let col;
      if (d === 0 || d >= 18) col = p.edge;
      else if (d <= 2) col = p.bevel;
      else if (d <= 14) {
        const along = d === Math.min(x, S - 1 - x) ? y : x;
        const n = Math.abs(Math.sin(along * 0.37 + d * 2.1) * 43758.5453) % 1;
        col = n < 0.12 ? p.grain : p.wood;
      } else if (d === 15) col = p.inner;
      else col = p.lip;
      c.set(x, y, col);
    }
  return c;
}
// centre line of the rail, walked in 0.5px steps, with the inward normal at each point
function loop(m, rc) {
  const pts = [];
  let s = 0;
  const step = 0.5;
  const push = (x, y, nx, ny, tx, ty) => {
    pts.push({ x, y, nx, ny, tx, ty, s });
    s += step;
  };
  const x0 = m + rc;
  const x1 = S - 1 - m - rc;
  for (let x = x0; x < x1; x += step) push(x, m, 0, 1, 1, 0);
  const arc = (cx, cy, a0, a1) => {
    for (let a = a0; a < a1; a += step / rc) push(cx + rc * Math.cos(a), cy + rc * Math.sin(a), -Math.cos(a), -Math.sin(a), -Math.sin(a), Math.cos(a));
  };
  arc(x1, x0, -Math.PI / 2, 0);
  for (let y = x0; y < x1; y += step) push(S - 1 - m, y, -1, 0, 0, 1);
  arc(x1, x1, 0, Math.PI / 2);
  for (let x = x1; x > x0; x -= step) push(x, S - 1 - m, 0, -1, -1, 0);
  arc(x0, x1, Math.PI / 2, Math.PI);
  for (let y = x1; y > x0; y -= step) push(m, y, 1, 0, 0, -1);
  arc(x0, x0, Math.PI, (3 * Math.PI) / 2);
  return { pts, length: s };
}
function relief(p) {
  const c = rail(p);
  const { pts, length } = loop(9, 10);
  const waves = Math.round(length / 76);
  const lam = length / waves;
  const A = 3.6;
  const off = (pt, sign, phase = 0) => {
    const o = sign * A * Math.sin((2 * Math.PI * pt.s) / lam + phase);
    return [pt.x + pt.nx * o, pt.y + pt.ny * o];
  };
  const strand = (sign, r, tones, from = 0, to = pts.length) => {
    const q = pts.slice(from, to).map((pt) => off(pt, sign));
    for (const [x, y] of q) disc(c, x + 2, y + 2, r + 1, p.shadow);
    for (const [x, y] of q) disc(c, x, y, r + 1, p.ink);
    for (const [x, y] of q) disc(c, x, y, r, tones.shade);
    for (const [x, y] of q) disc(c, x - 0.4, y - 0.4, r - 0.7, tones.base);
    for (const [x, y] of q) disc(c, x - 0.8, y - 0.9, Math.max(0.6, r * 0.32), tones.hi);
  };
  const A1 = { base: p.trunk.base, hi: p.trunk.hi, shade: p.trunk.shade };
  const B1 = { base: p.twig.base, hi: p.twig.hi, shade: p.twig.shade };
  strand(1, 2.4, A1);
  strand(-1, 1.8, B1);
  // twining: at each crossing the strand that is "in front" is drawn again, so they weave over and under
  const per = pts.length;
  for (let k = 0; k < waves * 2; k++) {
    const sCross = (k * lam) / 2;
    const i0 = Math.max(0, Math.round((sCross - 5) / 0.5));
    const i1 = Math.min(per, Math.round((sCross + 5) / 0.5));
    if (k % 2 === 0) strand(1, 2.4, A1, i0, i1);
    else strand(-1, 1.8, B1, i0, i1);
  }
  // leaves, flowers (with a soft drop shadow), buds
  const leaf = (x, y, tx, ty) => {
    for (let t = 0; t <= 5; t += 0.5) disc(c, x + tx * t + 1, y + ty * t + 2, 1.5, p.shadow);
    for (let t = 0; t <= 5; t += 0.5) disc(c, x + tx * t, y + ty * t, 1.7 - Math.abs(t - 2.5) * 0.22, '#3a5a3e');
    for (let t = 0.5; t <= 4.5; t += 0.5) disc(c, x + tx * t - 0.2, y + ty * t - 0.3, 1.1 - Math.abs(t - 2.5) * 0.2, '#86b97c');
  };
  const flower = (x, y, size) => {
    const sp = flowerSprite(size, PAL.petal.w, p.ink);
    for (let yy = 0; yy < size; yy++) for (let xx = 0; xx < size; xx++) if (sp.get(xx, yy)[3] > 0) c.set(Math.round(x - size / 2) + xx + 1, Math.round(y - size / 2) + yy + 2, p.shadow);
    c.blit(sp, Math.round(x - size / 2), Math.round(y - size / 2));
  };
  const bud = (x, y) => {
    disc(c, x + 1, y + 1.5, 2.2, p.shadow);
    disc(c, x, y, 2.2, p.ink);
    disc(c, x, y, 1.4, PAL.petal.w.B);
    disc(c, x - 0.5, y - 0.5, 0.7, PAL.petal.w.H);
  };
  const at = (sIdx) => pts[Math.max(0, Math.min(pts.length - 1, Math.round(sIdx / 0.5)))];
  for (let k = 0; k < waves * 2; k++) {
    const sMid = (k * lam) / 2 + lam / 4;
    const pt = at(sMid);
    const sign = k % 2 === 0 ? 1 : -1;
    const [fx, fy] = off(pt, sign * 0.6);
    const [x, y] = [fx, fy];
    const big = k % 4 < 2;
    leaf(x + pt.tx * 5, y + pt.ty * 5, pt.tx * 0.9 + pt.nx * sign * 0.4, pt.ty * 0.9 + pt.ny * sign * 0.4);
    flower(x, y, big ? 13 : 11);
    const pb = at(sMid + lam / 4 + 6);
    const [bx, by] = off(pb, -sign);
    bud(bx, by);
  }
  // blossom clusters on the four corners
  for (const [cx, cy, tx, ty] of [[11, 11, 1, 1], [S - 12, 11, -1, 1], [11, S - 12, 1, -1], [S - 12, S - 12, -1, -1]]) {
    flower(cx + tx * 5, cy, 9);
    flower(cx, cy + ty * 5, 9);
    flower(cx, cy, 13);
  }
  // a few petals drifting on the rail
  for (const [x, y] of [[9, 140], [11, 214], [349, 96], [350, 180], [348, 260], [100, 351], [8, 290]]) {
    c.set(x, y, PAL.petal.w.H);
    c.set(x + 1, y, PAL.petal.w.B);
    c.set(x, y + 1, PAL.petal.w.S);
  }
  for (let y = 20; y < S - 20; y++) for (let x = 20; x < S - 20; x++) c.set(x, y, [0, 0, 0, 0]);
  return c;
}
const FRAMES = {
  plum: {
    edge: '#241020', bevel: '#c98aa4', wood: '#6a3550', grain: '#5a2c44', inner: '#3e1c30', lip: '#241020',
    shadow: '#2a1226', ink: '#1e0a14',
    trunk: { base: '#a8684c', hi: '#e0a07a', shade: '#6e3c36' },
    twig: { base: '#8a5a50', hi: '#c48a78', shade: '#523038' },
  },
  ivory: {
    edge: '#6a3a4e', bevel: '#fff8f2', wood: '#ecd5ca', grain: '#dfc0b8', inner: '#c99aa0', lip: '#6a3a4e',
    shadow: '#a9788a', ink: '#3a1a2c',
    trunk: { base: '#8a4a48', hi: '#c27a70', shade: '#5a2a34' },
    twig: { base: '#a86a5c', hi: '#d89a88', shade: '#6e3a3e' },
  },
};

// ---------------- compose ----------------
const holeClear = (f) => {
  for (let y = 20; y < 340; y++) for (let x = 20; x < 340; x++) if (f.get(x, y)[3] !== 0) return false;
  return true;
};
const OPTIONS = {
  one: { name: 'Một: giấy washi + vải lanh, khung gỗ mận', note: 'Ô sáng là giấy washi có sợi, ô tối là vải lanh dệt hồng. Khung gỗ mận đậm, cành nâu sáng nổi lên.', light: washi(), dark: linen(), frame: relief(FRAMES.plum) },
  two: { name: 'Hai: ngọc trai + đá hoa hồng, khung kem', note: 'Ô sáng là ngọc trai có ánh, ô tối là đá hoa hồng có vân. Khung gỗ kem sáng, cành mận đậm nổi lên.', light: pearl(), dark: marble(), frame: relief(FRAMES.ivory) },
};
const POS = ['r.bqkbnr', 'pppp.ppp', '..n.....', '.B..p...', '....P...', '.....N..', 'PPPP.PPP', 'RNBQK..R'];
const pieces = {};
for (const side of ['w', 'b']) for (const t of PIECE_ORDER) pieces[side + t] = pieceC(t, side);
const board = (o, framed) => {
  const off = framed ? 20 : 0;
  const c = new Canvas(320 + 2 * off, 320 + 2 * off);
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      c.blit((r + f) % 2 === 0 ? o.light : o.dark, off + f * 40, off + r * 40);
      const ch = POS[r][f];
      if (ch !== '.') c.blit(pieces[(ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase()], off + f * 40, off + r * 40);
    }
  if (framed) c.blit(o.frame, 0, 0);
  return c;
};
const crop = (c, x, y, w, h) => {
  const o = new Canvas(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) o.set(i, j, c.get(x + i, y + j));
  return o;
};
const lum = (c) => {
  const lin = c.slice(0, 3).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
};
const mean = (c) => {
  let s = 0;
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) s += lum(c.get(x, y));
  return s / (c.w * c.h);
};
const b64 = (c) => c.png().toString('base64');
const img = (b, z = 1) => `<img src="data:image/png;base64,${b}" style="image-rendering:pixelated;zoom:${z};display:block">`;
const cards = [];
for (const [id, o] of Object.entries(OPTIONS)) {
  if (!holeClear(o.frame)) throw new Error(`${id}: frame hole is not transparent`);
  save(`${id}/light.png`, o.light);
  save(`${id}/dark.png`, o.dark);
  save(`${id}/frame.png`, o.frame);
  const framed = board(o, true);
  save(`${id}/preview.png`, framed);
  console.log(`${id}: mean L* light ${mean(o.light).toFixed(0)}, dark ${mean(o.dark).toFixed(0)} (diff ${(mean(o.light) - mean(o.dark)).toFixed(0)}, need >=12)`);
  cards.push({ o, framed: b64(framed), corner: b64(crop(o.frame, 0, 0, 100, 100)), light: b64(o.light), dark: b64(o.dark), phone: b64(board(o, false)) });
}
const html = `<!doctype html><meta charset="utf-8"><title>Sakura C: texture board</title>
<body style="font:14px/1.5 system-ui;background:#fff7f9;color:#3a1426;margin:20px;max-width:1500px">
<h1 style="margin:0 0 4px">Sakura C: ô có texture, khung nổi với cành anh đào quấn</h1>
<p style="max-width:900px;margin:0 0 16px">Hai cành (một to, một nhỏ) quấn vào nhau chạy quanh thành khung, mỗi chỗ giao nhau cành này đè lên cành kia, hoa và lá có bóng đổ nên nổi khối. Ô dùng texture mịn không có họa tiết lặp rõ.</p>
<div style="display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start">
${cards.map((c) => `<div><h2 style="font-size:18px;margin:0">${c.o.name}</h2><p style="margin:0 0 8px;max-width:360px">${c.o.note}</p>${img(c.framed)}</div>`).join('')}
</div>
<h2>Cận cảnh góc khung (4x) và texture ô (4x)</h2>
<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">${cards.map((c) => `<div>${img(c.corner, 4)}</div><div style="display:flex;flex-direction:column;gap:8px">${img(c.light, 4)}${img(c.dark, 4)}</div>`).join('')}</div>
<h2>Bản điện thoại (320px, không khung)</h2>
<div style="display:flex;gap:16px;flex-wrap:wrap">${cards.map((c) => img(c.phone)).join('')}</div>
</body>`;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('wrote', out);
