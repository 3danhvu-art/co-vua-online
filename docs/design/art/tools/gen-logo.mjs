// Logo demos for WeirdChess (3 directions). Run from the repo root:
//   node docs/design/art/tools/gen-logo.mjs
// Writes docs/design/art/logo/{a-vector,b-pixel,c-badge}/ (SVG for A and C, PNG for B).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';
import { drawLayer } from './vector.mjs';
import { PIECES } from './shapes.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '..', 'logo');
const w = (rel, data) => {
  const f = path.join(out, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, data);
};

const INK = '#3a2a1c';
const HONEY = '#f2c14e';
const HONEY_H = '#ffe9a6';
const HONEY_S = '#c8902a';
const IVORY = '#f0e6cc';
const WOOD = '#9a6a3e';

// ---------- constructed stroke letters (box 100 x 140, stroke 22, round caps) ----------
const LET = {
  W: { adv: 100, d: 'M0,0 L25,140 L50,50 L75,140 L100,0' },
  E: { adv: 80, d: 'M80,0 H0 V140 H80 M0,70 H62' },
  I: { adv: 0, d: 'M0,0 V140' },
  R: { adv: 82, d: 'M0,140 V0 H50 A35,35 0 0 1 50,70 H0 M44,70 L82,140' },
  D: { adv: 82, d: 'M0,0 V140 H30 A52,70 0 0 0 30,0 Z' },
  C: { adv: 86, d: 'M86,28 A46,70 0 1 0 86,112' },
  H: { adv: 80, d: 'M0,0 V140 M80,0 V140 M0,70 H80' },
  S: { adv: 80, d: 'M80,24 C80,-12 0,-12 0,36 C0,74 80,66 80,106 C80,152 0,152 0,116' },
};
// returns { svg, width, height } in px for text height `h`
function wordmark(str, h, color, sw = 22, gap = 26, colorAt) {
  const s = h / 140;
  let x = sw / 2;
  const parts = [];
  [...str].forEach((ch, i) => {
    const L = LET[ch];
    parts.push(`<path d="${L.d}" transform="translate(${(x * s).toFixed(2)},${(sw / 2) * s}) scale(${s.toFixed(4)})" stroke="${colorAt ? colorAt(i) : color}"/>`);
    x += L.adv + sw + gap + (i === 4 ? gap : 0);
  });
  const width = (x - gap - sw / 2 + sw / 2) * s;
  return {
    svg: `<g fill="none" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${parts.join('')}</g>`,
    width,
    height: (140 + sw) * s,
  };
}
const svgDoc = (vw, vh, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}" role="img"><title>${title}</title>${body}</svg>\n`;

// =====================================================================
// A: vector minimal. "W drawn as a knight's tour": four L-hops make a W.
// =====================================================================
function symbolA() {
  const T = 44; // one board square
  const gx = (256 - 5 * T) / 2;
  const gy = (256 - 3 * T) / 2;
  const land = [[0, 0], [1, 2], [2, 0], [3, 2], [4, 0]];
  let sq = '';
  for (let c = 0; c < 5; c++)
    for (let r = 0; r < 3; r++) {
      const hit = land.some(([a, b]) => a === c && b === r);
      if (!hit) sq += `<rect x="${gx + c * T}" y="${gy + r * T}" width="${T}" height="${T}" fill="${(c + r) % 2 ? '#4a3826' : '#3a2a1c'}"/>`;
    }
  const ctr = ([c, r]) => [gx + c * T + T / 2, gy + r * T + T / 2];
  const pts = land.map(ctr);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
  const nodes = land.map(([c, r]) => `<rect x="${gx + c * T + 5}" y="${gy + r * T + 5}" width="${T - 10}" height="${T - 10}" rx="7" fill="${HONEY}"/>`).join('');
  return `<rect width="256" height="256" rx="56" fill="${INK}"/><clipPath id="t"><rect width="256" height="256" rx="56"/></clipPath><g clip-path="url(#t)">${sq}</g><path d="${line}" fill="none" stroke="${HONEY}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>${nodes}`;
}
{
  const sym = symbolA();
  w('a-vector/symbol.svg', svgDoc(256, 256, sym, 'WeirdChess symbol A'));
  const wm = wordmark('WEIRDCHESS', 64, INK);
  const gapX = 40;
  const vw = Math.ceil(256 + gapX + wm.width);
  w('a-vector/lockup.svg', svgDoc(vw, 256, `${sym}<g transform="translate(${256 + gapX},${(256 - wm.height) / 2})">${wm.svg}</g>`, 'WeirdChess lockup A'));
}

