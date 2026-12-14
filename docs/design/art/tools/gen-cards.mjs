// Generates WeirdChess 5:7 Style-A card fronts (6), 6-piece + neutral card backs (7),
// move-cost micro-icons (2), and 24x24 sticker card icons (12).
// Pure ESM using ./pixel.mjs; strict binary alpha (0 or 255).
// Run from repo root: node docs/design/art/tools/gen-cards.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const artDir = path.join(root, 'web', 'public', 'art');

function savePng(rel, canvas) {
  const out = path.join(artDir, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, canvas.png());
}

function assertBinaryAlpha(canvas, label) {
  for (let i = 3; i < canvas.d.length; i += 4) {
    const a = canvas.d[i];
    if (a !== 0 && a !== 255) throw new Error(`${label}: non-binary alpha ${a}`);
  }
}

// ---------------- Palettes ----------------
const INK = '#1c1208';
const STICKER_INK = '#251a28';
const STICKER_RING = '#f6e8c5';

// Fixed gleaming metallic gold palette for ALL 6 front frames and standard 5+1 backs.
const GOLD = {
  hi: '#fff2bd',
  bright: '#f2c652',
  mid: '#c99028',
  dark: '#8a5912',
  deep: '#523208',
};

// Gleaming silver-platinum palette for special card back & special inner silver accents.
const SILVER = {
  hi: '#ffffff',
  bright: '#e8edf5',
  mid: '#b4becb',
  dark: '#6c7585',
  deep: '#3d4350',
};

const CATEGORIES = {
  control: {
    piece: 'r',
    bodyHi: '#6b4717',
    bodyMid: '#4f3310',
    bodyLo: '#36220a',
    boxA: '#261807',
    boxB: '#301e0a',
    textBox: '#1f1406',
    gem: ['#fff2b2', '#f7c543', '#c88016'],
  },
  debuff: {
    piece: 'b',
    bodyHi: '#482b78',
    bodyMid: '#311d52',
    bodyLo: '#1f1236',
    boxA: '#190f2b',
    boxB: '#22143b',
    textBox: '#150c24',
    gem: ['#f0d9ff', '#b975ff', '#7636c2'],
  },
  buff: {
    piece: 'k',
    bodyHi: '#1f4f8c',
    bodyMid: '#153661',
    bodyLo: '#0d2240',
    boxA: '#0d1d36',
    boxB: '#12284a',
    textBox: '#0a172b',
    gem: ['#cff2ff', '#4ac0ff', '#1c75cf'],
  },
  support: {
    piece: 'p',
    bodyHi: '#1d6145',
    bodyMid: '#13422e',
    bodyLo: '#0c2b1e',
    boxA: '#0b261b',
    boxB: '#103627',
    textBox: '#091f16',
    gem: ['#ccffe2', '#45de90', '#1c995a'],
  },
  tile: {
    piece: 'n',
    bodyHi: '#8a3046',
    bodyMid: '#662233',
    bodyLo: '#451622',
    boxA: '#33101a',
    boxB: '#401521',
    textBox: '#290c14',
    gem: ['#ffd4dc', '#f05b76', '#b3243e'],
  },
  special: {
    piece: 'q',
    bodyHi: '#3d424d',
    bodyMid: '#21242b',
    bodyLo: '#121418',
    boxA: '#0e1014',
    boxB: '#171a21',
    textBox: '#0b0c10',
    gem: ['#ffffff', '#d4dbe6', '#7d8696'],
  },
};

