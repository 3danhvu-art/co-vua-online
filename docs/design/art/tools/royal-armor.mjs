// Royal Crimson pieces, round 4 (owner: keep the default piece structure; dress it in armour like pixel games do;
// the head becomes a helm, the legs stay the default piece). Layout follows the owner's cuirass reference:
// stacked pauldrons, a chest plate with a highlight streak, segmented faulds, a gorget.
// Layers: default lower body (base + collar) -> cape (king) -> cuirass plates -> helm with the piece's sign.
import { Canvas } from './pixel.mjs';
import { circle, rect, poly, capsule, drawLayer } from './vector.mjs';
import { PIECES } from './shapes.mjs';

const T = (H, B, S, o) => ({ H, B, S, o });
const SIDE = {
  w: {
    body: T('#fffaf0', '#ebe2cf', '#c4b596', '#3a2a30'),
    steel: { o: '#3a2a30', S: '#8e8c9c', B: '#c4c4d0', H: '#e6e6f0', X: '#ffffff' },
    gold: T('#fff0a0', '#e0b040', '#a8741c', '#3a2a30'),
    red: T('#f2849a', '#cc3e5c', '#982444', '#3a2a30'),
    fur: T('#ffffff', '#f4eee4', '#d4cabc', '#3a2a30'),
  },
  b: {
    body: T('#46424f', '#1f1c26', '#0f0d14', '#08060a'),
    steel: { o: '#08060a', S: '#1c1a22', B: '#34323e', H: '#54525e', X: '#76748a' },
    gold: T('#f4d878', '#d0a034', '#94661a', '#08060a'),
    red: T('#9a2c4c', '#68142e', '#420a1c', '#08060a'),
    fur: T('#6a6672', '#46424e', '#2e2a36', '#08060a'),
  },
};
const M = 3; // drawLayer margin, so 0..100 maps to 3..37

// one armour plate, reference style: 1px outline, lit top and left edge, shaded right and bottom edge
function plate(c, x0, y0, x1, y1, t, { chamfer = 0, streak = null, gold = null } = {}) {
  const inside = (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    const cy = y1 - y; // chamfer the bottom corners
    if (cy < chamfer && (x - x0 < chamfer - cy || x1 - x < chamfer - cy)) return false;
    return true;
  };
  for (let y = y0 - 1; y <= y1 + 1; y++)
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      if (inside(x, y)) {
        let col = t.B;
        if (y === y0 || x === x0 || !inside(x - 1, y)) col = t.H;
        if (x === x1 || y === y1 || !inside(x + 1, y) || !inside(x, y + 1)) col = t.S;
        if (streak && x >= streak[0] && x <= streak[1] && y > y0 && y < y1) col = t.X;
        if (gold && y === y0) col = gold.B;
        c.set(x, y, col);
      } else if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) c.set(x, y, t.o);
    }
}
function goldBand(c, x0, y, x1, P) {
  plate(c, x0, y, x1, y + 1, { o: P.gold.o, H: P.gold.H, B: P.gold.B, S: P.gold.S, X: P.gold.H });
}

// cuirass centred on x 19.5; g = gorget row, cw = chest half-width
function cuirass(c, P, { g = 15, cw = 6, faulds = 2, pauldron = true } = {}) {
  const L = 20 - cw, R = 19 + cw;
  const st = P.steel;
  plate(c, L, g + 2, R, g + 9, st, { streak: [L + 3, L + 4] });
  // gold trim down the centre and a crimson gem
  for (let y = g + 3; y <= g + 8; y++) { c.set(19, y, P.gold.B); c.set(20, y, P.gold.S); }
  c.set(19, g + 5, P.red.B); c.set(20, g + 5, P.red.S); c.set(19, g + 4, P.red.H);
  // faulds: overlapping waist plates
  if (faulds >= 1) plate(c, L - 1, g + 10, R + 1, g + 11, st, { gold: P.gold });
  if (faulds >= 2) plate(c, L, g + 12, R, g + 13, st, { chamfer: 1 });
  if (pauldron) {
    // left (lit) and right pauldrons: three stacked plates each, top plate edged in gold
    plate(c, L - 6, g + 1, L + 1, g + 3, st, { gold: P.gold });
    plate(c, L - 7, g + 4, L, g + 6, st);
    plate(c, L - 6, g + 7, L - 1, g + 8, st);
    plate(c, R - 1, g + 1, R + 6, g + 3, st, { gold: P.gold });
    plate(c, R, g + 4, R + 7, g + 6, st);
    plate(c, R + 1, g + 7, R + 6, g + 8, st);
  }
  goldBand(c, 15, g, 24, P);
}

const layer = (c, add, tones, extra = {}) => drawLayer(c, { add, tones, outline: 2, ...extra }, { m: M });
const steelT = (P) => ({ H: P.steel.H, B: P.steel.B, S: P.steel.S, o: P.steel.o });
const BASE = PIECES.p.add.slice(-2);