// =====================================================================
// C: conventional chess badge: knight silhouette in a round badge + wordmark.
// =====================================================================
function knightSil(color, scale, tx, ty, eye) {
  const n = [[50, 14], [55, 3], [62, 13], [72, 22], [79, 37], [81, 54], [78, 68], [75, 76], [29, 76], [32, 67], [41, 59], [47, 53], [42, 52], [33, 55], [23, 57], [15, 52], [14, 45], [19, 38], [29, 28], [40, 19]];
  const pts = n.map((p) => p.join(',')).join(' ');
  return `<g transform="translate(${tx},${ty}) scale(${scale})"><g fill="${color}" stroke="${color}" stroke-width="3" stroke-linejoin="round"><polygon points="${pts}"/><rect x="17" y="80" width="66" height="13" rx="5"/><rect x="24" y="73" width="52" height="9" rx="3"/></g><circle cx="44" cy="31" r="4.2" fill="${eye}"/></g>`;
}
function badgeC() {
  return `<circle cx="128" cy="128" r="124" fill="${INK}"/><circle cx="128" cy="128" r="112" fill="${HONEY}"/><circle cx="128" cy="128" r="98" fill="none" stroke="${INK}" stroke-width="4"/>${knightSil(INK, 1.7, 43, 40, HONEY)}`;
}
{
  const badge = badgeC();
  w('c-badge/symbol.svg', svgDoc(256, 256, badge, 'WeirdChess symbol C'));
  const wm = wordmark('WEIRDCHESS', 52, INK, 28, 26, (i) => (i < 5 ? INK : WOOD));
  const vw = Math.ceil(Math.max(256, wm.width));
  const vh = Math.ceil(256 + 36 + wm.height);
  w('c-badge/lockup.svg', svgDoc(vw, vh, `<g transform="translate(${(vw - 256) / 2},0)">${badge}</g><g transform="translate(${(vw - wm.width) / 2},${256 + 36})">${wm.svg}</g>`, 'WeirdChess lockup C'));
}

// =====================================================================
// B: pixel logo (game style): ivory knight with sparks + 5x7 pixel wordmark.
// =====================================================================
const GL = {
  W: ['X...X', 'X...X', 'X...X', 'X.X.X', 'X.X.X', 'XX.XX', 'X...X'],
  E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  I: ['XXX', '.X.', '.X.', '.X.', '.X.', '.X.', 'XXX'],
  R: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
  D: ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
  C: ['.XXXX', 'X....', 'X....', 'X....', 'X....', 'X....', '.XXXX'],
  H: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
};
const SPARK = ['...X...', '...X...', '..XXX..', 'XXXXXXX', '..XXX..', '...X...', '...X...'];
function pixelLogo({ scale = 1 } = {}) {
  const W_ = 72, H_ = 68;
  const c = new Canvas(W_, H_);
  // knight (default set shape, ivory) with a honey spark: "weird" magic
  const kn = drawLayer(new Canvas(40, 40), { ...PIECES.n, tones: { H: '#fffdf6', B: IVORY, S: '#d2c3a0', o: '#35302a' }, outline: 2 }, { m: 3 });
  const kx = 16, ky = 1;
  const stamp = (rows, x0, y0, fill, outlineCol) => {
    const on = new Set();
    rows.forEach((r, y) => [...r].forEach((ch, x) => ch === 'X' && on.add(`${x},${y}`)));
    for (const k of on) {
      const [x, y] = k.split(',').map(Number);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!on.has(`${x + dx},${y + dy}`)) c.set(x0 + x + dx, y0 + y + dy, outlineCol);
    }
    for (const k of on) {
      const [x, y] = k.split(',').map(Number);
      c.set(x0 + x, y0 + y, fill(x, y));
    }
  };
  c.blit(kn, kx, ky);
  stamp(SPARK, 52, 4, (x, y) => (x + y < 6 ? HONEY_H : HONEY), INK);
  stamp(SPARK.slice(1, 6).map((r) => r.slice(1, 6)), 8, 24, () => HONEY, INK);
  // wordmark: two lines so outlines never merge
  const T = new Map(), SH = new Map();
  const line = (str, y0, fill, shade) => {
    const letters = [...str];
    const widths = letters.map((ch) => GL[ch][0].length);
    const total = widths.reduce((a, b) => a + b, 0) + (letters.length - 1);
    let x0 = Math.floor((W_ - total) / 2);
    letters.forEach((ch, i) => {
      GL[ch].forEach((row, y) => [...row].forEach((v, x) => {
        if (v === 'X') {
          T.set(`${x0 + x},${y0 + y}`, fill);
          SH.set(`${x0 + x},${y0 + y + 1}`, shade);
        }
      }));
      x0 += widths[i] + 1;
    });
  };
  line('WEIRD', 46, HONEY, HONEY_S);
  line('CHESS', 57, '#fffdf6', '#d2c3a0');
  const all = new Set([...T.keys(), ...SH.keys()]);
  for (const k of all) {
    const [x, y] = k.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!all.has(`${x + dx},${y + dy}`)) c.set(x + dx, y + dy, INK);
  }
  for (const [k, col] of SH) { const [x, y] = k.split(',').map(Number); c.set(x, y, col); }
  for (const [k, col] of T) { const [x, y] = k.split(',').map(Number); c.set(x, y, col); }
  return c;
}
{
  const c = pixelLogo();
  w('b-pixel/logo.png', c.png());
  // app icon: knight + spark on a honey tile (32x32 native: knight 40 shrunk not allowed, so 48x48 tile)
  const t = new Canvas(48, 48);
  t.rect(0, 0, 47, 47, HONEY);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (Math.min(x, y, 47 - x, 47 - y) < 2) t.set(x, y, INK);
  const kn = drawLayer(new Canvas(40, 40), { ...PIECES.n, tones: { H: '#fffdf6', B: IVORY, S: '#d2c3a0', o: '#35302a' }, outline: 2 }, { m: 3 });
  t.blit(kn, 4, 5);
  w('b-pixel/icon.png', t.png());
}
console.log('logo demos written to', out);
