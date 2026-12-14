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

// 26x28 bold centerpiece chess silhouettes for card backs.
const BACK_PIECE = {
  r: [
    '....oooo..oooooo..oooo....',
    '...oHHHHooHHHHHHooHHHSo...',
    '...oHBBBooHBBBBSooBBBSo...',
    '...oHBBBBBBBBBBBBBBBBSo...',
    '...oHBBBBBBBBBBBBBBBBSo...',
    '....oHBBBBBBBBBBBBBBSo....',
    '.....ooHBBBBBBBBBBSoo.....',
    '......oHBBBBBBBBBSSo......',
    '......oHBBBBBBBBBSSo......',
    '......oHBBooBBooBSSo......',
    '......oHBBooBBooBSSo......',
    '......oHBBBBBBBBBSSo......',
    '......oHBBBBBBBBBSSo......',
    '......oHBBBBBBBBBSSo......',
    '......oHBBBBBBBBBSSo......',
    '......oHBBBBBBBBBSSo......',
    '......oHBBBBBBBBBSSo......',
    '.....ooHBBBBBBBBBSSoo.....',
    '....oHHHBBBBBBBBBBBBSo....',
    '....oHBBBBBBBBBBBBBBSo....',
    '....oSSSSSSSSSSSSSSSoo....',
    '...ooHHHHHHHHHHHHHHHSoo...',
    '..oHHHHHHHHBBBBBBBBBBSSo..',
    '..oHBBBBBBBBBBBBBBBBBSSo..',
    '..oSSSSSSSSSSSSSSSSSSSSo..',
    '..oooooooooooooooooooooo..',
    '..........................',
    '..........................',
  ],
  b: [
    '...........oooo...........',
    '..........oHHHHo..........',
    '..........oHBSSo..........',
    '.........ooHHHHoo.........',
    '.......ooHHBBBBSSoo.......',
    '......oHHBBBBooBBSSo......',
    '.....oHHBBBBooBBBBSSo.....',
    '.....oHHBBBooHBBBBSSo.....',
    '.....oHBBBooHBBBBBSSo.....',
    '.....oHBBooHBBBBBBSSo.....',
    '.....oHBBBBBBBBBBBSSo.....',
    '......oHBBBBBBBBBBSo......',
    '.......ooHBBBBBBSoo.......',
    '......ooHHHHHHHHHSoo......',
    '.....oHHBBBBBBBBBBBSo.....',
    '......ooHHHHHHHHHSSoo.....',
    '.......oHBBBBBBBBBSo......',
    '.......oHBBBBBBBBBSo......',
    '......oHHBBBBBBBBBSSo.....',
    '.....oHHHBBBBBBBBBBSSo....',
    '.....oSSSSSSSSSSSSSSSo....',
    '...ooHHHHHHHHHHHHHHHSoo...',
    '..oHHHHHHHHBBBBBBBBBBSSo..',
    '..oHBBBBBBBBBBBBBBBBBSSo..',
    '..oSSSSSSSSSSSSSSSSSSSSo..',
    '..oooooooooooooooooooooo..',
    '..........................',
    '..........................',
  ],
  k: [
    '...........oooo...........',
    '...........oHHo...........',
    '........ooooHHoooo........',
    '........oHHHHHHHHo........',
    '........ooooBBoooo........',
    '...........oHHo...........',
    '......ooooooBBoooooo......',
    '....ooHHHHHHHHHHHHHHoo....',
    '...oHHHBBBBBBBBBBBSSSHo...',
    '...oHHBBBBBBBBBBBBBSSSo...',
    '....oHBBBBBBBBBBBBSSSo....',
    '....oHBBBBBBBBBBBBSSSo....',
    '.....oHBBBBBBBBBBBSSo.....',
    '.....oHBBBBBBBBBBBSSo.....',
    '......ooHHHHHHHHHSSoo.....',
    '.......oHBBBBBBBBSSo......',
    '......ooHHHHHHHHHHSoo.....',
    '......oHBBBBBBBBBBBSo.....',
    '......oSSSSSSSSSSSSSo.....',
    '.....ooHHHHHHHHHHHHSoo....',
    '....oHHHBBBBBBBBBBBBSSo...',
    '...ooHHHHHHHHHHHHHHHSoo...',
    '..oHHHHHHHHBBBBBBBBBBSSo..',
    '..oHBBBBBBBBBBBBBBBBBSSo..',
    '..oSSSSSSSSSSSSSSSSSSSSo..',
    '..oooooooooooooooooooooo..',
    '..........................',
    '..........................',
  ],
  p: [
    '..........................',
    '.........oooooooo.........',
    '.......ooHHHHHHHHoo.......',
    '......oHHHHBBBBBBBSo......',
    '.....oHHHBBBBBBBBBBSo.....',
    '.....oHHBBBBBBBBBBBSo.....',
    '.....oHBBBBBBBBBBBSSo.....',
    '......oHBBBBBBBBBBSo......',
    '.......ooHBBBBBBSoo.......',
    '.....ooooHHHHHHHHoooo.....',
    '....oHHHHHHHHHHHHHHHSo....',
    '.....ooooHBBBBBBSoooo.....',
    '........oHBBBBBBSo........',
    '........oHBBBBBBSo........',
    '.......oHHBBBBBBSSo.......',
    '.......oHBBBBBBBSSo.......',
    '......oHHBBBBBBBSSSo......',
    '......oHBBBBBBBBBSSo......',
    '.....oHHBBBBBBBBBSSSo.....',
    '....oHHHBBBBBBBBBBSSSo....',
    '....oSSSSSSSSSSSSSSSoo....',
    '...ooHHHHHHHHHHHHHHHSoo...',
    '..oHHHHHHHHBBBBBBBBBBSSo..',
    '..oHBBBBBBBBBBBBBBBBBSSo..',
    '..oSSSSSSSSSSSSSSSSSSSSo..',
    '..oooooooooooooooooooooo..',
    '..........................',
    '..........................',
  ],
  n: [
    '........ooooo.............',
    '......ooHHHHSo............',
    '.....oHHHHoBBo............',
    '....oHHHHBBBBSo...........',
    '...oHHHBBBBBBBSoo.........',
    '..oHHBBooHBBBBBBSoo.......',
    '..oHHBBBBBBBBBBBBSSo......',
    '.oHHHBBBBBBBBBBBBBSSo.....',
    '.oHHBBBBBBBBBBBBBBBSSo....',
    '.oHBBBBBBBoBBBBBBBBSSo....',
    '..ooBBBBooHBBBBBBBBSSo....',
    '....oooo.oHHBBBBBBBSSo....',
    '........oHHHBBBBBBBSSo....',
    '.......oHHHHBBBBBBBSSo....',
    '......oHHHHBBBBBBBBSSo....',
    '.....oHHHHBBBBBBBBBSSo....',
    '.....oHHHBBBBBBBBBBSSo....',
    '.....oHHBBBBBBBBBBBSSo....',
    '.....oHBBBBBBBBBBBBSSo....',
    '....ooHHHHHHHHHHHHHSSoo...',
    '...oHHHBBBBBBBBBBBBSSSo...',
    '...ooHHHHHHHHHHHHHHHSoo...',
    '..oHHHHHHHHBBBBBBBBBBSSo..',
    '..oHBBBBBBBBBBBBBBBBBSSo..',
    '..oSSSSSSSSSSSSSSSSSSSSo..',
    '..oooooooooooooooooooooo..',
    '..........................',
    '..........................',
  ],
  q: [
    '...........oooo...........',
    '..ooo..ooo.oHHo.ooo..ooo..',
    '..oHo..oHo.oBBo.oSo..oSo..',
    '..oBHo.oHo.oHBo.oSo..oBSo.',
    '.oHHBo.oBHoHBBHoBSo..oBSSo',
    '.oHHBSooHBSHBBSHBSo.oBBSSo',
    '..oHHBBBBBBBBBBBBBBBBSSo..',
    '..oHHBBBBBBBBBBBBBBBBSSo..',
    '...oHHBBBBBBBBBBBBBBSSo...',
    '...oHBBBBBBBBBBBBBBBBSo...',
    '....oHHBBBBBBBBBBBBSSo....',
    '.....ooHHHHHHHHHHHHoo.....',
    '......oHBBBBBBBBBBSo......',
    '.......oHBBBBBBBBSo.......',
    '......ooHHHHHHHHHHoo......',
    '......oHHBBBBBBBBSSo......',
    '.....ooHHHHHHHHHHHHoo.....',
    '....oHHHBBBBBBBBBBBSSo....',
    '....oHBBBBBBBBBBBBBBSo....',
    '.....oSSSSSSSSSSSSSSo.....',
    '....oHHHHHHHHHHHHHHHSo....',
    '...ooHHHHHHHHHHHHHHHSoo...',
    '..oHHHHHHHHBBBBBBBBBBSSo..',
    '..oHBBBBBBBBBBBBBBBBBSSo..',
    '..oSSSSSSSSSSSSSSSSSSSSo..',
    '..oooooooooooooooooooooo..',
    '..........................',
    '..........................',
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
function buildCardBack(kind) {
  const W = 100;
  const H = 140;
  const c = new Canvas(W, H);
  const isSpecial = kind === 'special';
  const pal = isSpecial ? SILVER : GOLD;
  const bgA = isSpecial ? '#171920' : '#261a11';
  const bgB = isSpecial ? '#0e0f14' : '#1a110b';
  const bgRim = isSpecial ? '#090a0d' : '#120b07';
  const cornerGem = kind === 'neutral' ? ['#fff6cc', '#f0c451', '#9d6a18'] : CATEGORIES[kind].gem;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if ((x === 0 || x === W - 1) && (y === 0 || y === H - 1)) continue;
      if (x === 0 || x === W - 1 || y === 0 || y === H - 1 || ((x === 1 || x === W - 2) && (y === 1 || y === H - 2))) {
        c.set(x, y, INK);
        continue;
      }
      if (x === 1 || y === 1 || x === W - 2 || y === H - 2) {
        c.set(x, y, x <= 2 || y <= 2 ? pal.hi : pal.dark);
        continue;
      }
      if (x === 2 || y === 2 || x === W - 3 || y === H - 3) {
        c.set(x, y, x <= 4 || y <= 4 ? pal.bright : pal.mid);
        continue;
      }
      if (x === 3 || y === 3 || x === W - 4 || y === H - 4) {
        c.set(x, y, INK);
        continue;
      }
      if (x === 4 || y === 4 || x === W - 5 || y === H - 5) {
        c.set(x, y, pal.mid);
        continue;
      }
      if (x === 5 || y === 5 || x === W - 6 || y === H - 6) {
        c.set(x, y, bgRim);
        continue;
      }

      const u = x - 50;
      const v = y - 70;
      const cell = (Math.floor((u + v + 200) / 8) + Math.floor((u - v + 200) / 8)) % 2 === 0;
      c.set(x, y, cell ? bgA : bgB);
    }
  }

  // Inner architectural frame (x=7..92, y=7..132)
  for (let x = 7; x <= 92; x++) {
    c.set(x, 7, pal.bright);
    c.set(x, 8, INK);
    c.set(x, 131, INK);
    c.set(x, 132, pal.mid);
  }
  for (let y = 7; y <= 132; y++) {
    c.set(7, y, pal.bright);
    c.set(8, y, INK);
    c.set(91, y, INK);
    c.set(92, y, pal.mid);
  }

  // Twin vertical diamond-studded side rails (x=10, x=89)
  for (let y = 20; y <= 119; y++) {
    const col = y % 12 === 0 ? pal.hi : pal.dark;
    c.set(10, y, col);
    c.set(89, y, col);
    if (y % 12 === 0 && y > 22 && y < 116) {
      c.set(11, y, pal.bright);
      c.set(9, y, pal.bright);
      c.set(88, y, pal.bright);
      c.set(90, y, pal.bright);
    }
  }

  // Top & Bottom medieval castle battlement notches
  for (const [by, dir] of [[7, 1], [132, -1]]) {
    for (let dx = -14; dx <= 14; dx++) c.set(50 + dx, by + dir * 4, INK);
    for (const [a, b] of [[-13, -8], [-4, 4], [8, 13]]) {
      for (let dx = a; dx <= b; dx++) {
        for (let h = 0; h <= 4; h++) {
          const isEdge = dx === a || dx === b || h === 4;
          c.set(50 + dx, by + dir * h, h === 0 ? pal.hi : isEdge ? pal.bright : pal.mid);
        }
        c.set(50 + dx, by + dir * 5, INK);
      }
    }
    for (let dx = -13; dx <= 13; dx++) {
      c.set(50 + dx, by, pal.hi);
      c.set(50 + dx, by + dir, pal.bright);
    }
  }

  drawCornerChecker(c, 3, 3, pal);
  drawCornerChecker(c, W - 8, 3, pal);
  drawCornerChecker(c, 3, H - 8, pal);
  drawCornerChecker(c, W - 8, H - 8, pal);

  for (const [gx, gy] of [[15, 16], [84, 16], [15, 123], [84, 123]]) {
    drawDiamond(c, gx, gy, 3, {
      hi: cornerGem[0],
      bright: cornerGem[1],
      mid: cornerGem[1],
      dark: cornerGem[2],
    });
  }

  // Centered Octagonal 8-Point Chess-Compass Crest
  const cx = 49.5;
  const cy = 69.5;
  for (let y = 32; y <= 107; y++) {
    for (let x = 14; x <= 85; x++) {
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      const oct = Math.max(Math.max(dx, dy) / 27, (dx + dy) / 38);
      const circ = Math.hypot(dx, dy);
      if (oct <= 1.12 && oct > 0.96) {
        c.set(x, y, oct < 1.04 ? pal.bright : INK);
      } else if (circ <= 26 && circ > 22.5) {
        c.set(x, y, circ < 24.5 ? pal.hi : pal.dark);
      } else if (circ <= 22.5) {
        c.set(x, y, isSpecial ? '#0c0d12' : '#140c07');
      }
    }
  }

  for (const [kx, ky] of [[50, 35], [50, 104], [17, 70], [82, 70]]) {
    for (let d = -2; d <= 2; d++) {
      c.set(kx + d, ky, pal.hi);
      c.set(kx, ky + d, pal.hi);
    }
    c.set(kx, ky, cornerGem[1]);
  }

  if (kind === 'neutral') {
    for (let dy = -11; dy <= 11; dy++) {
      for (let dx = -11; dx <= 11; dx++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d === 12) c.set(50 + dx, 71 + dy, INK);
        else if (d === 11) c.set(50 + dx, 71 + dy, pal.hi);
        else if (d < 11) {
          const light = (dx >= 0) === (dy >= 0);
          c.set(50 + dx, 71 + dy, light ? pal.bright : pal.deep);
        }
      }
    }
    const crown = ['o..oo..o', 'oHoHHoHo', 'oHBBBBSo', 'oHHHHHSo', 'oooooooo'];
    drawBitmap(c, crown, 46, 53, { o: INK, H: pal.hi, B: pal.bright, S: pal.dark });
  } else {
    const piece = CATEGORIES[kind].piece;
    const pPal = isSpecial
      ? { o: INK, H: '#ffffff', B: '#dce3ee', S: '#7c8696' }
      : { o: INK, H: '#fff6cc', B: '#f0c451', S: '#9d6a18' };
    drawBitmap(c, BACK_PIECE[piece], 37, 56, pPal);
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
