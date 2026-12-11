// Sakura skin: three demo directions (no effects yet). Writes only to docs/design/art/skins/sakura/.
//   A "pieces"  : detailed blossom pieces, plain board
//   B "board"   : detailed blossom board and frame, pieces only recoloured + small pattern
//   C "redrawn" : new piece designs (flower pawn, pagoda rook, bud bishop, blossom-mane knight, bloom queen, tree king)
// Run from the repo root: node docs/design/art/tools/gen-sakura.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';
import { PAL, pieceA, pieceB, pieceC, tilePlain, tilePetals, frame, FR, PIECE_ORDER } from './sakura-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const out = path.join(root, 'docs', 'design', 'art', 'skins', 'sakura');
const put = (rel, c) => {
  const f = path.join(out, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
};

// ---------------- compose ----------------
const SETS = {
  a: {
    name: 'A. Blossom pieces',
    note: 'Pieces carry the detail: pink blossoms, petal collar, flowered crown balls. Board stays plain pink on plum wood.',
    piece: pieceA,
    light: tilePlain('#ffeef2'),
    dark: tilePlain('#f2b2c8'),
    frame: frame(FR.plum, { studs: 'round' }),
  },
  b: {
    name: 'B. Blossom board',
    note: 'The board carries the detail: scattered petals on every square, a flowering branch around the frame, blossom corners. Pieces only recoloured, with a pink collar and one petal dot.',
    piece: pieceB,
    light: tilePetals('#fff3f5', '#ffc9da', '#f08fb0', 3),
    dark: tilePetals('#f1a3bd', '#ffd3e2', '#d9718f', 8),
    frame: frame(FR.rose, { branches: true, studs: 'blossom' }),
  },
  c: {
    name: 'C. Redrawn pieces',
    note: 'New piece designs: flower pawn, pagoda rook, bud bishop, horse with a blossom mane, bloom queen, cherry-tree king. Board is calm and plain.',
    piece: pieceC,
    light: tilePlain('#fdf0f1'),
    dark: tilePlain('#dba2bd'),
    frame: frame(FR.plum, { studs: 'round' }),
  },
};

// 1.e4 e5 2.Nf3 Nc6 3.Bb5
const POS = ['r.bqkbnr', 'pppp.ppp', '..n.....', '.B..p...', '....P...', '.....N..', 'PPPP.PPP', 'RNBQK..R'];
function boardImg(set, pieces, framed) {
  const off = framed ? 20 : 0;
  const c = new Canvas(320 + 2 * off, 320 + 2 * off);
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      c.blit((r + f) % 2 === 0 ? set.light : set.dark, off + f * 40, off + r * 40);
      const ch = POS[r][f];
      if (ch !== '.') c.blit(pieces[(ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase()], off + f * 40, off + r * 40);
    }
  if (framed) c.blit(set.frame, 0, 0);
  return c;
}
const lstar = (hexc) => {
  const n = parseInt(hexc.slice(1), 16);
  const lin = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
};

const page = [];
for (const [id, set] of Object.entries(SETS)) {
  const pieces = {};
  for (const side of ['w', 'b']) for (const t of PIECE_ORDER) pieces[side + t] = set.piece(t, side);
  for (const [k, v] of Object.entries(pieces)) put(`${id}/pieces/${k}.png`, v);
  put(`${id}/light.png`, set.light);
  put(`${id}/dark.png`, set.dark);
  put(`${id}/frame.png`, set.frame);
  const framed = boardImg({ ...set }, pieces, true);
  const phone = boardImg({ ...set }, pieces, false);
  put(`${id}/board.png`, framed);
  put(`${id}/board-phone.png`, phone);
  const strip = new Canvas(40 * 12, 40);
  ['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp'].forEach((k, i) => strip.blit(pieces[k], i * 40, 0));
  put(`${id}/strip.png`, strip);
  const wL = lstar(PAL.body.w.B);
  const bL = lstar(PAL.body.b.B);
  const sL = lstar(id === 'b' ? '#fff3f5' : id === 'a' ? '#ffeef2' : '#fdf0f1');
  const sD = lstar(id === 'b' ? '#f3a9c1' : id === 'a' ? '#f2b2c8' : '#dba2bd');
  console.log(`${id}: white body L*=${wL.toFixed(0)}, black body L*=${bL.toFixed(0)} (diff ${(wL - bL).toFixed(0)}, need >=35); squares L* ${sL.toFixed(0)} / ${sD.toFixed(0)} (diff ${(sL - sD).toFixed(0)}, need >=12)`);
  page.push({ id, set, framed: framed.png().toString('base64'), phone: phone.png().toString('base64'), strip: strip.png().toString('base64') });
}

// current default set for comparison
const defStrip = new Canvas(40 * 12, 40);
['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp'].forEach((k, i) => {
  const f = path.join(root, 'web', 'public', 'art', 'pieces', `${k}.png`);
  // decode via the generator's own pieces is unnecessary: embed the PNG file directly in the page instead
  void i;
  void f;
});
const defImgs = ['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp'].map((k) => fs.readFileSync(path.join(root, 'web', 'public', 'art', 'pieces', `${k}.png`)).toString('base64'));

const img = (b64, z = 1) => `<img src="data:image/png;base64,${b64}" style="image-rendering:pixelated;zoom:${z};display:block">`;
const html = `<!doctype html><meta charset="utf-8"><title>Sakura skin: 3 directions</title>
<body style="font:14px/1.5 system-ui;background:#fff7f9;color:#3a1426;margin:20px;max-width:1500px">
<h1 style="margin:0 0 4px">Sakura: three directions (no effects yet)</h1>
<p style="margin:0 0 16px;max-width:900px">Mood: dreamy and healing, a calm contrast to the battle and survival feel of the rest of the game. Light base theme, pink on plum. Same position in all three (1.e4 e5 2.Nf3 Nc6 3.Bb5), framed board at its real size (360px). Sources: <code>docs/design/art/skins/sakura/&lt;a|b|c&gt;/</code>.</p>
<div style="display:flex;gap:20px;flex-wrap:wrap;align-items:flex-start">
${page.map((p) => `<div style="width:360px"><h2 style="font-size:18px;margin:0 0 4px">${p.set.name}</h2><p style="margin:0 0 8px;min-height:64px">${p.set.note}</p>${img(p.framed)}</div>`).join('')}
</div>
<h2>Pieces at 3x (king, queen, rook, bishop, knight, pawn; white then black)</h2>
<div style="background:#ffeef2;padding:8px;display:inline-block"><b>Current default set</b><div style="display:flex">${defImgs.map((b) => img(b, 2)).join('')}</div></div>
${page.map((p) => `<div style="background:#ffeef2;padding:8px;margin-top:8px;display:inline-block"><b>${p.set.name}</b>${img(p.strip, 2)}</div>`).join('<br>')}
<h2>Same set on a phone (320px board, no frame)</h2>
<div style="display:flex;gap:20px;flex-wrap:wrap">${page.map((p) => `<div>${img(p.phone)}</div>`).join('')}</div>
</body>`;
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('wrote', out);
