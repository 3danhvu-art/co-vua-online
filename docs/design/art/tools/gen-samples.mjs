// Generates 3 style samples (pieces, tiles, frame, cards, board) + samples/index.html.
// Run: node docs/design/art/tools/gen-samples.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, Sprite, hex } from './pixel.mjs';
import { buildPiece, PIECE_TYPES, CELL } from './pieces.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'samples');
const ramp = (a) => a.map(hex);

// ---- shared greys (the 60% + 30%) ----
const GREY = {
  bg: '#101115',
  panel: '#1a1c21',
  dark: '#2f323a', // dark square base
  light: '#838995', // light square base
  outlineW: '#1b1d23',
  outlineB: '#040506',
  white: ['#666b78', '#979cab', '#c4c8d2', '#e4e6ec', '#fbfbfd'],
  black: ['#0c0d10', '#16171c', '#24262e', '#383b46', '#5b606f'],
};

// ---- the 10%: accent per style ----
const STYLES = {
  gold: {
    id: 'gold',
    name: 'A · Vàng Cổ Kim',
    note: 'Đen xám + vàng đồng cổ. Cảm giác lâu đài, sang, kinh điển. Không trùng màu băng, dung nham, cổng.',
    trim: ['#4a2f08', '#8a5a10', '#c98f1f', '#f0be3a', '#fff0a8'],
    gem: ['#4a2f08', '#8a5a10', '#c98f1f', '#f0be3a', '#fff0a8'],
    accent: ['#c98f1f', '#f0be3a'],
  },
  jade: {
    id: 'jade',
    name: 'B · Ngọc Lục Bảo',
    note: 'Đen xám + xanh ngọc. Lạnh, sạch, hơi huyền bí. Nổi bật trên nền xám, không trùng băng (xanh lam) và cổng (tím).',
    trim: ['#0a3326', '#12684a', '#1da273', '#4ddba3', '#caffe9'],
    gem: ['#0a3326', '#12684a', '#1da273', '#4ddba3', '#caffe9'],
    accent: ['#1da273', '#4ddba3'],
  },
  crimson: {
    id: 'crimson',
    name: 'C · Đỏ Thẫm + chút Vàng',
    note: 'Đen xám + đỏ thẫm, ngọc nhỏ màu vàng (2 màu nhấn). Mạnh, kịch tính. Gần Dung Nham hơn hai mẫu kia nên AI 2 phải chọn cam sáng hơn.',
    trim: ['#43090f', '#821320', '#c0293a', '#ea5566', '#ffc2c8'],
    gem: ['#4a2f08', '#8a5a10', '#c98f1f', '#f0be3a', '#fff0a8'],
    accent: ['#c0293a', '#f0be3a'],
  },
};

const palFor = (st, side) => ({
  body: ramp(side === 'w' ? GREY.white : GREY.black),
  trim: ramp(st.trim),
  gem: ramp(st.gem),
  outline: hex(side === 'w' ? GREY.outlineW : GREY.outlineB),
  cut: hex(side === 'w' ? GREY.outlineW : '#000000'),
});

// ---- tiles ----
function tile(base, seed) {
  const c = new Canvas(CELL, CELL);
  const b = hex(base);
  const shade = (k) => [0, 1, 2].map((i) => Math.max(0, Math.min(255, b[i] + k))).concat(255);
  for (let y = 0; y < CELL; y++)
    for (let x = 0; x < CELL; x++) {
      const n = Math.abs(Math.sin((x + seed) * 12.9898 + (y + seed * 3) * 78.233) * 43758.5453) % 1;
      let k = n < 0.08 ? 7 : n < 0.15 ? -7 : 0;
      if (y === 0 || x === 0) k += 12; // top/left bevel
      if (y === CELL - 1 || x === CELL - 1) k -= 12; // bottom/right bevel
      c.set(x, y, shade(k));
    }
  return c;
}

