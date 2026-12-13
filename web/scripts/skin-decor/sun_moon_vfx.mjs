/**
 * Sun / Moon Goddess — VFX quân cờ (Di chuyển & Ăn quân) dựng bằng thư viện pixelfx.
 *
 * Xuất 8 sprite strip chuẩn WeirdChess (40x40/khung, alpha nhị phân 0/255, khung cuối rỗng)
 * và tệp metadata atlas piece-vfx.json vào web/public/art/skins/sun-moon-goddess/fx/:
 *   - Di chuyển (280x40 = 6 khung + 1 rỗng, 8 fps, 750ms, delay 180ms):
 *       move-sun.png, move-moon.png, move-pawn-sun.png, move-pawn-moon.png
 *   - Ăn quân (360x40 = 8 khung + 1 rỗng, 8 fps, 1000ms, delay 180ms):
 *       capture-sun-royal.png, capture-moon-royal.png, capture-sun-light.png, capture-moon-light.png
 *
 * Chạy:
 *   node web/scripts/skin-decor/sun_moon_vfx.mjs [/duong/dan/pixelfx]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PIXELFX_DIR = process.argv[2] || '/home/antigravity/pixelfx';
const coreUrl = pathToFileURL(path.join(PIXELFX_DIR, 'src/core/index.js')).href;
const { createFrame, clearFrame, painterFor, hex, ease, clamp } = await import(coreUrl);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..', '..');
const FX_DIR = path.join(ROOT, 'web', 'public', 'art', 'skins', 'sun-moon-goddess', 'fx');
fs.mkdirSync(FX_DIR, { recursive: true });

const TILE = 40;
const TAU = Math.PI * 2;

// Bảng màu 2 phe (không đụng màu Ice cyan, Lava đỏ cam hay đỏ Check)
const SUN = {
  ink:  hex('#3a1e10'),
  dark: hex('#cc6f18'),
  mid:  hex('#f5aa2c'),
  hi:   hex('#ffde64'),
  hot:  hex('#fffbd6'),
};
const MOON = {
  ink:  hex('#070d20'),
  dark: hex('#1c4e96'),
  mid:  hex('#3d8ee6'),
  hi:   hex('#84ceff'),
  hot:  hex('#eefbff'),
};

// Bộ sinh số ngẫu nhiên xác định (deterministic, không dùng Math.random)
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Ghi PNG RGBA 8-bit filter=0 (tương thích 100% trình duyệt & script kiểm tra)
function writePng(rgba, w, h, outPath) {
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (tag, data) => {
    const t = Buffer.from(tag, 'ascii');
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const body = Buffer.concat([t, data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body), 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(outPath, png);
}

// Thêm viền mảnh 1px quanh các pixel hiện có trong frame (chỉ giữ viền màu tối, giúp FX nổi trên cả ô sáng)
function addOutline(frame, inkCol) {
  const { w, h, color } = frame;
  const copy = new Uint32Array(color);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (copy[i] !== 0) continue;
      if (copy[i - 1] || copy[i + 1] || copy[i - w] || copy[i + w]) {
        color[i] = inkCol;
      }
    }
  }
}

// Xóa sạch tâm 20x20 (x=10..29, y=10..29) để đảm bảo KHÔNG che quân từ khung 3 trở đi
function clearCenter(frame, x0 = 10, y0 = 10, x1 = 29, y1 = 29) {
  const { w, color } = frame;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      color[y * w + x] = 0;
    }
  }
}

// Vẽ ngôi sao 4 cánh pixel sắc nét bằng pixelfx Painter
function drawStar(p, cx, cy, r, pal, a = 1) {
  const ix = Math.round(cx), iy = Math.round(cy);
  p.put(ix, iy, pal.hot, a);
  for (let d = 1; d <= r; d++) {
    const col = d === 1 ? pal.hi : pal.mid;
    p.put(ix - d, iy, col, a);
    p.put(ix + d, iy, col, a);
    p.put(ix, iy - d, col, a);
    p.put(ix, iy + d, col, a);
  }
}

// Vẽ vòng elip pixel mịn quanh chân đế hoặc quanh ô
function drawEllipseRing(p, cx, cy, rx, ry, col, a = 1, thick = 1, a0 = 0, a1 = TAU) {
  const steps = Math.max(48, Math.round(Math.max(rx, ry) * 14));
  for (let i = 0; i <= steps; i++) {
    const ang = a0 + (a1 - a0) * (i / steps);
    const x = cx + Math.cos(ang) * rx;
    const y = cy + Math.sin(ang) * ry;
    p.put(Math.round(x), Math.round(y), col, a);
    if (thick > 1) {
      p.put(Math.round(x), Math.round(y + 1), col, a * 0.85);
    }
  }
}

// Vẽ đường thẳng pixel có bề dày mềm
function drawSegment(p, x0, y0, x1, y1, col, a = 1, thick = 1) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + (x1 - x0) * t);
    const y = Math.round(y0 + (y1 - y0) * t);
    p.put(x, y, col, a);
    if (thick >= 2) {
      p.put(x + 1, y, col, a);
      p.put(x, y + 1, col, a);
    }
  }
}

// Chuyển chuỗi khung pixelfx -> strip PNG ngang (kèm 1 khung rỗng ở cuối)
function bakeStrip(name, animFrames, drawFn) {
  const total = animFrames + 1; // +1 khung rỗng cuối chuẩn WeirdChess
  const W = TILE * total;
  const H = TILE;
  const strip = new Uint8Array(W * H * 4);
  const frame = createFrame(TILE, TILE);
  const p = painterFor(frame);

  for (let fi = 0; fi < animFrames; fi++) {
    clearFrame(frame);
    p.reset();
    drawFn(p, frame, fi, animFrames);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const c = frame.color[y * TILE + x];
        if (!c) continue;
        const off = (y * W + (fi * TILE + x)) * 4;
        strip[off] = c & 255;
        strip[off + 1] = (c >>> 8) & 255;
        strip[off + 2] = (c >>> 16) & 255;
        strip[off + 3] = 255; // alpha nhị phân tuyệt đối!
      }
    }
  }
  const outPath = path.join(FX_DIR, `${name}.png`);
  writePng(strip, W, H, outPath);
  return { file: `${name}.png`, frames: total, animFrames, size: [W, H] };
}

// ==============================================================================
// 1. MOVE VFX (6 khung động + 1 rỗng = 280x40)
// ==============================================================================
function drawMove(side, isPawn) {
  const pal = side === 'sun' ? SUN : MOON;
  const rng = makeRng(side === 'sun' ? (isPawn ? 101 : 202) : (isPawn ? 303 : 404));
  // Khởi tạo các hạt bụi nắng / đốm sao bay lên dọc rìa ngoài (không vào tâm che quân!)
  const moteCount = isPawn ? 4 : 7;
  const motes = Array.from({ length: moteCount }, (_, i) => {
    const leftSide = i % 2 === 0;
    const x0 = leftSide ? (3 + rng() * 6) : (30 + rng() * 6);
    const y0 = 26 + rng() * 9;
    return {
      x0, y0,
      vx: (leftSide ? -1 : 1) * (1.5 + rng() * 2.5),
      vy: -(9 + rng() * 11),
      big: !isPawn && i < 3,
      delay: rng() * 0.16,
    };
  });

  return (p, frame, fi, N) => {
    const u = fi / (N - 1); // 0..1
    const e = ease.outQuart(u);
    const fade = u < 0.55 ? 1 : clamp(1 - (u - 0.55) / 0.5, 0, 1);

    // 1. Vòng sóng đáp chân đế (y=34)
    const rx0 = isPawn ? 6 : 9;
    const rx1 = isPawn ? 13 : 17.5;
    const ry0 = isPawn ? 2.2 : 3.2;
    const ry1 = isPawn ? 4.0 : 5.2;
    const rx = rx0 + (rx1 - rx0) * e;
    const ry = ry0 + (ry1 - ry0) * e;

    if (side === 'sun') {
      // Sun: Vòng nhật quang nguyên vẹn nở mượt + tia nắng ngắn ở 2 bên chân đế
      const ringCol = fi === 0 ? pal.hot : fi <= 2 ? pal.hi : pal.mid;
      drawEllipseRing(p, 19.5, 34.0, rx, ry, ringCol, fade, fi <= 1 ? 2 : 1);
      if (!isPawn && fi <= 3) {
        drawEllipseRing(p, 19.5, 34.0, rx * 0.72, ry * 0.72, pal.dark, fade * 0.75, 1);
      }
      // 2 vệt tia nắng ngang ngắn bật ra ở khung 0..2
      if (fi <= 2) {
        const len = isPawn ? 2 : 4;
        drawSegment(p, 19.5 - rx - 1, 34, 19.5 - rx - len, 33 - fi, pal.hi, 1 - fi * 0.25);
        drawSegment(p, 19.5 + rx + 1, 34, 19.5 + rx + len, 33 - fi, pal.hi, 1 - fi * 0.25);
      }
    } else {
      // Moon: Hai cung trăng khuyết đối xứng trượt mở quanh chân đế + điểm sao lấp lánh
      const ringCol = fi === 0 ? pal.hot : fi <= 2 ? pal.hi : pal.mid;
      drawEllipseRing(p, 19.5, 34.0, rx, ry, ringCol, fade, fi <= 1 ? 2 : 1, 0.18, Math.PI - 0.18);
      drawEllipseRing(p, 19.5, 34.0, rx, ry, pal.mid, fade * 0.85, 1, Math.PI + 0.3, TAU - 0.3);
      if (fi <= 2) {
        // Hai chấm sao trượt theo 2 đầu cung trăng
        const sx1 = 19.5 - rx, sx2 = 19.5 + rx;
        drawStar(p, sx1, 33 - fi, 1, pal, 1 - fi * 0.2);
        drawStar(p, sx2, 33 - fi, 1, pal, 1 - fi * 0.2);
      }
    }

    // 2. Các hạt nắng / sao băng bay nhẹ ở 2 rìa ô (tâm quân hoàn toàn thoáng!)
    for (const m of motes) {
      const mt = clamp((u - m.delay) / (1 - m.delay), 0, 1);
      if (mt <= 0 || mt >= 0.98) continue;
      const mx = m.x0 + m.vx * ease.outQuad(mt);
      const my = m.y0 + m.vy * ease.outCubic(mt);
      const ma = mt < 0.3 ? 1 : clamp(1 - (mt - 0.3) / 0.72, 0, 1);
      if (m.big && mt < 0.65) {
        drawStar(p, mx, my, mt < 0.35 ? 2 : 1, pal, ma);
      } else {
        p.put(Math.round(mx), Math.round(my), mt < 0.4 ? pal.hot : pal.mid, ma);
      }
    }

    // Khung 0..1 thêm viền mảnh cực nhẹ cho vòng chân đế để nổi cả trên ô sáng
    if (fi <= 1 && !isPawn) {
      addOutline(frame, pal.ink);
    }
    // Đảm bảo vùng giữa thân quân luôn thoáng từ khung 2 trở đi (giữ lại vòng chân đế y >= 30)
    if (fi >= 2) {
      clearCenter(frame, 10, 10, 29, 29);
    }
  };
}

// ==============================================================================
// 2. CAPTURE VFX (8 khung động + 1 rỗng = 360x40)
//    Khung 0-1: Hero impact cực đã! Khung 2..7: tâm 20x20 TRONG SUỐT 100%!
// ==============================================================================
function drawCaptureSunRoyal() {
  const pal = SUN;
  const rng = makeRng(707);
  const sparks = Array.from({ length: 14 }, (_, i) => {
    const ang = (i / 14) * TAU + (rng() - 0.5) * 0.25;
    return {
      ang,
      spd: 12 + rng() * 11,
      grav: 7 + rng() * 6,
      big: i % 3 === 0,
      life: 0.65 + rng() * 0.32,
    };
  });

  return (p, frame, fi, N) => {
    const u = fi / (N - 1);
    const e = ease.outExpo(u);

    if (fi === 0) {
      // HERO FRAME 1: Bùng nổ Mặt Trời 8 tia rực trắng-vàng ngay điểm ăn quân!
      for (let k = 0; k < 8; k++) {
        const a = k * (TAU / 8);
        const len = k % 2 === 0 ? 15 : 10;
        drawSegment(p, 19.5, 19.5, 19.5 + Math.cos(a) * len, 19.5 + Math.sin(a) * len, k % 2 === 0 ? pal.hot : pal.hi, 1, k % 2 === 0 ? 2 : 1);
      }
      for (let y = 14; y <= 25; y++) {
        for (let x = 14; x <= 25; x++) {
          const d = Math.hypot(x - 19.5, y - 19.5);
          if (d <= 5.5) p.put(x, y, d <= 3.2 ? pal.hot : pal.hi, 1);
        }
      }
      addOutline(frame, pal.ink);
    } else if (fi === 1) {
      // HERO FRAME 2: Đỉnh xung lực — vòng sóng lửa hoàng kim nở rộng + 8 tia vút ra mép ô!
      drawEllipseRing(p, 19.5, 19.5, 13.5, 13.5, pal.hi, 1, 2);
      drawEllipseRing(p, 19.5, 19.5, 11.5, 11.5, pal.hot, 1, 1);
      for (let k = 0; k < 8; k++) {
        const a = k * (TAU / 8);
        const r0 = 7.5;
        const r1 = k % 2 === 0 ? 18.5 : 15;
        drawSegment(p, 19.5 + Math.cos(a) * r0, 19.5 + Math.sin(a) * r0, 19.5 + Math.cos(a) * r1, 19.5 + Math.sin(a) * r1, k % 2 === 0 ? pal.hot : pal.mid, 1, 2);
      }
      addOutline(frame, pal.ink);
    } else {
      // KHUNG 3..8: Tâm 20x20 MỞ SẠCH -> vòng hào quang vỡ thành 4 cung lửa + mưa tàn nắng quanh viền ô!
      const rRing = 13.5 + 5.5 * ease.outQuart((fi - 1) / (N - 2));
      const ringAlpha = clamp(1 - (fi - 2) / 3.2, 0, 1);
      if (ringAlpha > 0.05) {
        for (let q = 0; q < 4; q++) {
          const baseA = q * (TAU / 4) + 0.18 + (fi - 2) * 0.07;
          drawEllipseRing(p, 19.5, 19.5, rRing, rRing, fi <= 3 ? pal.hi : pal.mid, ringAlpha, 1, baseA, baseA + 0.95);
        }
      }
      // 4 ngôi sao nắng ở 4 góc ô ở khung 2..4
      if (fi <= 4) {
        const off = 14 + (fi - 2) * 1.4;
        for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          drawStar(p, 19.5 + dx * off, 19.5 + dy * off, fi === 2 ? 2 : 1, pal, 1 - (fi - 2) * 0.3);
        }
      }
      // 14 tàn lửa văng ra và rơi nhẹ theo trọng lực (giữ đuôi tàn ấm rõ nét qua F6-F7)
      for (const s of sparks) {
        const st = u / (s.life * 1.12);
        if (st >= 1) continue;
        const dist = 8 + s.spd * ease.outCubic(st);
        const sx = 19.5 + Math.cos(s.ang) * dist;
        const sy = 19.5 + Math.sin(s.ang) * dist + s.grav * st * st;
        const sa = st < 0.55 ? 1 : clamp(1 - (st - 0.55) / 0.45, 0, 1);
        const col = st < 0.35 ? pal.hot : st < 0.68 ? pal.hi : st < 0.85 ? pal.mid : pal.dark;
        p.put(Math.round(sx), Math.round(sy), col, sa);
        if (s.big && st < 0.72) p.put(Math.round(sx + 1), Math.round(sy), pal.mid, sa * 0.85);
      }
      clearCenter(frame); // Bắt buộc trống 100% tâm 20x20 từ khung 3!
    }
  };
}

function drawCaptureMoonRoyal() {
  const pal = MOON;
  const rng = makeRng(808);
  const shards = Array.from({ length: 16 }, (_, i) => {
    const ang = (i / 16) * TAU + (rng() - 0.5) * 0.28;
    return {
      ang,
      spd: 10 + rng() * 10,
      spin: (i % 2 ? 1 : -1) * 0.38,
      star: i % 3 === 0,
      life: 0.72 + rng() * 0.32,
    };
  });

  return (p, frame, fi, N) => {
    const u = fi / (N - 1);

    if (fi === 0) {
      // HERO FRAME 1: Đại Nhát Chém Trăng Lưỡi Liềm cong vút từ trên-phải xuống dưới-trái!
      for (let i = 0; i <= 70; i++) {
        const t = i / 70;
        const a = -0.9 + t * 2.55;
        const rOut = 14.5;
        const rIn = 14.5 - Math.sin(t * Math.PI) * 5.8;
        for (let r = rIn; r <= rOut; r += 0.6) {
          const x = 18.5 + Math.cos(a) * r;
          const y = 20.5 + Math.sin(a) * r;
          const col = r > rOut - 1.7 ? pal.hot : r > rIn + 1.5 ? pal.hi : pal.mid;
          p.put(Math.round(x), Math.round(y), col, 1);
        }
      }
      drawStar(p, 27, 9, 3, pal, 1);
      addOutline(frame, pal.ink);
    } else if (fi === 1) {
      // HERO FRAME 2: Cung trăng mở cực đại + 2 sao băng rực ở đầu & đuôi cung!
      for (let i = 0; i <= 80; i++) {
        const t = i / 80;
        const a = -1.15 + t * 3.1;
        const rOut = 17.5;
        const rIn = 17.5 - Math.sin(t * Math.PI) * 4.2;
        for (let r = rIn; r <= rOut; r += 0.6) {
          const x = 19.5 + Math.cos(a) * r;
          const y = 19.5 + Math.sin(a) * r;
          const col = r > rOut - 1.4 ? pal.hot : pal.hi;
          p.put(Math.round(x), Math.round(y), col, 1);
        }
      }
      drawStar(p, 29, 7, 3, pal, 1);
      drawStar(p, 8, 29, 2, pal, 1);
      addOutline(frame, pal.ink);
    } else {
      // KHUNG 3..8: Tâm 20x20 MỞ SẠCH -> dư chấn cung trăng bạc xoay & vỡ thành mưa sao băng!
      const arcAlpha = clamp(1 - (fi - 2) / 3.8, 0, 1);
      if (arcAlpha > 0.05) {
        const r = 14.5 + (fi - 2) * 1.0;
        drawEllipseRing(p, 19.5, 19.5, r, r, fi <= 3 ? pal.hi : pal.mid, arcAlpha, 1, -1.0 + (fi - 2) * 0.14, 1.5 + (fi - 2) * 0.14);
        drawEllipseRing(p, 19.5, 19.5, r - 1, r - 1, pal.dark, arcAlpha * 0.85, 1, 2.2 + (fi - 2) * 0.14, 4.1 + (fi - 2) * 0.14);
      }
      for (const s of shards) {
        const st = u / (s.life * 1.1);
        if (st >= 1) continue;
        const dist = 8.5 + s.spd * ease.outCubic(st);
        const a = s.ang + s.spin * st;
        const sx = 19.5 + Math.cos(a) * dist;
        const sy = 19.5 + Math.sin(a) * dist;
        const sa = st < 0.52 ? 1 : clamp(1 - (st - 0.52) / 0.48, 0, 1);
        if (s.star && st < 0.78) {
          drawStar(p, sx, sy, st < 0.42 ? 2 : 1, pal, sa);
        } else {
          p.put(Math.round(sx), Math.round(sy), st < 0.42 ? pal.hot : st < 0.74 ? pal.hi : pal.mid, sa);
        }
      }
      clearCenter(frame); // Bắt buộc trống 100% tâm 20x20 từ khung 3!
    }
  };
}

function drawCaptureLight(side) {
  const pal = side === 'sun' ? SUN : MOON;
  const rng = makeRng(side === 'sun' ? 909 : 999);
  const bits = Array.from({ length: 12 }, (_, i) => ({
    ang: (i / 12) * TAU + (rng() - 0.5) * 0.28,
    spd: 9 + rng() * 9,
    star: i % 3 === 0,
    life: 0.72 + rng() * 0.3,
  }));

  return (p, frame, fi, N) => {
    const u = fi / (N - 1);
    if (side === 'sun') {
      // Sun Light (Tượng/Mã/Tốt): Xung Tia Nắng Chéo + 4 sao góc lấp lánh
      if (fi === 0) {
        for (let k = 0; k < 4; k++) {
          const a = Math.PI / 4 + k * (TAU / 4);
          drawSegment(p, 19.5, 19.5, 19.5 + Math.cos(a) * 14, 19.5 + Math.sin(a) * 14, pal.hot, 1, 2);
        }
        drawStar(p, 19.5, 19.5, 4, pal, 1);
        addOutline(frame, pal.ink);
      } else if (fi === 1) {
        drawEllipseRing(p, 19.5, 19.5, 12.5, 12.5, pal.hi, 1, 1);
        for (let k = 0; k < 4; k++) {
          const a = Math.PI / 4 + k * (TAU / 4);
          drawSegment(p, 19.5 + Math.cos(a) * 7, 19.5 + Math.sin(a) * 7, 19.5 + Math.cos(a) * 17, 19.5 + Math.sin(a) * 17, pal.hi, 1, 2);
        }
        addOutline(frame, pal.ink);
      } else {
        const tipAlpha = clamp(1 - (fi - 2) / 3.8, 0, 1);
        if (tipAlpha > 0.05) {
          const off = 13 + (fi - 2) * 1.3;
          for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            drawStar(p, 19.5 + dx * off, 19.5 + dy * off, fi === 2 ? 2 : 1, pal, tipAlpha);
          }
        }
        for (const b of bits) {
          const st = u / (b.life * 1.1);
          if (st >= 1) continue;
          const d = 8.5 + b.spd * ease.outCubic(st);
          const sx = 19.5 + Math.cos(b.ang) * d;
          const sy = 19.5 + Math.sin(b.ang) * d + 4 * st * st;
          const sa = st < 0.5 ? 1 : clamp(1 - (st - 0.5) / 0.5, 0, 1);
          p.put(Math.round(sx), Math.round(sy), st < 0.4 ? pal.hot : st < 0.72 ? pal.hi : pal.dark, sa);
        }
        clearCenter(frame);
      }
    } else {
      // Moon Light (Tượng/Mã/Tốt): Chớp Sao Băng Thoi + Cặp Cung Trăng Đôi (KHÔNG giống tâm ngắm!)
      if (fi === 0) {
        // Viên sao kim cương 4 cánh nhọn thanh lịch + tia chéo mảnh
        for (let d = 0; d <= 13; d++) {
          const w = Math.max(0, Math.round((1 - d / 13) * 2.2));
          for (let k = -w; k <= w; k++) {
            const col = d < 4 ? pal.hot : d < 9 ? pal.hi : pal.mid;
            p.put(20 + d, 20 + k, col, 1);
            p.put(19 - d, 20 + k, col, 1);
            p.put(20 + k, 20 + d, col, 1);
            p.put(20 + k, 19 - d, col, 1);
          }
        }
        addOutline(frame, pal.ink);
      } else if (fi === 1) {
        // Cặp cung trăng mảnh đối xứng văng ra + 4 ngôi sao tinh tú ở 4 góc chéo!
        drawEllipseRing(p, 19.5, 19.5, 13.5, 13.5, pal.hot, 1, 2, -0.7, 0.85);
        drawEllipseRing(p, 19.5, 19.5, 13.5, 13.5, pal.hi, 1, 2, Math.PI - 0.7, Math.PI + 0.85);
        for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          drawStar(p, 19.5 + dx * 12, 19.5 + dy * 12, 2, pal, 1);
        }
        addOutline(frame, pal.ink);
      } else {
        // Vỡ thành mảnh tinh tú & bụi sao bạc lấp lánh quay nhẹ quanh rìa ô
        const arcAlpha = clamp(1 - (fi - 2) / 3.4, 0, 1);
        if (arcAlpha > 0.05) {
          const r = 14.5 + (fi - 2) * 1.1;
          drawEllipseRing(p, 19.5, 19.5, r, r, pal.hi, arcAlpha, 1, -0.5 + (fi - 2) * 0.16, 0.7 + (fi - 2) * 0.16);
          drawEllipseRing(p, 19.5, 19.5, r, r, pal.mid, arcAlpha, 1, Math.PI - 0.5 + (fi - 2) * 0.16, Math.PI + 0.7 + (fi - 2) * 0.16);
        }
        for (const b of bits) {
          const st = u / (b.life * 1.1);
          if (st >= 1) continue;
          const d = 8.5 + b.spd * ease.outCubic(st);
          const a = b.ang + 0.3 * st;
          const sx = 19.5 + Math.cos(a) * d;
          const sy = 19.5 + Math.sin(a) * d;
          const sa = st < 0.5 ? 1 : clamp(1 - (st - 0.5) / 0.5, 0, 1);
          if (b.star && st < 0.72) {
            drawStar(p, sx, sy, st < 0.38 ? 2 : 1, pal, sa);
          } else {
            p.put(Math.round(sx), Math.round(sy), st < 0.42 ? pal.hot : st < 0.75 ? pal.hi : pal.mid, sa);
          }
        }
        clearCenter(frame);
      }
    }
  };
}

// ==============================================================================
// XUẤT TOÀN BỘ 8 STRIP & METADATA ATLAS JSON
// ==============================================================================
const baked = {
  moveSun:         bakeStrip('move-sun',          6, drawMove('sun', false)),
  moveMoon:        bakeStrip('move-moon',         6, drawMove('moon', false)),
  movePawnSun:     bakeStrip('move-pawn-sun',     6, drawMove('sun', true)),
  movePawnMoon:    bakeStrip('move-pawn-moon',    6, drawMove('moon', true)),
  captureSunRoyal: bakeStrip('capture-sun-royal', 8, drawCaptureSunRoyal()),
  captureMoonRoyal:bakeStrip('capture-moon-royal',8, drawCaptureMoonRoyal()),
  captureSunLight: bakeStrip('capture-sun-light', 8, drawCaptureLight('sun')),
  captureMoonLight:bakeStrip('capture-moon-light',8, drawCaptureLight('moon')),
};

const atlas = {
  skin: 'sun-moon-goddess',
  rarity: 'epic',
  generator: 'pixelfx (web/scripts/skin-decor/sun_moon_vfx.mjs)',
  framePx: [40, 40],
  pixelArt: { binaryAlpha: true, rendering: 'pixelated' },
  reducedMotion: 'hidden',
  effects: {
    move: {
      event: 'piece-landed-quiet',
      layer: 'over-piece (z-index: 3)',
      pivot: [20, 34],
      frames: 7,
      animatedFrames: 6,
      blankLastFrame: true,
      fps: 8,
      durationMs: 750,
      delayMs: 180,
      loop: false,
      clearCenterFromFrame: 2,
      strips: {
        sunMajor:  baked.moveSun.file,
        moonMajor: baked.moveMoon.file,
        sunPawn:   baked.movePawnSun.file,
        moonPawn:  baked.movePawnMoon.file,
      },
    },
    capture: {
      event: 'piece-landed-capture',
      layer: 'over-piece (z-index: 5)',
      pivot: [20, 20],
      frames: 9,
      animatedFrames: 8,
      blankLastFrame: true,
      fps: 8,
      durationMs: 1000,
      delayMs: 180,
      loop: false,
      clearCenterFromFrame: 2,
      strips: {
        sunRoyal:  baked.captureSunRoyal.file,
        moonRoyal: baked.captureMoonRoyal.file,
        sunLight:  baked.captureSunLight.file,
        moonLight: baked.captureMoonLight.file,
      },
    },
  },
};

fs.writeFileSync(path.join(FX_DIR, 'piece-vfx.json'), JSON.stringify(atlas, null, 2) + '\n', 'utf8');
console.log('Baked 8 pixelfx strips + piece-vfx.json ->', FX_DIR);
for (const [k, v] of Object.entries(baked)) {
  console.log(`  ${k.padEnd(18)} ${v.file.padEnd(24)} ${v.size[0]}x${v.size[1]} (${v.frames} frames)`);
}
