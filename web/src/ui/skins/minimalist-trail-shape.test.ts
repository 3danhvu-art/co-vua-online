import { describe, expect, it } from 'vitest';
import {
  disclosedTrail, type Kind, quietTrail, SHUTTER_SAMPLES, tileCenter, trailClearOfFog, trailExposure, trailPoint, V5, V5_WEIGHTS,
} from './minimalist-trail-shape';

const asKeys = Object.keys(V5) as Kind[];

describe('Minimalist V5 geometry', () => {
  it('uses the approved shutter and exact per-kind travel, decay and length caps', () => {
    expect(V5).toEqual({ p: [160,120,.88], n: [200,140,2.10], b: [180,140,2.28], r: [220,160,2.52], q: [220,160,2.49], k: [160,125,.94] });
    expect(V5_WEIGHTS.length).toBe(SHUTTER_SAMPLES);
    expect(SHUTTER_SAMPLES).toBe(68);
    expect(V5_WEIGHTS.reduce((a, b) => a + b)).toBeCloseTo(1, 10);
    expect(V5_WEIGHTS[0]).toBeGreaterThan(V5_WEIGHTS.at(-1)!);
  });

  for (const kind of asKeys) {
    it(`shows a contiguous wake on the travelled path of ${kind}, then completely retracts`, () => {
      const [travel, decay, cap] = V5[kind];
      const from = tileCenter('h2', 'w'), to = tileCenter('b2', 'w');
      expect(trailExposure(kind, from, to, 0).head).toEqual(from);
      const flight = trailExposure(kind, from, to, travel - 20);
      expect(flight.opacity).toBeGreaterThan(.8);
      expect(flight.head.x).toBeGreaterThan(to.x);
      const landed = trailExposure(kind, from, to, travel);
      expect(landed.head).toEqual(to);
      expect(landed.stretch).toBeCloseTo(cap, 3);
      const settling = trailExposure(kind, from, to, travel + decay / 2);
      expect(settling.head).toEqual(to);
      expect(settling.stretch).toBeLessThan(landed.stretch);
      expect(settling.opacity).toBeLessThan(landed.opacity);
      expect(trailExposure(kind, from, to, travel + decay)).toMatchObject({ head: to, opacity: 0 });
      const adjacent = trailExposure(kind, from, tileCenter('g2', 'w'), travel);
      expect(adjacent.oldest).toBeGreaterThanOrEqual(0);
      expect(adjacent.stretch).toBeLessThanOrEqual(1);
    });
  }

  it('orients real algebraic squares correctly and keeps a single shallow Knight lift', () => {
    expect(tileCenter('c2', 'w')).toEqual({ x: 2.5, y: 6.5 });
    expect(tileCenter('c2', 'b')).toEqual({ x: 5.5, y: 1.5 });
    const from = tileCenter('b1', 'b'), to = tileCenter('c3', 'b');
    const mid = trailPoint('n', from, to, .5);
    expect(mid.x).toBeCloseTo((from.x + to.x) / 2);
    expect(mid.y).toBeCloseTo((from.y + to.y) / 2 - .18);
  });
});

describe('Minimalist V5 visibility and routing', () => {
  it('uses only an unchanged public identity and never invents a source/destination', () => {
    expect(disclosedTrail('wp', 'wp')).toBe('wp');
    expect(disclosedTrail('wq', 'wp')).toBeUndefined();
    expect(disclosedTrail(undefined, 'wq')).toBeUndefined();
    expect(disclosedTrail('bp', undefined)).toBeUndefined();
    expect(trailClearOfFog('a1', 'g1', 'wr', { d1: 'thick' })).toBe(false);
    expect(trailClearOfFog('b1', 'c3', 'wn', { c3: 'thick' })).toBe(false);
    expect(trailClearOfFog('a1', 'g1', 'wr', { d7: 'thick', d1: 'thin' })).toBe(true);
  });

  it('rejects ineligible or malformed cues, and keeps an instant hand drop distinct', () => {
    const cue = { id: 'm1', from: 'e2', to: 'e4', sprite: 'wp', handDrop: true } as const;
    expect(quietTrail(cue, false)).toBeUndefined();
    expect(quietTrail({ ...cue, to: 'e2' }, true)).toBeUndefined();
    expect(quietTrail({ ...cue, to: 'x1' }, true)).toBeUndefined();
    expect(quietTrail(cue, true)).toEqual(cue);
  });
});