// ---------------- Hand-crafted Pixel Chess Piece Bitmaps ----------------
// 11x12 mini chess icons for front top-left socket (15x16).
// Legend: . = transparent, o = dark ink, H = highlight, B = base, S = shadow
const MINI_PIECE = {
  r: [
    '.oo.ooo.oo.',
    '.oHoHBHoHo.',
    '.oBBBBBBSo.',
    '..oBBBBSo..',
    '...oHBSo...',
    '...oHBSo...',
    '...oBBSo...',
    '...oBBSo...',
    '..oHHHHSo..',
    '.oBBBBBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
  b: [
    '....ooo....',
    '...oHHHo...',
    '..oHBooBo..',
    '..oHoBBSo..',
    '..oHBBBSo..',
    '...oHBSo...',
    '..ooHHSoo..',
    '...oBBSo...',
    '..oBBBBSo..',
    '.oHHHHBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
  k: [
    '....ooo....',
    '...ooHoo...',
    '...oHHHo...',
    '....oBo....',
    '..ooHHHoo..',
    '.oHHBoBBSo.',
    '.oHBooBBSo.',
    '..oBBBBSo..',
    '..oHHHHSo..',
    '.oBBBBBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
  p: [
    '...........',
    '....ooo....',
    '...oHHSo...',
    '...oBBSo...',
    '....oBo....',
    '..ooHHSoo..',
    '...oHBSo...',
    '...oBBSo...',
    '..oBBBBSo..',
    '.oHHHHBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
  n: [
    '....ooo....',
    '...oHHSo...',
    '..oHHBBo...',
    '.oHHoBBSo..',
    '.oHBBBBSo..',
    '..ooBBSo...',
    '...oHBSo...',
    '..oHHBBSo..',
    '..oBBBBSo..',
    '.oHHHHBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
  q: [
    '.oo.ooo.oo.',
    'oHooHoHooSo',
    '.oB.oHo.oS.',
    'oHoHHHHHoSo',
    '.oHHBBBSSo.',
    '..oHBBBSo..',
    '..ooHHSoo..',
    '...oBBSo...',
    '..oHHHHSo..',
    '.oBBBBBBSo.',
    '.oSSSSSSSo.',
    '.ooooooooo.',
  ],
};

// 24x24 centerpiece chess silhouettes sized to sit cleanly inside r=17.5 circle medallion.
const BACK_PIECE = {
  r: [
    '...oooo..oooooo..oooo...',
    '..oHHHHooHHHHHHooHHHSo..',
    '..oHBBBooHBBBBSooBBBSo..',
    '..oHBBBBBBBBBBBBBBBBSo..',
    '...oHBBBBBBBBBBBBBBSo...',
    '....ooHBBBBBBBBBBSoo....',
    '.....oHBBBBBBBBBSSo.....',
    '.....oHBBooBBooBSSo.....',
    '.....oHBBooBBooBSSo.....',
    '.....oHBBBBBBBBBSSo.....',
    '.....oHBBBBBBBBBSSo.....',
    '.....oHBBBBBBBBBSSo.....',
    '.....oHBBBBBBBBBSSo.....',
    '.....oHBBBBBBBBBSSo.....',
    '.....oHBBBBBBBBBSSo.....',
    '....ooHBBBBBBBBBSSoo....',
    '...oHHHBBBBBBBBBBBBSo...',
    '...oSSSSSSSSSSSSSSSoo...',
    '..ooHHHHHHHHHHHHHHHSoo..',
    '.oHHHHHHHHBBBBBBBBBBSSo.',
    '.oHBBBBBBBBBBBBBBBBBSSo.',
    '.oSSSSSSSSSSSSSSSSSSSSo.',
    '.oooooooooooooooooooooo.',
    '........................',
  ],
  b: [
    '..........oooo..........',
    '.........oHHHHo.........',
    '.........oHBSSo.........',
    '.......oooHHHHooo.......',
    '.....ooHHBBBBBBSSoo.....',
    '....oHHBBBBooBBBBSSo....',
    '...oHHBBBBooBBBBBBSSo...',
    '...oHHBBBooHBBBBBBSSo...',
    '...oHBBBooHBBBBBBBSSo...',
    '...oHBBBBBBBBBBBBBSSo...',
    '....oHHBBBBBBBBBBSSo....',
    '.....ooHHHHHHHHHHoo.....',
    '......oHBBBBBBBBSo......',
    '.....ooHHHHHHHHHSoo.....',
    '......oHBBBBBBBBSo......',
    '.....oHHBBBBBBBBSSo.....',
    '....oHHHBBBBBBBBBSSo....',
    '...ooHHHHHHHHHHHHSSoo...',
    '..oHHBBBBSSooSSBBBBSSo..',
    '.oHHBBSSoo....ooSSBBSSo.',
    '.oSSSSoo........ooSSSSo.',
    '..oooo............oooo..',
    '........................',
    '........................',
  ],
  k: [
    '..........oooo..........',
    '..........oHHo..........',
    '.......ooooHHoooo.......',
    '.......oHHHHHHHHo.......',
    '.......ooooBBoooo.......',
    '..........oHHo..........',
    '..oooooo..oHHo..oooooo..',
    '.oHHHHHHooHBBHooHHSSSSo.',
    'oHHHHBBBBooHBoBBBBSSSSSo',
    'oHHHBBBBBooHBoBBBBBSSSSo',
    'oHHBBBBBBooHBoBBBBBBSSSo',
    'oHHBBBBBBooHBoBBBBBBSSSo',
    '.oHBBBBBBooHBoBBBBBBSSo.',
    '.oHBBBBBBooHBoBBBBBBSSo.',
    '..oHBBBBBooHBoBBBBBSSo..',
    '..ooHHHHHHHHHHHHHHHSSo..',
    '...oHBBBBBBBBBBBBBBSo...',
    '...oHHHHHHHHHHHHHHHSo...',
    '...oHBBBoHHBBoHBBBBSo...',
    '...oSSSSSSSSSSSSSSSo....',
    '...ooooooooooooooooo....',
    '........................',
    '........................',
    '........................',
  ],
  p: [
    '........................',
    '........oooooooo........',
    '......ooHHHHHHHHoo......',
    '.....oHHHHBBBBBBBSo.....',
    '....oHHHBBBBBBBBBBSo....',
    '....oHHBBBBBBBBBBBSo....',
    '.....oHBBBBBBBBBBSo.....',
    '......ooHBBBBBBSoo......',
    '....ooooHHHHHHHHoooo....',
    '...oHHHHHHHHHHHHHHHSo...',
    '....ooooHBBBBBBSoooo....',
    '.......oHBBBBBBSo.......',
    '.......oHBBBBBBSo.......',
    '......oHHBBBBBBSSo......',
    '......oHBBBBBBBSSo......',
    '.....oHHBBBBBBBSSSo.....',
    '....oHHHBBBBBBBBBSSo....',
    '...ooHHHHHHHHHHHHHSoo...',
    '..oHHHHHHHHBBBBBBBBSSo..',
    '..oHBBBBBBBBBBBBBBBSSo..',
    '..oSSSSSSSSSSSSSSSSSSo..',
    '..oooooooooooooooooooo..',
    '........................',
    '........................',
  ],
  n: [
    '.......ooooo............',
    '.....ooHHHHSo...........',
    '....oHHHHoBBo...........',
    '...oHHHHBBBBSo..........',
    '..oHHHBBBBBBBSoo........',
    '.oHHBBooHBBBBBBSoo......',
    '.oHHBBBBBBBBBBBBSSo.....',
    'oHHHBBBBBBBBBBBBBSSo....',
    'oHBBBBBBBBBBBBBBBBSSo...',
    '.ooBBBBooHBBBBBBBBSSo...',
    '...oooo.oHHBBBBBBBSSo...',
    '.......oHHHBBBBBBBSSo...',
    '......oHHHHBBBBBBBSSo...',
    '.....oHHHHBBBBBBBBSSo...',
    '.....oHHHBBBBBBBBBSSo...',
    '.....oHHBBBBBBBBBBSSo...',
    '....ooHHHHHHHHHHHHSoo...',
    '...oHHHBBBBBBBBBBBSSSo..',
    '..ooHHHHHHHHHHHHHHHSoo..',
    '.oHHHHHHHHBBBBBBBBBBSSo.',
    '.oHBBBBBBBBBBBBBBBBBSSo.',
    '.oSSSSSSSSSSSSSSSSSSSSo.',
    '.oooooooooooooooooooooo.',
    '........................',
  ],
  q: [
    '..........oooo..........',
    '....ooo...oHHo...ooo....',
    '...oHHHo..oBBo..oHHSo...',
    'ooo.oBo..oHBBo..oBo.ooo.',
    'oHo.oHBo.oHBBo.oBSo.oSo.',
    'oBHo.oBHoHHBSHoBSo.oBSo.',
    '.oBHo.oHBHBBBHBSo.oBSo..',
    '.oHHBooHHBBBBBBSooBSSo..',
    '..oHHBBBBBBBBBBBBBBSSo..',
    '..oHBBBBBBBBBBBBBBBBSo..',
    '...oHBBBBBBBBBBBBBBSo...',
    '...oHHHHHHHHHHHHHHHSo...',
    '....oHBBBBBBBBBBBBSo....',
    '....oHBBBoHBBBoHBBSo....',
    '....oHHHHHHHHHHHHHSo....',
    '....oSSSSSSSSSSSSSSo....',
    '....oooooooooooooooo....',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
  ],
};

function drawBitmap(canvas, rows, dx, dy, map) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const col = map[ch];
      if (col) canvas.set(dx + x, dy + y, col);
    }
  });
}

function drawBevelBox(c, x0, y0, x1, y1, fill, pal = GOLD, { chamfer = true, doubleInner = false } = {}) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const corner = chamfer && ((x === x0 || x === x1) && (y === y0 || y === y1));
      if (corner) continue;
      const onTop = y === y0 || (chamfer && y === y0 + 1 && (x === x0 + 1 || x === x1 - 1));
      const onLeft = x === x0 || (chamfer && x === x0 + 1 && (y === y0 + 1 || y === y1 - 1));
      const onBot = y === y1 || (chamfer && y === y1 - 1 && (x === x0 + 1 || x === x1 - 1));
      const onRight = x === x1 || (chamfer && x === x1 - 1 && (y === y0 + 1 || y === y1 - 1));
      if (onTop || onLeft || onBot || onRight) {
        if (onTop && onLeft) c.set(x, y, pal.hi);
        else if (onTop || onLeft) c.set(x, y, pal.bright);
        else if (onBot && onRight) c.set(x, y, pal.dark);
        else c.set(x, y, pal.mid);
      } else {
        const col = typeof fill === 'function' ? fill(x, y) : fill;
        if (col) c.set(x, y, col);
      }
    }
  }
  if (doubleInner) {
    for (let x = x0 + 2; x <= x1 - 2; x++) {
      c.set(x, y0 + 1, INK);
      c.set(x, y1 - 1, INK);
    }
    for (let y = y0 + 2; y <= y1 - 2; y++) {
      c.set(x0 + 1, y, INK);
      c.set(x1 - 1, y, INK);
    }
  }
}

