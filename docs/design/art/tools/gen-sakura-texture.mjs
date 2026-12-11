// Sakura skin, direction C: textured squares + a relief frame where two cherry branches twine around the rail.
// Two options to compare. Writes only docs/design/art/skins/sakura/texture/<one|two>/ and .../texture/index.html.
// Run from the repo root: node docs/design/art/tools/gen-sakura-texture.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';
import { PIECE_ORDER, pieceC } from './sakura-lib.mjs';
import { washi, linen, pearl, marble, relief, FRAMES, holeClear } from './sakura-texture-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const out = path.join(root, 'docs', 'design', 'art', 'skins', 'sakura', 'texture');
const save = (rel, c) => {
  const f = path.join(out, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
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