// ---- frame: 360x360 with 320x320 hole ----
function frame(st) {
  const S = 360;
  const F = 20;
  const c = new Canvas(S, S);
  const acc = hex(st.accent[0]);
  const accHi = hex(st.accent[1]);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = Math.min(x, y, S - 1 - x, S - 1 - y); // distance from outer edge
      if (d >= F) continue;
      let col;
      if (d === 0) col = hex('#050608');
      else if (d === 1) col = hex('#4f5360');
      else if (d === 2) col = hex('#3a3d48');
      else if (d <= 13) {
        col = hex('#1c1e25');
        if ((x + y) % 8 === 0 && d >= 5 && d <= 11) col = hex('#22252d'); // faint diagonal studs
      } else if (d === 14) col = hex('#101116');
      else if (d === 15) col = acc;
      else if (d === 16) col = accHi;
      else if (d === 17) col = acc;
      else if (d === 18) col = hex('#0a0b0e');
      else col = hex('#000000');
      c.set(x, y, col);
    }
  // corner gems
  for (const [gx, gy] of [[10, 10], [S - 11, 10], [10, S - 11], [S - 11, S - 11]]) {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const m = Math.abs(dx) + Math.abs(dy);
        if (m <= 4) c.set(gx + dx, gy + dy, m === 4 ? hex('#050608') : m === 3 ? acc : m === 2 ? accHi : hex(st.trim[4]));
      }
  }
  return c;
}

// ---- cards: 48x64 ----
function cardBase(st) {
  const W = 48;
  const H = 64;
  const c = new Canvas(W, H);
  const acc = hex(st.accent[0]);
  const accHi = hex(st.accent[1]);
  c.rect(0, 0, W - 1, H - 1, '#050608');
  c.rect(1, 1, W - 2, H - 2, '#2d3039');
  c.rect(1, 1, W - 2, 1, '#555a68'); // top bevel
  c.rect(1, 1, 1, H - 2, '#555a68');
  c.rect(W - 2, 2, W - 2, H - 2, '#1c1e25');
  c.rect(2, H - 2, W - 2, H - 2, '#1c1e25');
  c.rect(3, 3, W - 4, 3, acc); // accent inner line
  c.rect(3, H - 4, W - 4, H - 4, acc);
  c.rect(3, 3, 3, H - 4, acc);
  c.rect(W - 4, 3, W - 4, H - 4, acc);
  for (const [x, y] of [[3, 3], [W - 4, 3], [3, H - 4], [W - 4, H - 4]]) c.rect(x - 1, y - 1, x + 1, y + 1, accHi);
  // cut corners
  for (const [x, y] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]]) c.set(x, y, [0, 0, 0, 0]);
  // art window
  c.rect(6, 7, 41, 42, '#050608');
  for (let y = 8; y <= 41; y++)
    for (let x = 7; x <= 40; x++) {
      const t = (y - 8) / 33;
      const v = Math.round(18 + t * 14 + (((x + y) & 1) && t > 0.6 ? 3 : 0));
      c.set(x, y, [v, v + 1, v + 5, 255]);
    }
  // title + text plates (UI draws the text on top)
  c.rect(6, 45, 41, 53, '#050608');
  c.rect(7, 46, 40, 52, '#1b1d24');
  c.rect(7, 46, 40, 46, acc);
  c.rect(6, 55, 41, 60, '#050608');
  c.rect(7, 56, 40, 59, '#23262e');
  return c;
}

function shieldCard(st) {
  const c = cardBase(st);
  const s = new Sprite(30, 32);
  const body = s.part('body', 'body');
  const rim = s.part('rim', 'trim');
  const boss = s.part('boss', 'gem');
  s.poly(rim, [[3, 3], [27, 3], [27, 17], [15, 30], [3, 17]]);
  s.poly(body, [[6, 6], [24, 6], [24, 16], [15, 26], [6, 16]]);
  s.ell(boss, 15, 14, 3.5, 3.5);
  const img = s.render({
    body: ramp(GREY.white),
    trim: ramp(st.trim),
    gem: ramp(st.gem),
    outline: hex('#040506'),
    cut: hex('#040506'),
  });
  c.blit(img, 9, 9);
  return c;
}