function drawDiamond(c, cx, cy, r, pal = GOLD) {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d === r + 1) c.set(cx + dx, cy + dy, INK);
      else if (d <= r) {
        let col = pal.mid;
        if (dx + dy < 0) col = pal.hi;
        else if (dx <= 0 && dy <= 0) col = pal.bright;
        else if (dx + dy > 1) col = pal.dark;
        c.set(cx + dx, cy + dy, col);
      }
    }
  }
}

function drawCornerChecker(c, x0, y0, pal = GOLD) {
  for (let dy = 0; dy < 5; dy++) {
    for (let dx = 0; dx < 5; dx++) {
      const edge = dx === 0 || dy === 0 || dx === 4 || dy === 4;
      if (edge) {
        c.set(x0 + dx, y0 + dy, dx === 0 || dy === 0 ? pal.bright : pal.dark);
      } else {
        const light = (dx + dy) % 2 === 0;
        c.set(x0 + dx, y0 + dy, light ? pal.hi : pal.deep);
      }
    }
  }
}

function drawBracket(c, cx, cy, sx, sy, pal = GOLD) {
  for (let i = 0; i < 6; i++) {
    c.set(cx + sx * i, cy, i < 2 ? pal.hi : pal.bright);
    c.set(cx, cy + sy * i, i < 2 ? pal.hi : pal.bright);
  }
  c.set(cx + sx * 2, cy + sy * 2, pal.mid);
  c.set(cx + sx * 3, cy + sy * 2, pal.bright);
  c.set(cx + sx * 2, cy + sy * 3, pal.bright);
}

// ---------------- 1. Card Fronts (100x140, 5:7, fixed gleaming gold frame + category body) ----------------
function buildFrontFrame(catKey) {
  const cat = CATEGORIES[catKey];
  const W = 100;
  const H = 140;
  const c = new Canvas(W, H);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const cornerCut = (x === 0 || x === W - 1) && (y === 0 || y === H - 1);
      if (cornerCut) continue;

      const onOuterCornerInk = (x === 1 || x === W - 2) && (y === 1 || y === H - 2);
      if (x === 0 || x === W - 1 || y === 0 || y === H - 1 || onOuterCornerInk) {
        c.set(x, y, INK);
        continue;
      }

      // Fixed gleaming metallic gold border across ALL 6 categories
      if (x === 1 || y === 1 || x === W - 2 || y === H - 2) {
        c.set(x, y, x <= 2 || y <= 2 ? GOLD.hi : GOLD.dark);
        continue;
      }
      if (x === 2 || y === 2 || x === W - 3 || y === H - 3) {
        c.set(x, y, x <= 4 || y <= 4 ? GOLD.bright : GOLD.mid);
        continue;
      }
      if (x === 3 || y === 3 || x === W - 4 || y === H - 4) {
        c.set(x, y, INK);
        continue;
      }
      if (x === 4 || y === 4 || x === W - 5 || y === H - 5) {
        c.set(x, y, x <= 5 || y <= 5 ? GOLD.hi : GOLD.mid);
        continue;
      }

      // Category-colored body fill with subtle Bayer pixel dithering
      const u = (x - 5) / (W - 10);
      const v = (y - 5) / (H - 10);
      const grad = u * 0.35 + v * 0.65;
      const bayer = ((x & 1) * 2 + (y & 1)) / 4;
      let bodyCol = cat.bodyMid;
      if (grad + (bayer - 0.375) * 0.24 < 0.36) bodyCol = cat.bodyHi;
      else if (grad + (bayer - 0.375) * 0.24 > 0.72) bodyCol = cat.bodyLo;
      if (catKey === 'special' && (x + y) % 8 === 0 && (x - y + 200) % 8 === 0) {
        bodyCol = '#535b6e';
      }
      c.set(x, y, bodyCol);
    }
  }

  drawCornerChecker(c, 2, 2, GOLD);
  drawCornerChecker(c, W - 7, 2, GOLD);
  drawCornerChecker(c, 2, H - 7, GOLD);
  drawCornerChecker(c, W - 7, H - 7, GOLD);

  for (let y = 26; y <= 130; y += 2) {
    if (y === 91) continue;
    c.set(5, y, GOLD.dark);
    c.set(W - 6, y, GOLD.dark);
  }
  if (catKey === 'special') {
    for (const [cx, cy, sx, sy] of [
      [7, 6, 1, 1],
      [W - 8, 6, -1, 1],
      [7, H - 7, 1, -1],
      [W - 8, H - 7, -1, -1],
    ]) {
      for (let i = 0; i < 4; i++) {
        c.set(cx + sx * i, cy, SILVER.bright);
        c.set(cx, cy + sy * i, SILVER.bright);
      }
    }
  }

  // Top Header Bar (y=8..23):
  // Left Piece Socket (x=7..21, y=8..23 -> 15x16)
  drawBevelBox(c, 7, 8, 21, 23, cat.textBox, GOLD, { chamfer: true, doubleInner: true });
  const piecePal = catKey === 'special'
    ? { o: INK, H: '#ffffff', B: '#d6dde8', S: '#7c8596' }
    : { o: INK, H: '#fff8dc', B: cat.gem[1], S: cat.gem[2] };
  drawBitmap(c, MINI_PIECE[cat.piece], 9, 10, piecePal);

  // Center Title Bar (x=23..76, y=8..23 -> 54x16)
  drawBevelBox(c, 23, 8, 76, 23, cat.textBox, GOLD, { chamfer: true, doubleInner: true });

  // Right Move-Cost Socket (x=78..92, y=8..23 -> 15x16)
  drawBevelBox(c, 78, 8, 92, 23, cat.textBox, GOLD, { chamfer: true, doubleInner: true });

  // Center Empty Artwork Window (x=8..91, y=27..85 -> 84x59)
  drawBevelBox(
    c,
    8,
    27,
    91,
    85,
    (x, y) => (((Math.floor((x - 10) / 4) + Math.floor((y - 29) / 4)) % 2 === 0) ? cat.boxA : cat.boxB),
    GOLD,
    { chamfer: true, doubleInner: true },
  );
  for (let x = 10; x <= 89; x++) c.set(x, 29, INK);
  drawBracket(c, 11, 30, 1, 1, GOLD);
  drawBracket(c, 88, 30, -1, 1, GOLD);
  drawBracket(c, 11, 82, 1, -1, GOLD);
  drawBracket(c, 88, 82, -1, -1, GOLD);

  // Horizontal Triple-Diamond Gold Divider centered at y=91
  for (let x = 10; x <= 89; x++) {
    const dist = Math.abs(x - 49.5);
    const col = dist < 14 ? GOLD.hi : dist < 26 ? GOLD.bright : dist < 35 ? GOLD.mid : GOLD.dark;
    c.set(x, 90, INK);
    c.set(x, 91, col);
    c.set(x, 92, INK);
  }
  drawDiamond(c, 42, 91, 2, GOLD);
  drawDiamond(c, 57, 91, 2, GOLD);
  drawDiamond(c, 49, 91, 3, GOLD);
  drawDiamond(c, 50, 91, 3, GOLD);

  // Bottom Effect Description Box (x=8..91, y=97..131 -> 84x35)
  drawBevelBox(c, 8, 97, 91, 131, cat.textBox, GOLD, { chamfer: true, doubleInner: true });
  if (catKey === 'special') {
    for (const [cx, cy, sx, sy] of [
      [10, 99, 1, 1],
      [89, 99, -1, 1],
      [10, 129, 1, -1],
      [89, 129, -1, -1],
    ]) {
      c.set(cx, cy, SILVER.bright);
      c.set(cx + sx, cy, SILVER.mid);
      c.set(cx, cy + sy, SILVER.mid);
    }
  }

  assertBinaryAlpha(c, `frame-${catKey}`);
  return c;
}

