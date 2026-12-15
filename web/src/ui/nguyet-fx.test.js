import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { boardFx } from './board-fx';
import { nguyetCue, nguyetDuration, nguyetIdleOffset } from './nguyet-fx';
import { NGUYET_NHAT } from './skin';

describe('approved Nguyệt Nhật timeline and actor routing', () => {
  const context = { token: 4, from: 'a7', to: 'b8' };
  it('prefers the pawn and actual chosen piece over the captured piece', () => {
    expect(nguyetCue({ ...context, source: 'wz', destination: 'wb', capture: true, promote: true }))
      .toEqual({ ...context, type: 'promote', travelMs: 180, sprite: 'wp', target: 'wb' });
    expect(nguyetCue({ ...context, source: 'bp', destination: 'bn', capture: false, promote: true }))
      .toEqual({ ...context, type: 'promote', travelMs: 180, sprite: 'bp', target: 'bn' });
    expect(nguyetCue({ ...context, source: 'wp', destination: 'bk', capture: true, promote: true })).toBeUndefined();
    expect(nguyetCue({ ...context, source: 'wp', destination: 'wk', capture: false, promote: true })).toBeUndefined();
  });
  it('routes a capture by the source piece independent of presentation or victim', () => {
    expect(nguyetCue({ ...context, from: 'e5', to: 'd6', source: 'wz', destination: 'wp', capture: true }))
      .toMatchObject({ type: 'capture', sprite: 'wp', to: 'd6' });
    expect(nguyetCue({ ...context, source: 'br', destination: 'br', capture: false })).toMatchObject({ type: 'move', sprite: 'br' });
  });
  it('keeps the full 28-cell art after the 180ms travel and preserves real-square idle staggering', () => {
    expect([nguyetDuration('move'), nguyetDuration('capture'), nguyetDuration('promote')]).toEqual([1020, 1300, 1300]);
    expect(nguyetDuration('promote', 0)).toBe(1120);
    expect(nguyetIdleOffset('a8', 'wk')).toBe(0);
    expect(nguyetIdleOffset('a8', 'bk')).toBe(28);
    expect(nguyetIdleOffset('c8', 'wb')).toBe(88);
    expect(nguyetIdleOffset('a1', 'wk')).toBe(69);
  });
  it('gives one promotion cue to this skin and retains unrelated result cues', () => {
    expect(boardFx({ own: NGUYET_NHAT, landed: { to: 'e8', side: 'w', capture: true, promote: true },
      result: { square: 'e1', outcome: 'win' } })).toEqual({
      e8: [{ name: 'promote', side: 'w', skin: NGUYET_NHAT }],
      e1: [{ name: 'result-win', skin: NGUYET_NHAT }],
    });
  });
});

describe('approved Nguyệt Nhật production payload', () => {
  const base = new URL('../../public/art/skins/sun-moon-goddess/fx/approved/', import.meta.url);
  const events = JSON.parse(readFileSync(fileURLToPath(new URL('approved-vfx.json', base)), 'utf8')).events;
  const all = ['w', 'b'].flatMap(side => [...'pnbrqk'].map(kind => side + kind));
  const specs = [
    { type: 'move', stem: 'quiet', keys: all, layers: ['origin', 'rider', 'arrival'], frames: 21, cols: 21, rows: 1 },
    { type: 'capture', stem: 'capture', keys: all, layers: ['under', 'over'], frames: 28, cols: 28, rows: 1 },
    { type: 'idle', stem: 'idle', keys: all, layers: ['sheet'], frames: 120, cols: 20, rows: 6 },
    { type: 'queen', stem: 'promote', keys: ['wq', 'bq'], layers: ['under', 'body', 'over'], frames: 28, cols: 7, rows: 4 },
    { type: 'underpromotion', stem: 'promote', keys: ['wb', 'wn', 'wr', 'bb', 'bn', 'br'], layers: ['under', 'body', 'over'], frames: 28, cols: 7, rows: 4 },
  ];
  for (const spec of specs) it(`matches manifest hashes and sprite dimensions for ${spec.type}`, () => {
    const entry = events[spec.type];
    expect([entry.frames, entry.frameMs, entry.sheetColumns, entry.sheetRows]).toEqual([spec.frames, 40, spec.cols, spec.rows]);
    expect(Object.keys(entry.variants).sort()).toEqual(spec.keys.slice().sort());
    for (const code of spec.keys) {
      const v = entry.variants[code];
      expect(Object.keys(v).sort()).toEqual(spec.layers.slice().sort());
      for (const layer of spec.layers) {
        expect(v[layer].file).toBe(`${spec.stem}-${code}-${layer}.png`);
        const data = readFileSync(fileURLToPath(new URL(v[layer].file, base)));
        expect(data.toString('ascii', 12, 16)).toBe('IHDR');
        expect([data.readUInt32BE(16), data.readUInt32BE(20), data[25]]).toEqual([spec.cols * 40, spec.rows * 40, 6]);
        expect(createHash('sha256').update(data).digest('hex')).toBe(v[layer].sha256);
      }
    }
  });
});
