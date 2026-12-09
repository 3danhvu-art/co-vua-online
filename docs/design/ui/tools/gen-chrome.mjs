// WeirdChess UI chrome generator (AI 1). Pixel-art frames for 9-slice `border-image`,
// drawn at native size; CSS shows them at x2 with image-rendering: pixelated.
// Reference look: SpriteCook concept 1ad5a888 (Dark Fantasy Arena), project brief (Cozy Board).
// Run: node docs/design/ui/tools/gen-chrome.mjs  -> web/public/ui/chrome/<theme>/*.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from '../../art/tools/pixel.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const out = (theme, name, c) => {
  const dir = path.join(root, 'web/public/ui/chrome', theme);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${name}.png`), c.png());
};

// Deterministic noise for wood grain.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const THEMES = {
  dark: {
    outline: '#07040a', fill: '#1b1419', fill2: '#241a20', inner: '#110b10',
    wood: ['#2a1d17', '#3a2a22', '#4a372a'], brass: ['#4a3526', '#6b4e35', '#9a7448'], gold: ['#8a5a10', '#e8b04a', '#ffe19a'],
    rivet: ['#3a2a22', '#c98a2b', '#ffe19a'], shadow: '#050305', ribbon: ['#2a1420', '#4a2233', '#6a3247'],
    slot: '#0e0a0e', slotEdge: '#3a2a22', boardWood: ['#1f1612', '#2a1f1a', '#4a372a', '#6b4e35'],
    cardFill: '#241a20', stitch: null,
  },
  light: {
    outline: '#4a3426', fill: '#fff8ea', fill2: '#f7ecd6', inner: '#eadcbf',
    wood: ['#7a5032', '#9a6a42', '#b9845a'], brass: ['#7a5032', '#9a6a42', '#b9845a'], gold: ['#a8402a', '#d0603f', '#f08a5c'],
    rivet: ['#7a5032', '#c98a5b', '#f6d7a8'], shadow: '#4a3426', ribbon: ['#4e7a33', '#6ba34a', '#8cc46a'],
    slot: '#f4ead5', slotEdge: '#4a3426', boardWood: ['#7a5032', '#9a6a42', '#b9845a', '#d9a878'],
    cardFill: '#fffdf6', stitch: '#e6d2ad',
  },
};

/** Rectangle outline ring at inset i. */
function ring(c, i, col, w = c.w, h = c.h) {
  for (let x = i; x < w - i; x++) { c.set(x, i, col); c.set(x, h - 1 - i, col); }
  for (let y = i; y < h - i; y++) { c.set(i, y, col); c.set(w - 1 - i, y, col); }
}
/** Bevelled ring: top/left light, bottom/right dark. */
function bevel(c, i, hi, lo, w = c.w, h = c.h) {
  for (let x = i; x < w - i; x++) { c.set(x, i, hi); c.set(x, h - 1 - i, lo); }
  for (let y = i; y < h - i; y++) { c.set(i, y, hi); c.set(w - 1 - i, y, lo); }
}
function cutCorners(c, r, h = c.h) {
  for (let k = 0; k < r; k++)
    for (let j = 0; j < r - k; j++) {
      for (const [x, y] of [[k, j], [c.w - 1 - k, j], [k, h - 1 - j], [c.w - 1 - k, h - 1 - j]]) c.set(x, y, [0, 0, 0, 0]);
    }
}
function rivet(c, x, y, t) {
  c.set(x, y, t.rivet[1]); c.set(x + 1, y, t.rivet[1]); c.set(x, y + 1, t.rivet[0]); c.set(x + 1, y + 1, t.rivet[0]);
  c.set(x, y, t.rivet[2]);
}

/* ---------- Panel: 32x32, slice 10 ---------- */
function panel(t, theme, active) {
  const S = 32;
  const c = new Canvas(S, S + (theme === 'light' ? 2 : 0));
  const H = S;
  c.rect(0, 0, S - 1, H - 1, t.fill);
  if (theme === 'dark') {
    ring(c, 0, t.outline, S, H);
    // wood band (2px) with grain
    for (let i = 1; i <= 3; i++) ring(c, i, t.wood[1], S, H);
    for (let n = 0; n < 40; n++) {
      const edge = n % 4, p = 2 + Math.floor(rnd() * (S - 4)), d = 1 + Math.floor(rnd() * 3);
      const [x, y] = edge === 0 ? [p, d] : edge === 1 ? [p, H - 1 - d] : edge === 2 ? [d, p] : [S - 1 - d, p];
      c.set(x, y, rnd() < 0.5 ? t.wood[0] : t.wood[2]);
    }
    bevel(c, 1, t.wood[2], t.wood[0], S, H);
    // brass trim line
    bevel(c, 4, active ? t.gold[2] : t.brass[2], active ? t.gold[0] : t.brass[0], S, H);
    ring(c, 5, active ? t.gold[1] : t.brass[1], S, H);
    bevel(c, 5, active ? t.gold[2] : t.brass[2], active ? t.gold[1] : t.brass[1], S, H);
    ring(c, 6, t.inner, S, H);
    // corner brackets (L, 6px) + rivets
    const br = active ? t.gold : t.brass;
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const ox = sx > 0 ? 0 : S - 1, oy = sy > 0 ? 0 : H - 1;
      for (let k = 0; k < 8; k++) {
        c.set(ox + sx * k, oy, br[1]); c.set(ox, oy + sy * k, br[1]);
        c.set(ox + sx * k, oy + sy, k < 7 ? br[2] : br[1]); c.set(ox + sx, oy + sy * k, k < 7 ? br[2] : br[1]);
      }
      c.set(ox + sx * 8, oy, t.outline); c.set(ox, oy + sy * 8, t.outline);
      rivet(c, ox + (sx > 0 ? 2 : -3), oy + (sy > 0 ? 2 : -3), t);
    }
    if (active) { c.set(7, 7, t.gold[2]); c.set(S - 8, 7, t.gold[2]); }
  } else {
    // Cozy card: rounded 3px, 1px outline, cream body, stitched inner line, hard shadow below
    c.rect(0, 0, S - 1, H + 1, [0, 0, 0, 0]);
    c.rect(1, 2, S - 2, H + 1, t.shadow);
    c.rect(0, 0, S - 1, H - 1, active ? t.gold[1] : t.outline);
    c.rect(1, 1, S - 2, H - 2, active ? t.gold[1] : t.outline);
    c.rect(2, 2, S - 3, H - 3, t.fill);
    for (let x = 3; x < S - 3; x++) c.set(x, 2, '#fffdf6');
    for (let x = 3; x < S - 3; x++) c.set(x, H - 3, t.inner);
    // stitch line
    for (let x = 5; x < S - 5; x++) if (x % 3 !== 0) { c.set(x, 5, t.stitch); c.set(x, H - 6, t.stitch); }
    for (let y = 5; y < H - 5; y++) if (y % 3 !== 0) { c.set(5, y, t.stitch); c.set(S - 6, y, t.stitch); }
    if (active) for (let x = 2; x < S - 2; x++) c.set(x, 2, t.gold[2]);
    // rounded corners
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [S - 1, 0], [S - 2, 0], [S - 1, 1], [0, H - 1], [1, H - 1], [0, H - 2], [S - 1, H - 1], [S - 2, H - 1], [S - 1, H - 2]]) c.set(x, y, [0, 0, 0, 0]);
    for (const [x, y] of [[0, H], [0, H + 1], [1, H + 1], [S - 1, H], [S - 1, H + 1], [S - 2, H + 1]]) c.set(x, y, [0, 0, 0, 0]);
    c.set(2, 2, active ? t.gold[1] : t.outline); c.set(S - 3, 2, active ? t.gold[1] : t.outline);
    c.set(2, H - 3, active ? t.gold[1] : t.outline); c.set(S - 3, H - 3, active ? t.gold[1] : t.outline);
  }
  return c;
}

/* ---------- Slot (name/clock plate, inputs): 12x12, slice 4 ---------- */
function slot(t, theme) {
  const c = new Canvas(12, 12);
  c.rect(0, 0, 11, 11, t.slot);
  ring(c, 0, theme === 'dark' ? t.slotEdge : t.outline);
  bevel(c, 1, theme === 'dark' ? '#050305' : '#e6d7b8', theme === 'dark' ? '#2a1f1a' : '#fffdf6');
  cutCorners(c, 1);
  return c;
}

/* ---------- Button: 16x16 (+2 depth), slice 5. normal / primary / danger ---------- */
function button(t, theme, kind) {
  const H = 16, c = new Canvas(16, H + 2);
  const body = kind === 'primary' ? (theme === 'dark' ? t.gold : ['#4e7a33', '#6ba34a', '#9ccf7a']) : kind === 'danger' ? (theme === 'dark' ? ['#4a1410', '#3a1e1c', '#6a2a22'] : ['#c9b79a', '#fff8ea', '#fffdf6']) : theme === 'dark' ? ['#1a1216', '#2e2128', '#4a3640'] : ['#e6d7b8', '#fff8ea', '#fffdf6'];
  const edge = theme === 'dark' ? (kind === 'primary' ? '#5a3a0c' : t.outline) : t.outline;
  c.rect(0, 2, 15, H + 1, theme === 'dark' ? '#050305' : t.shadow);
  c.rect(0, 0, 15, H - 1, edge);
  c.rect(1, 1, 14, H - 2, body[1]);
  for (let x = 1; x < 15; x++) { c.set(x, 1, body[2]); c.set(x, H - 2, body[0]); }
  for (let y = 1; y < H - 1; y++) { c.set(1, y, body[2]); c.set(14, y, body[0]); }
  if (theme === 'dark' && kind !== 'primary') { c.set(2, 2, t.brass[2]); c.set(13, 2, t.brass[1]); c.set(2, H - 3, t.brass[1]); c.set(13, H - 3, t.brass[1]); }
  if (kind === 'primary' && theme === 'dark') for (let x = 3; x < 13; x += 2) c.set(x, 2, '#fff3c4');
  for (const [x, y] of [[0, 0], [15, 0], [0, H + 1], [15, H + 1]]) c.set(x, y, [0, 0, 0, 0]);
  if (theme === 'light') { c.set(0, 1, [0, 0, 0, 0]); c.set(1, 0, [0, 0, 0, 0]); c.set(15, 1, [0, 0, 0, 0]); c.set(14, 0, [0, 0, 0, 0]); }
  return c;
}

/* ---------- Turn banner ribbon: 48x20, slice 0 18 0 18 (ends fixed, middle stretches) ---------- */
function banner(t, theme, mine, danger = false) {
  const W = 48, H = 20, c = new Canvas(W, H);
  const r = danger ? (theme === 'dark' ? ['#5a1410', '#a8302a', '#e0503e'] : ['#7a2414', '#c2412a', '#e0603f'])
    : mine ? (theme === 'dark' ? t.gold : t.ribbon) : (theme === 'dark' ? t.ribbon : ['#c9b79a', '#e6d7b8', '#f4ead5']);
  const edge = theme === 'dark' ? (mine ? t.gold[2] : t.brass[2]) : t.outline;
  // tails: darker folded ends with a V notch on the outside
  const tailEdge = theme === 'dark' ? '#050305' : t.outline;
  for (let y = 6; y <= 17; y++) for (let x = 0; x <= 8; x++) {
    const notch = x < 3 && Math.abs(y - 11.5) < 3 - x;
    const px = notch ? [0, 0, 0, 0] : (y === 6 || y === 17 || x === 0 ? tailEdge : r[0]);
    c.set(x, y, px); c.set(W - 1 - x, y, px);
  }
  for (const [x, y] of [[2, 9], [1, 10], [1, 13], [2, 14]]) { c.set(x, y, tailEdge); c.set(W - 1 - x, y, tailEdge); }
  // body
  c.rect(6, 1, W - 7, H - 4, edge);
  c.rect(7, 2, W - 8, H - 5, r[1]);
  for (let x = 7; x < W - 7; x++) { c.set(x, 2, r[2]); c.set(x, H - 5, r[0]); }
  // fold shadows
  for (let y = 4; y < H - 2; y++) { c.set(6, y, theme === 'dark' ? '#050305' : t.outline); c.set(W - 7, y, theme === 'dark' ? '#050305' : t.outline); }
  // diamonds
  for (const cx of [10, W - 11]) {
    const cy = 9;
    for (let d = 0; d <= 2; d++) for (let k = -d; k <= d; k++) { c.set(cx + k, cy - 2 + d, edge); c.set(cx + k, cy + 2 - d, edge); }
    c.set(cx, cy, theme === 'dark' ? '#fff3c4' : '#fffdf6');
  }
  return c;
}

/* ---------- Board frame: 40x40, slice 14 ---------- */
function boardFrame(t, theme) {
  const S = 40, B = 14, c = new Canvas(S, S);
  const [d0, d1, d2, d3] = t.boardWood;
  c.rect(0, 0, S - 1, S - 1, d1);
  // planks with grain, mitred corners
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const inBorder = x < B || y < B || x >= S - B || y >= S - B;
    if (!inBorder) { c.set(x, y, [0, 0, 0, 0]); continue; }
    const horiz = Math.min(y, S - 1 - y) < Math.min(x, S - 1 - x);
    const g = horiz ? (x * 7 + y * 31) % 11 : (y * 7 + x * 31) % 11;
    c.set(x, y, g === 0 ? d0 : g === 5 ? d2 : d1);
  }
  ring(c, 0, theme === 'dark' ? t.outline : t.outline);
  bevel(c, 1, d3, d0);
  bevel(c, 2, d2, d1);
  // inner lip
  ring(c, B - 1, theme === 'dark' ? '#07040a' : t.outline);
  bevel(c, B - 2, d0, d3);
  // mitre lines
  for (let k = 3; k < B - 2; k++) { c.set(k, k, d0); c.set(S - 1 - k, k, d0); c.set(k, S - 1 - k, d0); c.set(S - 1 - k, S - 1 - k, d0); }
  // brass corner caps with rivet
  const cap = theme === 'dark' ? t.brass : ['#7a5032', '#c98a5b', '#f6d7a8'];
  for (const [ox, oy] of [[2, 2], [S - 10, 2], [2, S - 10], [S - 10, S - 10]]) {
    c.rect(ox, oy, ox + 7, oy + 7, cap[1]);
    ring(new Canvas(1, 1), 0, cap[0]);
    for (let k = 0; k < 8; k++) { c.set(ox + k, oy, cap[2]); c.set(ox, oy + k, cap[2]); c.set(ox + k, oy + 7, cap[0]); c.set(ox + 7, oy + k, cap[0]); }
    rivet(c, ox + 3, oy + 3, t);
  }
  return c;
}

/* ---------- Divider ornament: 40x6, slice 0 18 0 18 ---------- */
function divider(t, theme) {
  const W = 40, c = new Canvas(W, 6);
  const line = theme === 'dark' ? t.brass[1] : t.stitch;
  for (let x = 0; x < W; x++) c.set(x, 3, line);
  const g = theme === 'dark' ? t.gold : t.gold;
  for (let d = 0; d <= 2; d++) for (let k = -d; k <= d; k++) { c.set(20 + k, 1 + d, g[1]); c.set(20 + k, 5 - d, g[1]); }
  c.set(20, 3, g[2]);
  c.set(15, 3, g[1]); c.set(25, 3, g[1]);
  return c;
}

/* ---------- Torch: 4 frames of 16x32 in a row ---------- */
function torch() {
  const c = new Canvas(64, 32);
  const flames = [
    ['......y.......', '.....yy.......', '.....yoy......', '....yooy......', '....yoooy.....', '...yooroy.....', '...yorroo.....', '...oorrro.....', '....orro......'],
    ['.......y......', '......yy......', '......yoy.....', '.....yooy.....', '....yooooy....', '....yoorooy...', '....oorrro....', '....orrro.....', '.....orr......'],
    ['.....y........', '.....yy.......', '....yooy......', '....yoooy.....', '...yoorooy....', '...yorrroo....', '...oorrrro....', '....orrro.....', '.....oro......'],
    ['......y.......', '......yy......', '.....yooy.....', '.....yoooy....', '....yoorooy...', '....oorrroo...', '....orrrro....', '.....orro.....', '.....oo.......'],
  ];
  const col = { y: '#ffe9a0', o: '#ff9a2a', r: '#e0402e' };
  flames.forEach((rows, f) => {
    const ox = f * 16;
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && c.set(ox + x + 1, y + 2, col[ch])));
    // cup and handle
    c.rect(ox + 4, 11, ox + 11, 13, '#6b4e35');
    c.rect(ox + 4, 11, ox + 11, 11, '#9a7448');
    c.rect(ox + 5, 14, ox + 10, 15, '#4a372a');
    c.rect(ox + 6, 16, ox + 9, 29, '#3a2a22');
    c.rect(ox + 6, 16, ox + 6, 29, '#4a372a');
    c.rect(ox + 4, 22, ox + 11, 23, '#6b4e35');
    c.rect(ox + 5, 30, ox + 10, 31, '#2a1d17');
  });
  return c;
}

/* ---------- Light-theme ornament: little potted sprout, 2 frames 16x24 ---------- */
function sprout() {
  const c = new Canvas(32, 24);
  for (const f of [0, 1]) {
    const ox = f * 16;
    c.rect(ox + 4, 16, ox + 11, 22, '#b44b31');
    c.rect(ox + 3, 15, ox + 12, 16, '#d0603f');
    c.rect(ox + 4, 23, ox + 11, 23, '#7a3020');
    c.rect(ox + 7, 8, ox + 8, 14, '#4e7a33');
    const sway = f ? 1 : 0;
    c.rect(ox + 3 + sway, 6, ox + 6 + sway, 8, '#6ba34a'); c.set(ox + 3 + sway, 6, '#8cc46a');
    c.rect(ox + 9 + sway, 4, ox + 12 + sway, 6, '#6ba34a'); c.set(ox + 12 + sway, 4, '#8cc46a');
    c.rect(ox + 7, 2 - sway + 1, ox + 8, 7, '#8cc46a');
  }
  return c;
}

for (const [theme, t] of Object.entries(THEMES)) {
  seed = 7;
  out(theme, 'panel', panel(t, theme, false));
  out(theme, 'panel-active', panel(t, theme, true));
  out(theme, 'slot', slot(t, theme));
  out(theme, 'button', button(t, theme, 'normal'));
  out(theme, 'button-primary', button(t, theme, 'primary'));
  out(theme, 'button-danger', button(t, theme, 'danger'));
  out(theme, 'banner', banner(t, theme, false));
  out(theme, 'banner-mine', banner(t, theme, true));
  out(theme, 'banner-check', banner(t, theme, true, true));
  out(theme, 'board-frame', boardFrame(t, theme));
  out(theme, 'divider', divider(t, theme));
}
out('dark', 'torch', torch());
out('light', 'sprout', sprout());
console.log('chrome written to web/public/ui/chrome');