// ---------------- 2. Original Chess-Heraldry Card Backs (100x140, 5:7) ----------------
function drawHollowXBox(c, x0, y0, pal, bgFill) {
  // 8x8 hollow 1px-beveled corner box with centered crisp X/diamond motif
  for (let dy = 0; dy < 8; dy++) {
    for (let dx = 0; dx < 8; dx++) {
      const x = x0 + dx;
      const y = y0 + dy;
      if (dx === 0 || dy === 0) c.set(x, y, pal.bright);
      else if (dx === 7 || dy === 7) c.set(x, y, pal.mid);
      else c.set(x, y, bgFill);
    }
  }
  for (const [dx, dy] of [
    [2, 2], [5, 2],
    [3, 3], [4, 3],
    [3, 4], [4, 4],
    [2, 5], [5, 5],
  ]) {
    c.set(x0 + dx, y0 + dy, pal.hi);
  }
}

function buildCardBack(kind) {
  const W = 100;
  const H = 140;
  const c = new Canvas(W, H);
  const isSpecial = kind === 'special';
  const pal = isSpecial ? SILVER : GOLD;
  const marginCol = isSpecial ? '#0c0d10' : '#2a1c13';
  const outerEdge = isSpecial ? '#060709' : '#1a110b';
  const bgA = isSpecial ? '#171920' : '#2c1e15';
  const bgB = isSpecial ? '#0c0d11' : '#21150e';
  const bgRim = isSpecial ? '#08090c' : '#160e09';
  const cornerGem = kind === 'neutral' ? ['#fff6cc', '#f0c451', '#9d6a18'] : CATEGORIES[kind].gem;

  // 1) Matte dark cardstock outer margin (rounded r=4 corners) + 45-degree diagonal checkerboard field
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const rx = x < 4 ? 4 - x : x > W - 5 ? x - (W - 5) : 0;
      const ry = y < 4 ? 4 - y : y > H - 5 ? y - (H - 5) : 0;
      if (rx * rx + ry * ry > 18) continue;

      const onBorder =
        x === 0 || x === W - 1 || y === 0 || y === H - 1 ||
        (rx > 0 && ry > 0 && rx * rx + ry * ry > 12);
      if (onBorder) {
        c.set(x, y, outerEdge);
        continue;
      }

      if (x < 5 || x >= W - 5 || y < 5 || y >= H - 5) {
        c.set(x, y, marginCol);
        continue;
      }

      const u = x - 50;
      const v = y - 70;
      const cell = (Math.floor((u + v + 200) / 8) + Math.floor((u - v + 200) / 8)) % 2 === 0;
      c.set(x, y, cell ? bgA : bgB);
    }
  }

  // 2) Top & Bottom twin thin parallel lines (x=14..37 and x=62..85)
  for (let x = 14; x <= 37; x++) {
    const xr = W - 1 - x;
    c.set(x, 6, pal.bright);
    c.set(xr, 6, pal.bright);
    c.set(x, 8, pal.mid);
    c.set(xr, 8, pal.mid);
    c.set(x, H - 7, pal.mid);
    c.set(xr, H - 7, pal.mid);
    c.set(x, H - 9, pal.bright);
    c.set(xr, H - 9, pal.bright);
  }

  // 3) Top & Bottom 1px hollow castle-battlement meander (x=38..61)
  const drawMeander = (baseY, dir) => {
    const px = (x, yOffset, col) => c.set(x, baseY + dir * yOffset, col);
    const vline = (x, y0, y1, col) => {
      const lo = Math.min(y0, y1);
      const hi = Math.max(y0, y1);
      for (let t = lo; t <= hi; t++) px(x, t, col);
    };
    const hline = (x0, x1, yOffset, col) => {
      for (let x = x0; x <= x1; x++) px(x, yOffset, col);
    };
    // Outer hollow crenellated outline: 3 raised merlons (41..44, 48..51, 55..58) & 2 notches
    hline(38, 41, 0, pal.bright);
    vline(41, -1, 0, pal.hi);
    hline(41, 44, -1, pal.hi);
    vline(44, -1, 3, pal.bright);
    hline(44, 48, 3, pal.bright);
    vline(48, -1, 3, pal.bright);
    hline(48, 51, -1, pal.hi);
    vline(51, -1, 3, pal.bright);
    hline(51, 55, 3, pal.bright);
    vline(55, -1, 3, pal.bright);
    hline(55, 58, -1, pal.hi);
    vline(58, -1, 0, pal.hi);
    hline(58, 61, 0, pal.bright);

    // Parallel inner cradle rail 2px underneath
    hline(38, 42, 2, pal.mid);
    vline(42, 2, 5, pal.mid);
    hline(42, 57, 5, pal.mid);
    vline(57, 2, 5, pal.mid);
    hline(57, 61, 2, pal.mid);
    // Tiny center bridge accent inside cradle
    hline(46, 53, 5, pal.bright);
  };
  drawMeander(6, 1);
  drawMeander(H - 7, -1);

  // 4) 4 Inset Corner Hollow X-Boxes (8x8)
  drawHollowXBox(c, 5, 5, pal, bgRim);
  drawHollowXBox(c, W - 13, 5, pal, bgRim);
  drawHollowXBox(c, 5, H - 13, pal, bgRim);
  drawHollowXBox(c, W - 13, H - 13, pal, bgRim);

  // 5) Left & Right double chamfered side rails + midpoint diamond clasp + inner diamond studs
  for (let y = 14; y <= 64; y++) {
    c.set(6, y, pal.bright);
    c.set(W - 7, y, pal.mid);
  }
  for (let y = 75; y <= 125; y++) {
    c.set(6, y, pal.bright);
    c.set(W - 7, y, pal.mid);
  }
  // Inner 45-degree chamfered rail: vertical y=29..110 at x=12 / x=87, stepping 45 deg out to x=6 / x=93
  for (let y = 29; y <= 110; y++) {
    c.set(12, y, pal.mid);
    c.set(W - 13, y, pal.mid);
  }
  for (let step = 0; step <= 6; step++) {
    c.set(12 - step, 29 - step, pal.bright);
    c.set(W - 13 + step, 29 - step, pal.bright);
    c.set(12 - step, 110 + step, pal.mid);
    c.set(W - 13 + step, 110 + step, pal.mid);
  }
  // Column of crisp tiny diamond studs along x=9 / x=90 between the double side rails
  for (const sy of [34, 43, 52, 60, 79, 87, 96, 105]) {
    for (const sx of [9, W - 10]) {
      c.set(sx, sy, pal.hi);
      c.set(sx - 1, sy, pal.mid);
      c.set(sx + 1, sy, pal.mid);
      c.set(sx, sy - 1, pal.bright);
      c.set(sx, sy + 1, pal.bright);
    }
  }
  // Midpoint diamond clasps centered at (6, 69.5) and (93, 69.5)
  for (const cxRail of [6, W - 7]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const d = Math.abs(dx) + Math.abs(dy);
        const y = 69 + dy;
        const x = cxRail + dx;
        if (x < 2 || x > W - 3) continue;
        if (d === 4) c.set(x, y, pal.bright);
        else if (d === 3) c.set(x, y, bgRim);
        else if (d <= 2) c.set(x, y, d === 0 ? pal.hi : pal.mid);
      }
    }
  }

  // 6) 4 Colored Category Corner Gems (7x7 beveled diamond)
  for (const [gx, gy] of [[18, 17], [81, 17], [18, 122], [81, 122]]) {
    drawDiamond(c, gx, gy, 3, {
      hi: cornerGem[0],
      bright: cornerGem[1],
      mid: cornerGem[1],
      dark: cornerGem[2],
    });
  }

  // 7) 8-Pointed Compass Star Medallion + Circular Inner Ring + 4 Attached Cardinal Cross Finials
  const cx = 49.5;
  const cy = 69.5;
  const inStar = (dx, dy) => Math.max(dx, dy) <= 19.5 || dx + dy <= 27.5;
  for (let y = 38; y <= 101; y++) {
    for (let x = 18; x <= 81; x++) {
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      if (!inStar(dx, dy)) continue;
      // Check distance to boundary via 1px / 2px neighbor test for crisp 2px beveled outline
      const edge1 = !inStar(dx + 1, dy) || !inStar(dx, dy + 1);
      const edge2 = !inStar(dx + 2, dy) || !inStar(dx, dy + 2);
      if (edge1) {
        c.set(x, y, x - cx + y - cy < 0 ? pal.hi : pal.mid);
      } else if (edge2) {
        c.set(x, y, x - cx + y - cy < 0 ? pal.bright : pal.dark);
      } else {
        c.set(x, y, bgRim);
      }
    }
  }

  // Delicate circular ring nested inside the 8-pointed star (r=17.2..19.2)
  for (let y = 48; y <= 91; y++) {
    for (let x = 28; x <= 71; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy);
      if (r <= 19.2 && r >= 17.2) {
        c.set(x, y, dx + dy < 0 ? pal.hi : pal.mid);
      } else if (r < 17.2) {
        c.set(x, y, isSpecial ? '#0c0d12' : '#140c07');
      }
    }
  }

  // 4 Ornate Cardinal Cross Finials attached seamlessly to N/S/E/W star points
  const drawCrossFinial = (kx, ky, axis) => {
    if (axis === 'v') {
      // Vertical finial stem + cross arms + flared tips attached right into star tip
      for (let t = -4; t <= 4; t++) {
        c.set(kx, ky + t, pal.hi);
        c.set(kx + 1, ky + t, pal.bright);
      }
      for (let arm = -3; arm <= 4; arm++) {
        c.set(kx + arm, ky, arm < 0 ? pal.hi : pal.bright);
      }
      c.set(kx - 2, ky - 1, pal.mid);
      c.set(kx + 3, ky - 1, pal.mid);
      c.set(kx - 2, ky + 1, pal.mid);
      c.set(kx + 3, ky + 1, pal.mid);
    } else {
      for (let t = -4; t <= 4; t++) {
        c.set(kx + t, ky, pal.hi);
        c.set(kx + t, ky + 1, pal.bright);
      }
      for (let arm = -3; arm <= 4; arm++) {
        c.set(kx, ky + arm, arm < 0 ? pal.hi : pal.bright);
      }
      c.set(kx - 1, ky - 2, pal.mid);
      c.set(kx + 1, ky - 2, pal.mid);
      c.set(kx - 1, ky + 3, pal.mid);
      c.set(kx + 1, ky + 3, pal.mid);
    }
  };
  drawCrossFinial(49, 38, 'v'); // North (connects down to y=42 star tip)
  drawCrossFinial(49, 101, 'v'); // South (connects up to y=97 star tip)
  drawCrossFinial(18, 69, 'h'); // West (connects right to x=22 star tip)
  drawCrossFinial(81, 69, 'h'); // East (connects left to x=77 star tip)

  // 8) Centerpiece emblem
  if (kind === 'neutral') {
    for (let dy = -9; dy <= 9; dy++) {
      for (let dx = -9; dx <= 9; dx++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d === 10) c.set(50 + dx, 71 + dy, INK);
        else if (d === 9) c.set(50 + dx, 71 + dy, pal.hi);
        else if (d < 9) {
          const light = (dx >= 0) === (dy >= 0);
          c.set(50 + dx, 71 + dy, light ? pal.bright : pal.deep);
        }
      }
    }
    const crown = ['o..oo..o', 'oHoHHoHo', 'oHBBBBSo', 'oHHHHHSo', 'oooooooo'];
    drawBitmap(c, crown, 46, 56, { o: INK, H: pal.hi, B: pal.bright, S: pal.dark });
  } else {
    const piece = CATEGORIES[kind].piece;
    const pPal = isSpecial
      ? { o: INK, H: '#ffffff', B: '#dce3ee', S: '#7c8696' }
      : { o: INK, H: '#fff6cc', B: '#f0c451', S: '#9d6a18' };
    drawBitmap(c, BACK_PIECE[piece], 38, 59, pPal);
  }

  assertBinaryAlpha(c, `back-${kind}`);
  return c;
}