function backCard(st) {
  const c = cardBase(st);
  const acc = hex(st.accent[0]);
  const accHi = hex(st.accent[1]);
  // diamond lattice over the whole inner area
  for (let y = 8; y <= 59; y++)
    for (let x = 7; x <= 40; x++) {
      const inWin = y <= 41 || y >= 46;
      if (!inWin) continue;
      c.set(x, y, ((x + y) % 8 === 0 || (x - y + 64) % 8 === 0) ? hex('#2a2d36') : hex('#16181d'));
    }
  c.rect(6, 43, 41, 44, '#2d3039');
  // centre emblem: nested diamond
  const cx = 23.5;
  const cy = 33;
  for (let y = 12; y <= 54; y++)
    for (let x = 8; x <= 39; x++) {
      const m = Math.abs(x + 0.5 - cx - 0.5) + Math.abs(y - cy);
      if (m <= 15 && m > 13) c.set(x, y, hex('#050608'));
      else if (m <= 13 && m > 11) c.set(x, y, acc);
      else if (m <= 11 && m > 9) c.set(x, y, accHi);
      else if (m <= 9 && m > 7) c.set(x, y, hex('#050608'));
      else if (m <= 7) c.set(x, y, m <= 3 ? hex(st.trim[4]) : m <= 5 ? accHi : acc);
    }
  return c;
}

// ---- board composite ----
const START = {
  8: ['br', 'bn', 'bb', 'bq', 'bk', 'bb', 'bn', 'br'],
  7: Array(8).fill('bp'),
  2: Array(8).fill('wp'),
  1: ['wr', 'wn', 'wb', 'wq', 'wk', 'wb', 'wn', 'wr'],
};

function build(st) {
  const dir = path.join(outDir, st.id);
  fs.mkdirSync(dir, { recursive: true });
  const sprites = {};
  for (const side of ['w', 'b'])
    for (const t of PIECE_TYPES) {
      const img = buildPiece(t, side).render(palFor(st, side));
      sprites[side + t] = img;
      fs.writeFileSync(path.join(dir, side + t + '.png'), img.png());
    }
  const light = tile(GREY.light, 3);
  const dark = tile(GREY.dark, 11);
  fs.writeFileSync(path.join(dir, 'light.png'), light.png());
  fs.writeFileSync(path.join(dir, 'dark.png'), dark.png());
  const fr = frame(st);
  fs.writeFileSync(path.join(dir, 'frame.png'), fr.png());
  const card = shieldCard(st);
  const back = backCard(st);
  fs.writeFileSync(path.join(dir, 'card-shield.png'), card.png());
  fs.writeFileSync(path.join(dir, 'card-back.png'), back.png());
  // board
  const board = new Canvas(360, 360);
  board.rect(0, 0, 359, 359, '#101115');
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const isLight = (r + f) % 2 === 0;
      board.blit(isLight ? light : dark, 20 + f * CELL, 20 + r * CELL);
      const code = (START[8 - r] || [])[f];
      if (code) board.blit(sprites[code], 20 + f * CELL, 20 + r * CELL);
    }
  board.blit(fr, 0, 0);
  fs.writeFileSync(path.join(dir, 'board.png'), board.png());
  return { dir, sprites, light, dark, fr, card, back, board };
}

const b64 = (c) => 'data:image/png;base64,' + c.png().toString('base64');
const results = Object.values(STYLES).map((st) => ({ st, ...build(st) }));

function sheet(r, scale) {
  const names = { k: 'Vua', q: 'Hậu', r: 'Xe', b: 'Tượng', n: 'Mã', p: 'Tốt' };
  let h = '<div class="sheet">';
  for (const side of ['w', 'b'])
    for (const t of PIECE_TYPES)
      h += `<figure><img class="px" style="width:${CELL * scale}px" src="${b64(r.sprites[side + t])}"><figcaption>${side + t}</figcaption></figure>`;
  return h + '</div>';
}
function swatch(c, label) {
  return `<span class="sw" style="background:${c}"><i>${label}</i></span>`;
}

