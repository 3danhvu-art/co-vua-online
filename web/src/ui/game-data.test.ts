import { ABILITY_CODES, ABILITY_INFO, CARD_CODES, LEGACY_ABILITY_CODES } from 'shared';
import { describe, expect, it } from 'vitest';
import { ABILITY, CARD, CARD_CATEGORIES, CARD_CATEGORY_PIECE } from './game-data';

type Fs = { existsSync: (p: string) => boolean; readFileSync: (p: string) => Uint8Array };
type Path = { join: (...parts: string[]) => string; resolve: (...parts: string[]) => string };
type Zlib = { inflateSync: (data: Uint8Array) => Uint8Array };

const PNG_SIG = [137, 80, 78, 71, 13, 10, 26, 10];

function readPng(bytes: Uint8Array, inflateSync: Zlib['inflateSync'], filePath: string) {
  expect([...bytes.subarray(0, 8)], filePath).toEqual(PNG_SIG);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 8;
  let width = 0;
  let height = 0;
  const idat: Uint8Array[] = [];
  let totalIdat = 0;
  while (pos < bytes.length) {
    const len = view.getUint32(pos, false);
    const type = String.fromCharCode(...bytes.subarray(pos + 4, pos + 8));
    const data = bytes.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = view.getUint32(pos + 8, false);
      height = view.getUint32(pos + 12, false);
      expect(data[8], `${filePath} bit depth`).toBe(8);
      expect(data[9], `${filePath} RGBA color type`).toBe(6);
    } else if (type === 'IDAT') {
      idat.push(data);
      totalIdat += data.length;
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  const combined = new Uint8Array(totalIdat);
  let off = 0;
  for (const chunk of idat) {
    combined.set(chunk, off);
    off += chunk.length;
  }
  const raw = inflateSync(combined);
  const stride = width * 4;
  expect(raw.length, `${filePath} scanlines`).toBe((stride + 1) * height);
  const rgba = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    const filter = raw[rowStart];
    for (let x = 0; x < stride; x++) {
      const val = raw[rowStart + 1 + x];
      const a = x >= 4 ? rgba[y * stride + x - 4] : 0;
      const b = y > 0 ? rgba[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? rgba[(y - 1) * stride + x - 4] : 0;
      let decoded = val;
      if (filter === 1) decoded = (val + a) & 255;
      else if (filter === 2) decoded = (val + b) & 255;
      else if (filter === 3) decoded = (val + ((a + b) >> 1)) & 255;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        decoded = (val + pr) & 255;
      }
      rgba[y * stride + x] = decoded;
    }
  }
  return { width, height, rgba };
}

describe('ABILITY display data', () => {
  it('khớp 11 ability của shared', () => {
    expect(Object.keys(ABILITY).sort()).toEqual([...ABILITY_CODES].sort());
    for (const code of ABILITY_CODES) expect(ABILITY[code].name).toBe(ABILITY_INFO[code].name);
  });
  it('mỗi ability có ký hiệu riêng', () => {
    const marks = LEGACY_ABILITY_CODES.map((c) => ABILITY[c].mark);
    expect(new Set(marks).size).toBe(11);
    expect(marks).toEqual(['S', 'Br', 'J', 'B', 'P', 'Z', 'FC', 'SR', 'Q', 'F', 'BP']);
  });
});

describe('CARD display data & pixel art assets', () => {
  it('khớp 11 lá bài của shared và phân đủ 6 nhóm', () => {
    expect(Object.keys(CARD).sort()).toEqual([...CARD_CODES].sort());
    for (const code of CARD_CODES) {
      expect(CARD_CATEGORIES).toContain(CARD[code].category);
    }
    expect(CARD.reinforce.category).toBe('special');
    expect(CARD.revive.category).toBe('special');
    expect(CARD.fog.category).toBe('special');
    expect(Object.values(CARD_CATEGORY_PIECE).sort()).toEqual(['b', 'k', 'n', 'p', 'q', 'r']);
  });

  it('mọi ảnh mặt trước, mặt sau, icon chi phí và icon lá bài tồn tại đúng kích cỡ và alpha 0/255', async () => {
    const fs = (await import(/* @vite-ignore */ 'node:fs' as string)) as Fs;
    const path = (await import(/* @vite-ignore */ 'node:path' as string)) as Path;
    const { inflateSync } = (await import(/* @vite-ignore */ 'node:zlib' as string)) as Zlib;
    const publicArt = path.resolve('public', 'art');
    const checks: { file: string; w: number; h: number }[] = [
      ...CARD_CATEGORIES.map((cat) => ({ file: path.join(publicArt, 'cards', `frame-${cat}.png`), w: 100, h: 140 })),
      ...CARD_CATEGORIES.map((cat) => ({ file: path.join(publicArt, 'cards', `back-${cat}.png`), w: 150, h: 210 })),
      { file: path.join(publicArt, 'cards', 'back.png'), w: 150, h: 210 },
      { file: path.join(publicArt, 'cards', 'cost-free.png'), w: 11, h: 11 },
      { file: path.join(publicArt, 'cards', 'cost-move.png'), w: 11, h: 11 },
      ...CARD_CODES.map((code) => ({ file: path.join(publicArt, 'icons', 'cards', `${code}.png`), w: 32, h: 32 })),
    ];
    for (const { file, w, h } of checks) {
      expect(fs.existsSync(file), file).toBe(true);
      const png = readPng(fs.readFileSync(file), inflateSync, file);
      expect(png.width, `${file} width`).toBe(w);
      expect(png.height, `${file} height`).toBe(h);
      for (let i = 3; i < png.rgba.length; i += 4) {
        const a = png.rgba[i];
        expect(a === 0 || a === 255, `${file} alpha ${a}`).toBe(true);
      }
    }
  });
});