// ---------------- 3. Move-Cost Micro-Icons (11x11) ----------------
function buildCostIcons() {
  const free = new Canvas(11, 11);
  const move = new Canvas(11, 11);

  const freeMap = [
    '.....o.....',
    '....oHo....',
    '....oHo....',
    '...oHCHo...',
    '.ooHCWCHoo.',
    'oHHWWCWWSSo',
    '.ooSCWCSoo.',
    '...oSCS....',
    '....oSo....',
    '....oSo....',
    '.....o.....',
  ];
  drawBitmap(free, freeMap, 0, 0, {
    o: INK, W: '#ffffff', H: '#d4fbff', C: '#6ce3ff', S: '#1f9cd6',
  });

  const moveMap = [
    '...ooooo...',
    '..oHHHHHo..',
    '.oHHBBBSSo.',
    'oHHBBBBBSSo',
    'oHBBBBBBBSo',
    'oHBBBBBBBSo',
    'oHBBBBBBBSo',
    'oSSBBBBSSSo',
    '.oSSSSSSSo.',
    '..oSSSSSo..',
    '...ooooo...',
  ];
  drawBitmap(move, moveMap, 0, 0, {
    o: INK, H: '#fff5bf', B: '#f5be3d', S: '#b56e12',
  });

  assertBinaryAlpha(free, 'cost-free');
  assertBinaryAlpha(move, 'cost-move');
  return { free, move };
}