// the default piece below the waist: its own lower body, collar and base (everything above v=62 is cut away)
function lowerBody(c, type, P) {
  layer(c, PIECES[type].add, P.body, { cut: [...(PIECES[type].cut || []), rect(-10, -10, 110, 62)] });
}
const visor = (y, w = 9) => capsule(50 - w, y, 50 + w, y, 3.4);

const HELM = {
  p: (c, P) => {
    layer(c, [circle(50, 34, 13), rect(37, 34, 63, 44, 2)], steelT(P), { line: [visor(36, 8)] });
    layer(c, [rect(47, 17, 53, 26, 1.5)], P.gold, { outline: 1 });
  },
  r: (c, P) => {
    layer(c, [rect(26, 9, 37, 24, 1.5), rect(45, 9, 55, 24, 1.5), rect(63, 9, 74, 24, 1.5), rect(32, 22, 68, 43, 3)], steelT(P), { line: [visor(33, 11), capsule(50, 36, 50, 42, 2.6)] });
    layer(c, [rect(26, 21, 74, 27, 2)], P.gold, { outline: 1 });
  },
  b: (c, P) => {
    layer(c, [circle(50, 30, 15), poly([[50, 3], [64, 26], [36, 26]]), rect(36, 30, 64, 43, 3)], steelT(P), { line: [visor(36, 8)] });
    layer(c, [capsule(60, 12, 46, 28, 6)], P.red, { outline: 1 });
    layer(c, [circle(50, 4, 4.5)], P.gold, { outline: 1 });
  },
  q: (c, P) => {
    layer(c, [circle(50, 32, 13), rect(37, 32, 63, 43, 2)], steelT(P), { line: [visor(34, 8)] });
    layer(c, [poly([[31, 26], [27, 12], [39, 19], [50, 8], [61, 19], [73, 12], [69, 26]]), circle(27, 11, 4.5), circle(39, 7, 4.5), circle(50, 4, 4.5), circle(61, 7, 4.5), circle(73, 11, 4.5)], P.gold, { outline: 1 });
    layer(c, [circle(50, 19, 3)], P.red, { outline: 0 });
  },
  k: (c, P) => {
    layer(c, [circle(50, 34, 13), rect(37, 34, 63, 44, 2)], steelT(P), { line: [visor(36, 8)] });
    layer(c, [poly([[34, 28], [34, 18], [40, 22], [45, 16], [50, 20], [55, 16], [60, 22], [66, 18], [66, 28]])], P.gold, { outline: 1 });
    layer(c, [rect(45.5, -2, 54.5, 17, 1.5), rect(39, 3, 61, 10, 1.5)], P.gold, { outline: 1 });
    layer(c, [circle(50, 23, 2.8)], P.red, { outline: 0 });
  },
};

export function royalArmor(type, side) {
  const P = SIDE[side];
  const c = new Canvas(40, 40);
  if (type === 'n') {
    // warhorse: the default knight head in plate barding, gold chanfron and eye-guard, crimson plume, barding on the neck
    lowerBody(c, 'n', P);
    layer(c, [PIECES.n.add[0]], steelT(P), { cut: [rect(-10, 62, 110, 110)] });
    layer(c, [capsule(43, 18, 19, 45, 5)], P.gold, { outline: 1 });
    layer(c, [circle(43, 31, 5.5)], P.gold, { outline: 1, line: [circle(43, 31, 2.4)] });
    layer(c, [poly([[51, 12], [56, -3], [69, 4], [61, 15]])], P.red, { outline: 1 });
    plate(c, 17, 21, 29, 22, P.steel, { gold: P.gold });
    plate(c, 16, 24, 30, 25, P.steel);
    plate(c, 15, 27, 30, 28, P.steel, { chamfer: 1 });
    return c;
  }
  lowerBody(c, type, P);
  if (type === 'k') {
    // royal cape over the shoulders, open in front with ermine edges, falling onto the base plinth
    layer(c, [poly([[18, 40], [82, 40], [96, 85], [4, 85]])], P.red, { cut: [poly([[43, 60], [57, 60], [66, 85], [34, 85]])] });
    layer(c, [poly([[40, 60], [44, 60], [36, 85], [31, 85]]), poly([[56, 60], [60, 60], [69, 85], [64, 85]])], P.fur, { outline: 1, line: [circle(37, 74, 1.6), circle(63, 74, 1.6)] });
    layer(c, [rect(17, 82, 83, 93, 5)], P.body);
  }
  const conf = { p: { g: 16, cw: 5, faulds: 1 }, r: { g: 15, cw: 6 }, b: { g: 15, cw: 5 }, q: { g: 15, cw: 6 }, k: { g: 15, cw: 6 } }[type];
  cuirass(c, P, conf);
  HELM[type](c, P);
  return c;
}
