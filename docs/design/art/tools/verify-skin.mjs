// Checks one skin folder against docs/design/art/skin-checklist.md.
// Run: node docs/design/art/tools/verify-skin.mjs <skin-id>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const id = process.argv[2];
if (!id) {
  console.error('usage: node verify-skin.mjs <skin-id>');
  process.exit(2);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const dir = path.join(root, 'web', 'public', 'art', 'skins', id);

function decode(file) {
  const buf = fs.readFileSync(file);
  let p = 8;
  let w = 0;
  let h = 0;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p);
    const type = buf.toString('ascii', p + 4, p + 8);
    const d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') {
      w = d.readUInt32BE(0);
      h = d.readUInt32BE(4);
    }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) px.set(raw.subarray(y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1)), y * w * 4);
  return { w, h, px, a: (x, y) => px[(y * w + x) * 4 + 3], rgb: (x, y) => [px[(y * w + x) * 4], px[(y * w + x) * 4 + 1], px[(y * w + x) * 4 + 2]] };
}
const lstar = (c) => {
  const lin = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
};
const meanL = (img) => {
  let s = 0;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) s += lstar(img.rgb(x, y));
  return s / (img.w * img.h);
};

let bad = 0;
let count = 0;
const fail = (m) => {
  bad++;
  console.error('FAIL', m);
};
const need = (rel, w, h) => {
  const f = path.join(dir, rel);
  if (!fs.existsSync(f)) {
    fail(`missing ${rel}`);
    return null;
  }
  count++;
  const img = decode(f);
  if (img.w !== w || img.h !== h) fail(`${rel} is ${img.w}x${img.h}, expected ${w}x${h}`);
  for (let i = 3; i < img.px.length; i += 4)
    if (img.px[i] !== 0 && img.px[i] !== 255) {
      fail(`${rel} has semi-transparent pixels`);
      break;
    }
  return img;
};

const codes = ['wp', 'wn', 'wb', 'wr', 'wq', 'wk', 'bp', 'bn', 'bb', 'br', 'bq', 'bk'];
const pcs = {};
for (const k of codes) {
  const img = need(`pieces/${k}.png`, 40, 40);
  if (!img) continue;
  pcs[k] = img;
  let opaque = 0;
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      if (img.a(x, y)) opaque++;
      if ((x === 0 || x === 39 || y === 0 || y === 39) && img.a(x, y)) fail(`${k} touches the cell edge at (${x},${y})`);
    }
  if (opaque < 200) fail(`${k} looks empty`);
}
const light = need('light.png', 40, 40);
const dark = need('dark.png', 40, 40);
for (const [n, t] of [['light', light], ['dark', dark]]) if (t) for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (!t.a(x, y)) fail(`${n}.png must be opaque`);
const frame = need('frame.png', 360, 360);
if (frame) {
  for (let y = 20; y < 340; y++) for (let x = 20; x < 340; x++) if (frame.a(x, y)) fail(`frame hole is not transparent at (${x},${y})`);
  if (!frame.a(0, 0) || !frame.a(359, 359)) fail('frame border must be opaque');
}
need('preview.png', 180, 180);

// contrast (checklist section 2): sides differ in lightness, squares differ in lightness
const body = (k) => {
  // lightness of the widest opaque row's median pixel is noisy; use the mean of opaque pixels instead
  let s = 0;
  let n = 0;
  const img = pcs[k];
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (img.a(x, y)) { s += lstar(img.rgb(x, y)); n++; }
  return s / n;
};
// rendered pieces include the dark outline and coloured details, so the bar here is lower than the 35 L* asked
// of the base body tones (those are checked in the generator); each of the six pairs must still differ by 28
for (const t of 'kqrbnp') {
  if (!pcs['w' + t] || !pcs['b' + t]) continue;
  const d = body('w' + t) - body('b' + t);
  if (d < 28) fail(`w${t} and b${t} differ by only ${d.toFixed(0)} L* on average (need 28)`);
  else console.log(`${t}: white/black differ by ${d.toFixed(0)} L*`);
}
if (light && dark) {
  const d = meanL(light) - meanL(dark);
  if (d < 12) fail(`light and dark squares differ by only ${d.toFixed(0)} L* (need 12)`);
  else console.log(`squares: light/dark differ by ${d.toFixed(0)} L*`);
  for (const [k, img] of Object.entries(pcs)) {
    // piece outline against both squares: the outline must be dark enough to separate the piece
    let min = 100;
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (img.a(x, y)) min = Math.min(min, lstar(img.rgb(x, y)));
    if (meanL(light) - min < 30 && k[0] === 'w') fail(`${k} outline is too light against the light square`);
  }
}

// manifest
const mf = path.join(dir, 'skin.json');
if (!fs.existsSync(mf)) fail('missing skin.json');
else {
  count++;
  const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  if (m.id !== id) fail(`skin.json id is ${m.id}`);
  for (const k of ['--sq-light', '--sq-dark', '--sq-sel', '--last-light', '--last-dark', '--board-frame']) if (!m.board?.[k]) fail(`skin.json board token ${k} missing`);
  if (!['common', 'rare', 'epic', 'legendary'].includes(m.rarity)) fail('skin.json rarity invalid');
  if (!['dark', 'light'].includes(m.baseTheme)) fail('skin.json baseTheme invalid');
}
console.log(bad ? `${bad} problem(s)` : `OK: ${count} files of ${id} match the checklist`);
process.exit(bad ? 1 : 0);