// ---------------- 4. Hand-Pixelled 18x18 Card Sticker Icons inside 24x24 Canvas ----------------
// Every icon stays cleanly in [3..20, 3..20], receives 1px #251a28 ink outline + 2px #f6e8c5 ring.
// Color tokens per glyph char:
//   H/B/S = primary category tone (highlight/base/shadow)
//   h/b/s = secondary accent tone (usually cream/gold/wood/ivory/obsidian)
//   c = pure white highlight, k = internal dark ink, y/Y = bright gold, w/W = wood, i/I = stone/ivory
const ICON_CAT = {
  stun: 'control',
  expose: 'control',
  weaken: 'debuff',
  cool: 'buff',
  cleanse: 'buff',
  shorten: 'support',
  supply: 'support',
  breakTile: 'tile',
  shiftTile: 'tile',
  reinforce: 'special',
  ghost: 'special',
  fog: 'special',
};

const ICON_BITMAP = {
  // Control (amber)
  stun: [
    '.........HHHHBB...',
    '........HHHHBB....',
    '..c....HHHHBB.....',
    '.cHc..HHHHBB......',
    '..c..HHHHBBB......',
    '....HHHHBBBBBBSS..',
    '...HHHHBBBBBBSS...',
    '........HHBBBS....',
    '.......HHBBBS.....',
    '......HHBBBS....c.',
    '.....HHBBBS....cHc',
    '....HHBBBS......c.',
    '...HHBBBS.........',
    '..HHBBBS..........',
    '..HHBBS...........',
    '..HBBS............',
    '..HBS.............',
    '..HS..............',
  ],
  expose: [
    '........y..y......',
    '..y.....H..H...y..',
    '...y..........y...',
    '.....HHHHHHHH.....',
    '...HHHccccccHHH...',
    '..HHcccckkccccSS..',
    '.HHcccckcckccccSS.',
    'HHccccckBHkcccccSS',
    'HHccccckHBkcccccSS',
    'HHccccckBSkcccccSS',
    '.HHcccckSSkccccSS.',
    '..HHcccckkccccSS..',
    '...BBBccccccSSS...',
    '.....SSSSSSSS.....',
    '...y..........y...',
    '..y.....S..S...y..',
    '........S..S......',
    '..................',
  ],
  // Debuff (violet)
  weaken: [
    '......HHHHBB......',
    '..c...HHHHBB...c..',
    '...c..HHHHBB..c...',
    '......HBBkBB......',
    '.....kHBBkBBS.....',
    '....HBBkBBkBBS....',
    '.c..HBBBBkBBBS..c.',
    '..c.HBBBBBBBBS.c..',
    '..................',
    '.HHHHHHHHBBBBBBSS.',
    '.HHHHHHHHBBBBBBSS.',
    '..HHHHHHBBBBBBSS..',
    '...HHHHHBBBBBSS...',
    '....HHHHBBBBSS....',
    '.....HHHBBBSS.....',
    '......HHBBSS......',
    '.......HBSS.......',
    '........SS........',
  ],
  // Buff (electric blue)
  cool: [
    '........HH........',
    '.......HHBB.......',
    '......HHccBB......',
    '.....HHccBBBB.....',
    '....HHccBBBBBS....',
    '...HHccBBBBBBBS...',
    '..HHccBBBBBBBBBS..',
    '..HHcBBBBBBBBBBS..',
    '..HHBBBBBBBBBBSS..',
    '...HBBBBBBBBSSS...',
    '....BBBBBBBSSS....',
    '.....SSSSSSSS.....',
    '..................',
    '..ccc........ccc..',
    '...ccc......ccc...',
    '....ccc.cc.ccc....',
    '.....cccccccc.....',
    '.......cccc.......',
  ],
  cleanse: [
    '........cc........',
    '........HH........',
    '..c....HHBB....c..',
    '.cHc...HHBB...cHc.',
    '..c...HHccBB...c..',
    '......HHccBB......',
    '....HHHccccBBB....',
    '.cHHHHccccccBBBSS.',
    'ccHHHccccccccBBSSc',
    '.cBBBccccccccSSSS.',
    '....BBBccccSSS....',
    '......BBccSS......',
    '..c...BBccSS...c..',
    '.cHc...BBSS...cHc.',
    '..c....BBSS....c..',
    '........SS........',
    '........SS........',
    '..................',
  ],
  // Turn / Time Support (emerald)
  shorten: [
    '.wwwwwwwwwwwwwwWW.',
    '.wHHHHHHHHHHHHHWW.',
    '..kkHHBBBBBBSSkk..',
    '...kHBByyyyBBSk...',
    '...kHHByyyyBBSk...',
    '....kHHByyBBSk....',
    '.....kHHyyBSk.....',
    '......kHyBSk......',
    '.......kySk.......',
    '.......kySk.......',
    '......kHyySk......',
    '.....kHHyyBSk.....',
    '....kHHyyyyBSk....',
    '...kHHyyyyyyBSk...',
    '...kHyyyyyyyySk...',
    '..kkHHHHHHHHHSSk..',
    '.wwwwwwwwwwwwwwWW.',
    '.WWWWWWWWWWWWWWWW.',
  ],
  supply: [
    '......wwwwwwwwww..',
    '.....wWWWWWWWWWW..',
    '.....wW........W..',
    '..HHHHHHBBBBSS.W..',
    '.HHHHHHHHBBBBSSW..',
    '.HHHBBBBBBBBSSSW..',
    '.HHHBBBccBBBSSSW..',
    '.HHHBBBccBBBSSSW..',
    '.HHBBccccccBBSSW..',
    '.HHBBccccccBBSSW..',
    '.HHHBBBccBBBSSSW..',
    '.HHHBBBccBBBSSSW..',
    '.HHHBBBBBBBBSSSW..',
    '.HHHBBBBBBBBSSSW..',
    '.HHHHHHHHBBBBSS...',
    '.SSSSSSSSSSSSSS...',
    '..................',
    '..................',
  ],
  // Tile Control (medium wine-red + stone)
  breakTile: [
    '.HHHHBB....iiiiII.',
    'HHHHBBBS..iiiiIII.',
    'HHHBBBSS..iiiIIII.',
    'HBBBBBSS.y.iiIIII.',
    'HSSSSSSS.y.IIIIII.',
    '........yy........',
    '...y...y..y...y...',
    '....y..y..y..y....',
    '.iiiiII....HHHHBB.',
    'iiiiIII.y.HHHHBBBS',
    'iiiIIII.y.HHHBBBSS',
    'iiIIIII...HBBBBBSS',
    'IIIIIII...HSSSSSSS',
    '..................',
    '.....y......y.....',
    '..................',
    '..................',
    '..................',
  ],
  shiftTile: [
    '..........HHBB....',
    '...kkkkkk.HHBBBS..',
    '..kHHHHHHkHBBBBSS.',
    '..kHHBBBBkBBBBSS..',
    '..kHBBBBBkHHBB....',
    '..kHSSSSSk........',
    '..kkkkkkkk........',
    '..........kkkkkkk.',
    '..HHBB....kiiiiik.',
    '..HHBB....kiiiiik.',
    '.HHBBBB...kiiiIIk.',
    'HHBBBBB...kiiIIIk.',
    '.HHBBSSSS.kIIIIIk.',
    '..HHHHBBSSkkkkkkk.',
    '....HHBBBBSS......',
    '......HHBB........',
    '......HH..........',
    '..................',
  ],
  // Special Hidden (silver-white & obsidian-black)
  reinforce: [
    '........c..c......',
    '...c...cHccHc...c.',
    '..cHc..cBccBc..cHc',
    '..cBc..cBHHBc..cBc',
    '...cBHHBBBBBBHHBc.',
    '...cHHBBBBBBBBSSc.',
    '....cHHHHHHHHHSc..',
    '.....kkkciickkk...',
    '......kciiiick....',
    '......kciiick.....',
    '.......kciik......',
    '......kkiikk......',
    '.....kciiiick.....',
    '.....kciiiick.....',
    '....kciiiiiIck....',
    '....kIIIIIIIck....',
    '.....kkkkkkkk.....',
    '..................',
  ],
  ghost: [
    '.....cccccc.......',
    '...ccHHHHHHBB.....',
    '..cHHHHkHHHHBB....',
    '.cHHHHkkHHHHBBc...',
    '.cHHBBBBBBBBBBHc..',
    '..cHBBBBBBBBBBBSc.',
    '....ccBBBBBBBBBBc.',
    '......cBBBBBBBSc..',
    '.....cHHBBBBBS....',
    '....cHHBBBBBBSc...',
    '...cHHBBBBBBBBc...',
    '...cHBBBBBBBBSc...',
    '....cHBBBBBBSc.c..',
    '....cHBBBBBSccHc..',
    '...ccBBBBSSc.cc...',
    '..cHHBBSScc.......',
    '..cHBSScc.........',
    '...cccc...........',
  ],
  fog: [
    '......cccccc......',
    '....ccHHHHHHcc....',
    '...cHHHHHHHHHHc...',
    '..cHHHBBBBBBHHHc..',
    '.cHHBBBBBBBBBBHHc.',
    '.cHBBBBBBBBBBBBSc.',
    '..ccBBBBBBBBBBSSc.',
    '...kddkkiiikkkSS..',
    '..kddddkiiiIkk....',
    '..kddddkiiiIik....',
    '..kddddkIIIIIk....',
    '...kkkkkIIIIIk....',
    '.ccHHHHHHHHHHccc..',
    'cHHHHBBBBBBBBHHHc.',
    'cHBBBBBBBBBBBBSSc.',
    '.ccSSSSSSSSSSccc..',
    '..................',
    '..................',
  ],
};

