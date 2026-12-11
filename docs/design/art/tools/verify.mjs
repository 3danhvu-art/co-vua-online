// Checks web/public/art against the hand-off spec: names, native sizes, binary alpha,
// transparent corners/hole where required. Run: node docs/design/art/tools/verify.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const art = path.join(root, 'web', 'public', 'art');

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
      if (d[8] !== 8 || d[9] !== 6) throw new Error('not 8-bit RGBA');
    }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) px.set(raw.subarray(y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1)), y * w * 4);
  return { w, h, px };
}

const spec = {
  pieces: { codes: ['wp', 'wn', 'wb', 'wr', 'wq', 'wk', 'bp', 'bn', 'bb', 'br', 'bq', 'bk'], size: [40, 40] },
  board: { codes: ['light', 'dark', 'frame'], size: [40, 40], override: { frame: [360, 360] } },
  cards: { codes: ['teleport', 'shield', 'freeze', 'revive', 'back'], size: [48, 64] },
  icons: {
    codes: ['range', 'block', 'slow', 'drag', 'fur', 'boots', 'blizzard', 'shield', 'break', 'jump', 'boom', 'confident', 'zombie', 'castle', 'struggle', 'quick', 'fear', 'bash', 'ice', 'lava', 'portal'],
    size: [24, 24],
  },
  'icons/small': { codes: ['shield', 'break', 'jump', 'boom', 'confident', 'zombie', 'castle', 'struggle', 'quick', 'fear', 'bash'], size: [12, 12] },
};

let bad = 0;
const fail = (m) => {
  bad++;
  console.error('FAIL', m);
};
let count = 0;
for (const [dir, { codes, size, override }] of Object.entries(spec)) {
  const present = fs.readdirSync(path.join(art, dir)).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4));
  for (const extra of present.filter((n) => !codes.includes(n))) fail(`${dir}/${extra}.png is not in the spec`);
  for (const code of codes) {
    const file = path.join(art, dir, code + '.png');
    if (!fs.existsSync(file)) {
      fail(`missing ${dir}/${code}.png`);
      continue;
    }
    count++;
    const { w, h, px } = decode(file);
    const [ew, eh] = (override && override[code]) || size;
    if (w !== ew || h !== eh) fail(`${dir}/${code}.png is ${w}x${h}, expected ${ew}x${eh}`);
    let opaque = 0;
    for (let i = 3; i < px.length; i += 4) {
      if (px[i] !== 0 && px[i] !== 255) {
        fail(`${dir}/${code}.png has semi-transparent pixels`);
        break;
      }
      if (px[i] === 255) opaque++;
    }
    const a = (x, y) => px[(y * w + x) * 4 + 3];
    if (dir === 'pieces' && (a(0, 0) !== 0 || a(w - 1, h - 1) !== 0 || opaque < 200)) fail(`${code} should be transparent at corners and non-empty`);
    if (code === 'frame' && (a(180, 180) !== 0 || a(20, 20) !== 0 || a(339, 339) !== 0 || a(0, 0) === 0)) fail('frame hole must be transparent (20..339)');
    if (dir === 'board' && code !== 'frame' && opaque !== w * h) fail(`${code} tile must be fully opaque`);
    if (dir.startsWith('icons') && opaque < (dir === 'icons' ? 60 : 30)) fail(`${code} icon looks empty`);
    // pieces must stay inside the cell with a margin so highlight/outline never clip
    if (dir === 'pieces') for (let y = 0; y < h; y++) for (const x of [0, w - 1]) if (a(x, y) !== 0) fail(`${code} touches the cell edge at (${x},${y})`);
  }
}
console.log(bad ? `${bad} problem(s)` : `OK: ${count} files match the spec`);
process.exit(bad ? 1 : 0);