let html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WeirdChess · 3 mẫu phong cách (AI 3)</title>
<style>
:root{color-scheme:dark}
body{margin:0;background:${GREY.bg};color:#c9ccd6;font:15px/1.5 system-ui,sans-serif;padding:24px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:18px;margin:0 0 4px}
p.lead{max-width:760px;color:#9a9fae}
section{background:${GREY.panel};border:1px solid #262932;border-radius:10px;padding:20px;margin:24px 0}
.px{image-rendering:pixelated;display:block}
.sheet{display:flex;flex-wrap:wrap;gap:4px;margin:12px 0}
.sheet figure{margin:0;text-align:center;background:#14151a;border-radius:6px;padding:4px}
.sheet figcaption{font:11px monospace;color:#6f7482}
.row{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start;margin:12px 0}
.bar{display:flex;height:26px;border-radius:5px;overflow:hidden;max-width:520px;font:11px monospace}
.bar span{display:flex;align-items:center;padding-left:8px;color:#fff;text-shadow:0 0 3px #000}
.sw{display:inline-flex;width:56px;height:30px;border-radius:4px;margin-right:6px;align-items:flex-end;border:1px solid #0006}
.sw i{font:10px monospace;font-style:normal;padding:2px 3px;background:#000a;color:#fff}
.small{font-size:12px;color:#7b8090}
.cmp{display:flex;gap:10px;align-items:center;background:#14151a;padding:8px;border-radius:6px}
</style>
<h1>WeirdChess · 3 mẫu phong cách</h1>
<p class="lead">Cùng hình dáng cờ vua cổ điển, cùng cách đổ bóng (sáng từ trên trái, 5 tầng tông, viền tối). Chỉ khác màu nhấn (phần 10%). Tất cả ảnh là pixel thật: ô 40×40, bàn 360×360 (vừa màn hình điện thoại 360px), hiển thị ở 1× và 2×.</p>
`;
for (const r of results) {
  const st = r.st;
  html += `<section><h2>${st.name}</h2><p class="small">${st.note}</p>
<div class="bar"><span style="flex:60;background:${GREY.bg}">60% đen xám</span><span style="flex:30;background:${GREY.light};color:#111;text-shadow:none">30% xám sáng</span><span style="flex:10;background:${st.accent[0]}">10%</span></div>
<p>${swatch(GREY.bg, 'nền')}${swatch(GREY.dark, 'ô tối')}${swatch(GREY.light, 'ô sáng')}${swatch(GREY.white[3], 'quân trắng')}${swatch(GREY.black[2], 'quân đen')}${st.accent.map((a, i) => swatch(a, 'nhấn ' + (i + 1))).join('')}</p>
<div class="row">
 <div><div class="small">Bàn cờ 1× (đúng 360px điện thoại)</div><img class="px" style="width:360px" src="${b64(r.board)}"></div>
 <div><div class="small">Bàn cờ 2× (máy tính)</div><img class="px" style="width:720px;max-width:100%" src="${b64(r.board)}"></div>
</div>
<div class="small">Bộ quân ở 3× (hàng trên trắng, hàng dưới đen)</div>${sheet(r, 3)}
<div class="row">
 <div><div class="small">Quân ở đúng 40px, trên ô sáng / tối (kiểm tra dễ nhìn)</div>
  <div class="cmp">${['wk', 'wn', 'wp', 'bk', 'bn', 'bp']
    .map((k) => `<div style="position:relative;width:40px;height:40px"><img class="px" style="position:absolute" src="${b64(r.light)}"><img class="px" style="position:absolute" src="${b64(r.sprites[k])}"></div>`)
    .join('')}
   ${['wk', 'wn', 'wp', 'bk', 'bn', 'bp']
    .map((k) => `<div style="position:relative;width:40px;height:40px"><img class="px" style="position:absolute" src="${b64(r.dark)}"><img class="px" style="position:absolute" src="${b64(r.sprites[k])}"></div>`)
    .join('')}</div></div>
 <div><div class="small">Thẻ bài (Khiên) và mặt sau, 48×64 ở 2×</div><div class="cmp"><img class="px" style="width:96px" src="${b64(r.card)}"><img class="px" style="width:96px" src="${b64(r.back)}"></div></div>
</div></section>`;
}
html += `<p class="small">Quy ước tôi đề xuất: phe trắng có hạt ngọc giữa đế, phe đen có hai sừng ở hai đầu đế, nên hai phe khác nhau cả hình dáng chứ không chỉ màu. Chữ trên thẻ do giao diện vẽ chồng lên (không đưa chữ vào ảnh).</p></html>`;
fs.writeFileSync(path.join(outDir, 'index.html'), html);
console.log('ok', results.length, 'styles');