function buildCardIcon(code) {
  const cat = CATEGORIES[ICON_CAT[code]];
  const map = {
    H: cat.gem[0],
    B: cat.gem[1],
    S: cat.gem[2],
    c: '#fffaf0',
    k: STICKER_INK,
    y: '#ffe378',
    Y: '#d48a18',
    w: '#c99a66',
    W: '#7e4e24',
    i: '#f4ecd8',
    I: '#a39582',
    d: '#4f5666',
  };

  const c = new Canvas(24, 24);
  const rows = ICON_BITMAP[code];
  rows.forEach((row, y) => {
    if (row.length !== 18) throw new Error(`ICON_BITMAP.${code}[${y}] width ${row.length} != 18`);
    for (let x = 0; x < 18; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      if (!map[ch]) throw new Error(`ICON_BITMAP.${code}: unknown key ${ch}`);
      c.set(x + 3, y + 3, map[ch]);
    }
  });

  // 1px dark ink outline (4-neighbour), then 2px cream sticker ring (radius^2 <= 5)
  const solid = (x, y) => x >= 0 && y >= 0 && x < 24 && y < 24 && c.get(x, y)[3] > 0;
  const inkPx = [];
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      if (!solid(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => solid(x + dx, y + dy))) {
        inkPx.push([x, y]);
      }
    }
  }
  for (const [x, y] of inkPx) c.set(x, y, STICKER_INK);

  const ringPx = [];
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      if (!solid(x, y)) {
        let hit = false;
        for (let dy = -2; dy <= 2 && !hit; dy++) {
          for (let dx = -2; dx <= 2 && !hit; dx++) {
            if (dx * dx + dy * dy <= 5 && solid(x + dx, y + dy)) hit = true;
          }
        }
        if (hit) ringPx.push([x, y]);
      }
    }
  }
  for (const [x, y] of ringPx) c.set(x, y, STICKER_RING);

  assertBinaryAlpha(c, `icon-${code}`);
  return c;
}

// ---------------- 5. Export All Assets & Contact Sheet ----------------
const CARD_ORDER = [
  'stun', 'expose',
  'weaken',
  'cool', 'cleanse',
  'shorten', 'supply',
  'breakTile', 'shiftTile',
  'reinforce', 'ghost', 'fog',
];

const CARD_META = {
  stun: { name: 'Choáng', cat: 'control', cost: true },
  expose: { name: 'Lộ Diện', cat: 'control', cost: false },
  weaken: { name: 'Suy Giảm', cat: 'debuff', cost: true },
  cool: { name: 'Hạ Nhiệt', cat: 'buff', cost: false },
  cleanse: { name: 'Thanh Tẩy', cat: 'buff', cost: false },
  shorten: { name: 'Rút Ngắn', cat: 'support', cost: false },
  supply: { name: 'Tiếp Tế', cat: 'support', cost: false },
  breakTile: { name: 'Phá Ô', cat: 'tile', cost: true },
  shiftTile: { name: 'Dời Ô', cat: 'tile', cost: true },
  reinforce: { name: 'Trợ Quân', cat: 'special', cost: true },
  ghost: { name: 'Lượt Ma', cat: 'special', cost: true },
  fog: { name: 'Sương Mù', cat: 'special', cost: true },
};

const fronts = {};
for (const cat of Object.keys(CATEGORIES)) {
  const c = buildFrontFrame(cat);
  fronts[cat] = c;
  savePng(`cards/frame-${cat}.png`, c);
}

const backs = {};
for (const kind of [...Object.keys(CATEGORIES), 'neutral']) {
  const c = buildCardBack(kind);
  backs[kind] = c;
  savePng(kind === 'neutral' ? 'cards/back.png' : `cards/back-${kind}.png`, c);
}

const { free, move } = buildCostIcons();
savePng('cards/cost-free.png', free);
savePng('cards/cost-move.png', move);

const icons = {};
for (const code of CARD_ORDER) {
  const c = buildCardIcon(code);
  icons[code] = c;
  savePng(`icons/cards/${code}.png`, c);
}

function scaleCanvas(src, k) {
  const out = new Canvas(src.w * k, src.h * k);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const p = src.get(x, y);
      if (p[3] === 0) continue;
      for (let dy = 0; dy < k; dy++) {
        for (let dx = 0; dx < k; dx++) out.set(x * k + dx, y * k + dy, p);
      }
    }
  }
  return out;
}

const sheetW = 1360;
const sheetH = 1020;
const sheet = new Canvas(sheetW, sheetH);
sheet.rect(0, 0, sheetW - 1, sheetH - 1, '#120e0d');

const catKeys = Object.keys(CATEGORIES);
catKeys.forEach((cat, i) => {
  const x = 30 + i * 220;
  sheet.blit(scaleCanvas(fronts[cat], 2), x, 30);
  sheet.blit(scaleCanvas(backs[cat], 2), x, 340);
});

sheet.blit(scaleCanvas(backs.neutral, 2), 30, 660);
sheet.blit(scaleCanvas(free, 4), 260, 680);
sheet.blit(scaleCanvas(move, 4), 320, 680);

CARD_ORDER.forEach((code, i) => {
  const col = i % 6;
  const row = Math.floor(i / 6);
  sheet.blit(scaleCanvas(icons[code], 4), 410 + col * 130, 660 + row * 130);
});

const contactPath = path.join(root, 'docs', 'design', 'art', 'cards', 'contact-sheet.png');
fs.mkdirSync(path.dirname(contactPath), { recursive: true });
fs.writeFileSync(contactPath, sheet.png());

const b64 = (c) => `data:image/png;base64,${c.png().toString('base64')}`;
const html = `<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<title>WeirdChess 5:7 Cards & Icons</title>
<style>
  body { margin: 0; padding: 24px; background: #17120f; color: #f0e4cc; font: 14px/1.4 system-ui, sans-serif; }
  h1, h2 { margin: 0 0 12px; }
  section { margin-bottom: 32px; }
  .row { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start; }
  .day { background: #f3e9d6; color: #3a2a1c; padding: 16px; border-radius: 6px; }
  figure { margin: 0; text-align: center; }
  figcaption { font-size: 12px; opacity: 0.85; margin-top: 4px; }
  .px { image-rendering: pixelated; display: block; }
  .mock { position: relative; width: 200px; height: 280px; }
  .mock > img.frame { width: 200px; height: 280px; image-rendering: pixelated; }
  .mock .title { position: absolute; left: 24%; right: 24%; top: 6.2%; height: 10.5%; display: grid; place-items: center; color: #f7eedb; font-weight: 700; font-size: 13px; }
  .mock .cost { position: absolute; left: 78.5%; top: 6.4%; width: 13.5%; height: 10.2%; display: grid; place-items: center; }
  .mock .cost img { width: 22px; height: 22px; image-rendering: pixelated; }
  .mock .art { position: absolute; left: 9%; right: 9%; top: 20%; height: 41%; display: grid; place-items: center; }
  .mock .art img { width: 72px; height: 72px; image-rendering: pixelated; }
  .mock .desc { position: absolute; left: 10%; right: 10%; top: 70.5%; height: 22.5%; display: grid; place-items: center; color: #f7eedb; font-size: 11px; padding: 4px; text-align: center; }
</style>
<h1>WeirdChess 5:7 Card Frames (Fixed Gold), 6-Piece Backs & 12 Icons</h1>
<section>
  <h2>6 Front Frames (2x)</h2>
  <div class="row">${catKeys.map((k) => `<figure><img class="px" width="200" height="280" src="${b64(fronts[k])}"><figcaption>${k}</figcaption></figure>`).join('')}</div>
</section>
<section>
  <h2>7 Card Backs (2x)</h2>
  <div class="row">${[...catKeys, 'neutral'].map((k) => `<figure><img class="px" width="200" height="280" src="${b64(backs[k])}"><figcaption>${k}</figcaption></figure>`).join('')}</div>
</section>
<section>
  <h2>12 Card Icons (3x) + Cost Micro-Icons (4x)</h2>
  <div class="row day">
    <figure><img class="px" width="44" height="44" src="${b64(free)}"><figcaption>cost-free</figcaption></figure>
    <figure><img class="px" width="44" height="44" src="${b64(move)}"><figcaption>cost-move</figcaption></figure>
    ${CARD_ORDER.map((code) => `<figure><img class="px" width="72" height="72" src="${b64(icons[code])}"><figcaption>${code}</figcaption></figure>`).join('')}
  </div>
</section>
<section>
  <h2>12 Composed Fronts (2x)</h2>
  <div class="row">${CARD_ORDER.map((code) => {
    const m = CARD_META[code];
    return `<div class="mock"><img class="frame" src="${b64(fronts[m.cat])}"><span class="title">${m.name}</span><span class="cost"><img src="${b64(m.cost ? move : free)}"></span><span class="art"><img src="${b64(icons[code])}"></span><span class="desc">${m.cost ? 'Tính nước' : 'Không tính nước'}</span></div>`;
  }).join('')}</div>
</section>
</html>
`;
fs.writeFileSync(path.join(root, 'docs', 'design', 'art', 'cards', 'index.html'), html);
console.log(`Generated ${catKeys.length} frames, ${catKeys.length + 1} backs, 2 cost icons, ${CARD_ORDER.length} card icons.`);
