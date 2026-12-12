// Royal Crimson skin (id: royal-crimson), owner brief 2026-12-12: royal court, crimson velvet + gold.
//   pieces  = default silhouettes with gold trim and crimson gems (white = ivory, black = onyx)
//   squares = cream marble (light), crimson velvet (dark)
//   frame   = dark mahogany rail with a gold bead chain, corner rosettes and mid-side gems
// Writes web/public/art/skins/royal-crimson/ (pieces, light, dark, frame, preview, skin.json).
// Run from the repo root: node docs/design/art/tools/gen-royal.mjs   then   node docs/design/art/tools/verify-skin.mjs royal-crimson
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';
import { circle, ellipse, rect, poly, capsule, drawLayer } from './vector.mjs';
import { PIECE_ORDER } from './shapes.mjs';
import { royalChar } from './royal-chars.mjs';
import { royalArmor } from './royal-armor.mjs';
import { royalV5 } from './royal-v5.mjs';
import { rgb, mix, plus, grain, tnoise, gridTile, disc, rail, loop, holeClear, S } from './sakura-texture-lib.mjs';

const ID = 'royal-crimson';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const dir = path.join(root, 'web', 'public', 'art', 'skins', ID);
const save = (rel, c) => {
  const f = path.join(dir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
};

// ---------------- palette ----------------
// metal = the piece's armour (ivory plate / onyx plate), cloth = crimson, fur = ermine, visor = dark slit
const T = (H, B, S_) => ({ H, B, S: S_ });
export const PAL = {
  metal: { w: T('#fffaf0', '#ebe2cf', '#c4b596'), b: T('#46424f', '#1f1c26', '#0f0d14') },
  gold: { w: T('#fff0a0', '#e0b040', '#a8741c'), b: T('#f4d878', '#d0a034', '#94661a') },
  cloth: { w: T('#f2849a', '#cc3e5c', '#982444'), b: T('#6a1834', '#44081e', '#2a0412') },
  fur: { w: T('#ffffff', '#f6f0e6', '#d6ccbc'), b: T('#6a6672', '#46424e', '#2e2a36') },
};
const OUT = { w: '#4a2030', b: '#0a070c' };
const tone = (kind, side) => ({ ...PAL[kind][side], o: OUT[side] });

// ---------------- pieces: royal armour (geometry in 0..100, drawn bottom layer first) ----------------
const BASE = [rect(17, 80, 83, 93, 5), rect(24, 73, 76, 82, 3)];
const L = (kind, add, extra = {}) => ({ kind, add, ...extra });
const rim = L('gold', [rect(24, 73, 76, 82, 3)], { outline: 1 });
const dots = (pts, r = 2.4) => pts.map(([x, y]) => circle(x, y, r));
const LAYERS = {
  // foot soldier: kettle helm with a gold brim over a visored face, gold gorget, crimson tabard on a breastplate
  p: [
    L('metal', [poly([[37, 48], [63, 48], [66, 60], [72, 75], [28, 75], [34, 60]]), ...BASE]),
    L('cloth', [poly([[45, 51], [55, 51], [57, 74], [43, 74]])], { outline: 1 }),
    L('metal', [circle(50, 34, 11)], { line: [capsule(43, 36, 57, 36, 3.4)] }),
    L('metal', [ellipse(50, 24, 12, 10)]),
    L('gold', [rect(27, 27, 73, 32, 2.5)], { outline: 1 }),
    L('gold', [rect(36, 43, 64, 49, 3)], { outline: 1 }),
    rim,
  ],
  // castle guard: battlemented tower with a crimson heater shield and gold chevron
  r: [
    L('metal', [rect(24, 12, 37, 28, 2), rect(43.5, 12, 56.5, 28, 2), rect(63, 12, 76, 28, 2), rect(24, 22, 76, 34, 3), poly([[30, 33], [70, 33], [73, 75], [27, 75]]), ...BASE]),
    L('gold', [rect(24, 26, 76, 34, 3)], { outline: 1 }),
    L('gold', [poly([[35, 38], [65, 38], [65, 54], [50, 70], [35, 54]])], { outline: 1 }),
    L('cloth', [poly([[39, 42], [61, 42], [61, 53], [50, 65], [39, 53]])], { outline: 0, line: [capsule(41, 56, 50, 47, 3.4), capsule(50, 47, 59, 56, 3.4)] }),
    rim,
  ],
  // bishop knight: pointed mitre helm, gold diagonal band where the slot was, eye slit, gold finial
  b: [
    L('metal', [poly([[37, 60], [63, 60], [70, 75], [30, 75]]), ...BASE]),
    L('metal', [circle(50, 42, 18), poly([[50, 6], [67, 34], [33, 34]])], { line: [capsule(40, 47, 60, 47, 3.6)] }),
    L('gold', [capsule(63, 17, 41, 39, 6.5)], { outline: 1 }),
    L('gold', [circle(50, 6, 5)], { outline: 1 }),
    L('gold', [rect(38, 57, 62, 65, 3)], { outline: 1 }),
    rim,
  ],
  // armoured warhorse: plate chanfron, gold eye-guard, crimson plume and caparison
  n: [
    L('metal', [poly([[50, 14], [55, 3], [62, 13], [72, 22], [79, 37], [81, 54], [78, 68], [75, 76], [29, 76], [32, 67], [41, 59], [47, 53], [42, 52], [33, 55], [23, 57], [15, 52], [14, 45], [19, 38], [29, 28], [40, 19]]), ...BASE]),
    L('cloth', [poly([[48, 54], [80, 52], [79, 68], [75, 76], [29, 76], [32, 67], [41, 59]])], { outline: 1 }),
    L('gold', [poly([[47, 53], [80, 50], [80, 55], [47, 58]])], { outline: 1 }),
    L('gold', [circle(43, 31, 5.5)], { outline: 1, line: [circle(43, 31, 2.4)] }),
    L('gold', [capsule(34, 30, 18, 46, 3.2)], { outline: 1 }),
    L('cloth', [poly([[52, 12], [58, -2], [70, 6], [62, 16]])], { outline: 1 }),
    rim,
  ],
  // queen: crowned helm with a pointed tiara, pauldrons, armoured gown with a crimson panel and gold belt
  q: [
    L('metal', [poly([[35, 40], [65, 40], [76, 76], [24, 76]]), ...BASE]),
    L('cloth', [poly([[44, 46], [56, 46], [63, 75], [37, 75]])], { outline: 1 }),
    L('gold', [rect(32, 56, 68, 62, 2)], { outline: 1 }),
    L('metal', [circle(31, 44, 9), circle(69, 44, 9)]),
    L('metal', [circle(50, 30, 11.5)], { line: [capsule(43, 31, 57, 31, 3.4)] }),
    L('gold', [poly([[31, 24], [32, 4], [41, 14], [50, -2], [59, 14], [68, 4], [69, 24]])], { outline: 1 }),
    L('cloth', [circle(50, 15, 3.4)], { outline: 0 }),
    rim,
  ],
  // king: crown with a cross over a visored helm, ermine collar, crimson royal cape flaring to the base, plate breast and gold clasp
  k: [
    L('metal', [rect(17, 80, 83, 93, 5)]),
    L('cloth', [poly([[33, 42], [67, 42], [89, 84], [11, 84]])]),
    L('metal', [poly([[44, 48], [56, 48], [63, 80], [37, 80]])]),
    L('fur', [rect(14, 77, 86, 85, 3)], { line: dots([[22, 81], [36, 81], [64, 81], [78, 81], [50, 81]], 1.8) }),
    L('fur', [ellipse(50, 45, 20, 6)], { line: dots([[38, 45], [50, 48], [62, 45]], 1.8) }),
    L('metal', [circle(50, 34, 9.5)], { line: [capsule(44, 35, 56, 35, 3.2)] }),
    L('gold', [poly([[34, 28], [35, 12], [43, 19], [50, 9], [57, 19], [65, 12], [66, 28]])], { outline: 1 }),
    L('cloth', [circle(50, 22, 3.2)], { outline: 0 }),
    L('gold', [rect(46, -3, 54, 10, 1.5), rect(41.5, 0, 58.5, 6, 1.5)], { outline: 1 }),
    L('gold', [circle(50, 53, 3.4)], { outline: 1 }),
  ],
};
export function piece(type, side) {
  const c = new Canvas(40, 40);
  for (const Ly of LAYERS[type]) drawLayer(c, { add: Ly.add, cut: Ly.cut, line: Ly.line, tones: tone(Ly.kind, side), outline: Ly.outline ?? 2 }, { m: 3 });
  return c;
}

// ---------------- squares: royal carpet ----------------
// woven ground + a diamond lattice (period 20, seamless at 40) + a rosette on the square centre.
// kind: 'light' | 'dark'; runner: the richer runner carpet laid down the d and e files (board.png only)
const CARPET = {
  light: { base: '#eadcc2', weave: 3, lat: '#d6c09c' },
  dark: { base: '#8c2242', weave: 4, lat: '#a8344f' },
  runLight: { base: '#c63c56', weave: 3 },
  runDark: { base: '#8a1a36', weave: 3 },
};
const hex6 = (col) => '#' + col.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export function carpetTile(key) {
  const k = CARPET[key];
  const base = rgb(k.base);
  const c = new Canvas(40, 40);
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      let col = plus(base, ((x + y) % 2 ? k.weave : -k.weave) + grain(x, y, 4));
      if (k.lat && ((x + y) % 20 === 0 || (((x - y) % 20) + 20) % 20 === 0)) col = rgb(k.lat);
      c.set(x, y, hex6(col));
    }
  return c;
}
export const marbleTile = () => carpetTile('light');
export const velvetTile = () => carpetTile('dark');
// the whole board: carpet squares, and a runner carpet down the d and e files (from the black king and queen
// to the white ones): plain woven squares, gold braid edges, inner gold borders, and one continuous chain of
// diamonds down its centre (crimson over the light squares, gold over the dark ones), fringed ends.
// Symmetric under a 180 degree turn, so it works from both sides of the board.
export function carpetBoard() {
  const c = new Canvas(320, 320);
  const T = { light: carpetTile('light'), dark: carpetTile('dark'), runLight: carpetTile('runLight'), runDark: carpetTile('runDark') };
  const lightAt = (x, y) => (Math.floor(x / 40) + Math.floor(y / 40)) % 2 === 0;
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const light = (r + f) % 2 === 0;
      const run = f === 3 || f === 4;
      c.blit(T[run ? (light ? 'runLight' : 'runDark') : light ? 'light' : 'dark'], f * 40, r * 40);
    }
  // ---- red-carpet runner after the owner's reference: gold scroll borders on both long sides, gold flourish at both ends
  const G = { H: '#fff0a0', B: '#e0b040', S: '#a8741c' }, INK = '#3a0814', SH = '#4a0a1c';
  const dab = (x, y, r) => { disc(c, x + 0.8, y + 0.9, r + 0.8, SH); disc(c, x, y, r + 0.8, INK); };
  const lit = (x, y, r) => { disc(c, x, y, r, G.S); disc(c, x - 0.3, y - 0.3, r - 0.45, G.B); if (r > 1) disc(c, x - 0.6, y - 0.6, Math.max(0.4, r * 0.3), G.H); };
  const stroke = (pts, r) => { for (const [x, y] of pts) dab(x, y, r); for (const [x, y] of pts) lit(x, y, r); };
  // ogee lattice and medallions inside the runner, one lantern and one medallion per square, lines meeting the
  // neighbours' lines at the square edges so the pattern flows from square to square (owner reference)
  const GOLD = '#dcae44', GHI = '#f6d77a', GSH = '#5a0c22';
  const gpts = [];
  const gset = (x, y, hi) => { if (x >= 126 && x <= 193 && y >= 3 && y <= 316) gpts.push([x, y, hi]); };
  for (let r = 0; r < 8; r++)
    for (const f of [3, 4]) {
      const X = f * 40, Y = r * 40;
      // lantern: two ogee curves from the top centre to the bottom centre, touching the side edges at mid-height
      for (let v = 0; v <= 40; v += 0.15) {
        const t = v <= 20 ? v / 20 : (40 - v) / 20;
        let g = (1 - Math.cos(Math.PI * t)) / 2;
        g = g + 0.14 * Math.sin(2 * Math.PI * g);
        const w = 19.5 * g;
        gset(Math.round(X + 19.5 - w), Math.round(Y + v), v < 20);
        gset(Math.round(X + 19.5 + w), Math.round(Y + v), false);
      }
      // little hooks where four lanterns meet (top and bottom points)
      for (const vy of [0, 40]) { gset(X + 18, Y + vy, true); gset(X + 21, Y + vy, false); }
      // medallion: four rings (quatrefoil), a centre dot, four spikes, four diagonal dots
      const cx = X + 19.5, cy = Y + 19.5;
      for (let yy = -9; yy <= 9; yy++)
        for (let xx = -9; xx <= 9; xx++) {
          const px = Math.round(cx + xx), py = Math.round(cy + yy);
          const ring = [[4.5, 0], [-4.5, 0], [0, 4.5], [0, -4.5]].some(([ox, oy]) => { const d = Math.hypot(xx - ox, yy - oy); return d >= 2.4 && d <= 3.3; }) && Math.hypot(xx, yy) >= 2.2;
          if (ring) gset(px, py, xx + yy < 0);
        }
      gset(Math.round(cx), Math.round(cy), true);
      for (let k = 9; k <= 12; k++) { gset(Math.round(cx), Math.round(cy - k), true); gset(Math.round(cx), Math.round(cy + k), false); gset(Math.round(cx - k), Math.round(cy), true); gset(Math.round(cx + k), Math.round(cy), false); }
      for (const [ox, oy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) gset(Math.round(cx + ox), Math.round(cy + oy), ox + oy < 0);
    }
  // shadows first, then the gold, so a shadow never eats a neighbouring gold pixel
  for (const [x, y] of gpts) if (x + 1 <= 193 && y + 1 <= 316) c.set(x + 1, y + 1, GSH);
  for (const [x, y, hi] of gpts) c.set(x, y, hi ? GHI : GOLD);
  // slim border on each long side: a gold line, a dark line and a row of gold dots
  for (let y = 0; y < 320; y++) {
    for (const [x0, dir] of [[120, 1], [199, -1]]) {
      c.set(x0, y, '#4a0a1c');
      c.set(x0 + dir, y, y % 2 ? GOLD : GHI);
      c.set(x0 + 2 * dir, y, '#6e1430');
      c.set(x0 + 3 * dir, y, '#6e1430');
      if (y % 5 === 2) c.set(x0 + 3 * dir, y, GOLD);
      c.set(x0 + 4 * dir, y, '#4a0a1c');
      c.set(x0 + 5 * dir, y, y % 2 ? GOLD : GHI);
    }
  }
  // end flourishes (bottom, then the same turned 180 degrees at the top): central fleur, scrolling arms, curls
  const flourish = (Tf0) => {
    const cxm = 159.5, base = 313, KX = 1.05, KY = 1.5;
    const Tf = (x, y) => Tf0(cxm + (x - cxm) * KX, base + (y - base) * KY);
    const P = (pts) => pts.map(([x, y]) => Tf(x, y));
    // acanthus scrolls: from the fleur foot a low arm sweeps outward and rolls up into a spiral,
    // a second smaller spiral near the border, and a fleur-de-lis side petal curling outward
    const spiral = (cx, cy, r0, turns, sgn, dir) => {
      const pts = [];
      for (let a = 0; a <= turns * Math.PI * 2; a += 0.08) {
        const r = r0 * (1 - a / (turns * Math.PI * 2 + 0.6));
        pts.push([cx + sgn * r * Math.cos(dir * a + Math.PI / 2), cy + r * Math.sin(dir * a + Math.PI / 2)]);
      }
      return pts;
    };
    for (const sgn of [-1, 1]) {
      const arm = [];
      for (let u = 0; u <= 12; u += 0.25) arm.push([cxm + sgn * (2 + u), base - 1 - 0.08 * u * u]);
      stroke(P(arm), 1.25);
      stroke(P(spiral(cxm + sgn * 15, base - 7, 6, 0.9, sgn, -1)), 1.15);
      const arm2 = [];
      for (let u = 0; u <= 8; u += 0.25) arm2.push([cxm + sgn * (19 + u), base - 1 - 0.1 * u]);
      stroke(P(arm2), 0.9);
      stroke(P(spiral(cxm + sgn * 28, base - 4, 3.6, 0.85, sgn, -1)), 0.85);
      // small leaves on the arm
      for (const [du, dv] of [[8, -4], [10, -6.5]]) { const [x, y] = Tf(cxm + sgn * du, base + dv); dab(x, y, 0.9); lit(x, y, 0.9); }
      // fleur-de-lis side petal
      const leaf = [];
      for (let t = 0; t <= 1; t += 0.03) leaf.push([cxm + sgn * (2 + 8 * Math.sin(t * Math.PI * 0.8) - (t > 0.8 ? (t - 0.8) * 10 : 0)), base - 4 - 14 * t]);
      stroke(P(leaf), 1.05);
    }
    // central fleur petal: a teardrop, widest low, pointed at the top, and a gem-like knot at its foot
    const pr = (t) => 0.6 + 2.4 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)), 0.8) * (1 - t * 0.6);
    for (let t = 0; t <= 1; t += 0.03) { const [x, y] = Tf(cxm, base - 3 - 17 * t); dab(x, y, pr(t)); }
    for (let t = 0; t <= 1; t += 0.03) { const [x, y] = Tf(cxm, base - 3 - 17 * t); lit(x, y, pr(t)); }
    { const [x, y] = Tf(cxm, base - 3); dab(x, y, 2); disc(c, x, y, 1.6, '#801a36'); disc(c, x - 0.4, y - 0.4, 1, '#c03050'); }
    // a straight gold bar across the end
    stroke(Array.from({ length: 130 }, (_, i) => Tf0(134 + i * 0.4, base + 4)), 0.8);
  };
  flourish((x, y) => [x, y]);
  flourish((x, y) => [319 - x, 319 - y]);
  return c;
}

// ---------------- frame: mahogany rail, gold beads, rosettes, gems ----------------
const FRAME = { edge: '#1c0810', bevel: '#d8a838', wood: '#4c1622', grain: '#3c0e1a', inner: '#8a6a24', lip: '#2a0a12' };
const goldTones = { H: '#fff0a0', B: '#e0b040', S: '#a8741c' };
function bead(c, x, y, r) {
  disc(c, x + 1.3, y + 1.6, r + 1, '#1e0812');
  disc(c, x, y, r + 1, '#2a0c14');
  disc(c, x, y, r, goldTones.S);
  disc(c, x - 0.4, y - 0.4, r - 0.7, goldTones.B);
  disc(c, x - 0.9, y - 1, Math.max(0.6, r * 0.35), goldTones.H);
}
function gem(c, x, y, rs, rg) {
  bead(c, x, y, rs);
  disc(c, x, y, rg, '#801a36');
  disc(c, x - 0.3, y - 0.3, rg - 0.8, '#b02a4c');
  c.set(Math.round(x - 1), Math.round(y - 1), '#e0607e');
}
export function royalFrame() {
  // ornate frame (owner: richer and bolder; top-left and bottom-right heavily ornamented, the other two light)
  const c = rail({ ...FRAME, wood: '#3e101c', grain: '#320c16', inner: '#d8a838', lip: '#22080e' });
  const G = goldTones;
  const INK = '#22080e', SH = '#14040a';
  // a raised gold stroke point: shadow, ink, shade, base, highlight
  const dab = (x, y, r) => {
    disc(c, x + 1.2, y + 1.3, r + 1, SH);
    disc(c, x, y, r + 1, INK);
  };
  const lit = (x, y, r) => {
    disc(c, x, y, r, G.S);
    disc(c, x - 0.35, y - 0.35, r - 0.5, G.B);
    if (r > 1.2) disc(c, x - 0.7, y - 0.8, Math.max(0.5, r * 0.3), G.H);
  };
  const stroke = (pts, r) => { for (const [x, y] of pts) dab(x, y, r); for (const [x, y] of pts) lit(x, y, r); };
  const gemAt = (x, y, r) => {
    dab(x, y, r + 1.4); lit(x, y, r + 1.4);
    disc(c, x, y, r, '#801a36'); disc(c, x - 0.3, y - 0.3, r - 0.7, '#c03050');
    c.set(Math.round(x - r / 2), Math.round(y - r / 2), '#f2849a');
  };
  const diamond = (x, y, k) => {
    for (let dy = -k - 2; dy <= k + 2; dy++) for (let dx = -k - 2; dx <= k + 2; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d <= k + 1) c.set(x + dx + 1, y + dy + 1, SH);
    }
    for (let dy = -k - 1; dy <= k + 1; dy++) for (let dx = -k - 1; dx <= k + 1; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d === k + 1) c.set(x + dx, y + dy, INK);
      else if (d <= k) c.set(x + dx, y + dy, d <= 1 ? '#c03050' : dx + dy < 0 ? G.H : dx + dy > 0 ? G.S : G.B);
    }
  };
  // ---- straight runs: gold rod along the rail centre, lozenges on each square centre ----
  const N = S - 1;
  const ornate = (x, y) => (x < 124 && y < 124) || (x > N - 124 && y > N - 124);
  const rod = [];
  for (let t = 20; t <= N - 20; t += 0.5) rod.push([t, 10], [t, N - 10], [10, t], [N - 10, t]);
  stroke(rod.filter(([x, y]) => !ornate(x, y)), 1.3);
  for (let i = 0; i < 8; i++) {
    const m = 40 + i * 40;
    for (const [x, y] of [[m, 10], [m, N - 10], [10, m], [N - 10, m]]) if (!ornate(x, y)) diamond(x, y, 4);
  }
  // ---- light corners (top-right, bottom-left): a single gem stud ----
  for (const [x, y] of [[N - 10, 10], [10, N - 10]]) gemAt(x, y, 3.2);
  // ---- heavy corners: crest with lobes and spikes, scrolling vines with curls, gems and a spear tip ----
  const heavy = (T) => {
    const P = (pts) => pts.map(([x, y]) => T(x, y));
    // vines along both edges, in corner-local coordinates (u along the edge, v across the rail)
    for (const along of [(u, v) => [u, v], (u, v) => [v, u]]) {
      const vine = [];
      for (let u = 18; u <= 112; u += 0.4) vine.push(along(u, 10 + 4 * Math.sin(((u - 18) / 16) * Math.PI)));
      stroke(P(vine), 1.5);
      // curls at every crest, alternating sides
      for (let k = 0; k < 6; k++) {
        const u = 26 + k * 16, side = k % 2 ? 1 : -1;
        const curl = [];
        for (let a = 0; a < Math.PI * 1.6; a += 0.12) curl.push(along(u + 3 * Math.cos(a), 10 + side * 4.5 + 2.6 * Math.sin(a) * side));
        stroke(P(curl), 0.9);
      }
      for (const u of [42, 74]) { const [x, y] = T(...along(u, 10)); gemAt(x, y, 2.4); }
      // spear tip at the end of the arm
      const tip = [];
      for (let u = 112; u <= 122; u += 0.4) tip.push(along(u, 10 + (u - 112) * 0) );
      stroke(P(tip), 1.8);
      for (const [du, dv] of [[0, -3], [0, 3]]) { const [x, y] = T(...along(116 + du, 10 + dv)); dab(x, y, 1.6); lit(x, y, 1.6); }
      const [ex, ey] = T(...along(124, 10)); dab(ex, ey, 1.2); lit(ex, ey, 1.2);
    }
    // crest on the corner: a bevelled gold plate filling the corner square, four lobes, diagonal spikes, a big gem
    for (let v = 0; v <= 20; v++) for (let u = 0; u <= 20; u++) {
      const [x, y] = T(u, v);
      const edge = u === 0 || v === 0 || u === 20 || v === 20;
      const hiE = u <= 2 || v <= 2, loE = u >= 18 || v >= 18;
      c.set(x, y, edge ? INK : hiE ? G.H : loE ? G.S : (u + v) % 6 === 0 ? G.S : G.B);
    }
    for (const [u, v] of [[3, 3], [17, 3], [3, 17], [17, 17]]) { const [x, y] = T(u, v); c.set(x, y, INK); }
    // leaves along the vines
    for (const along of [(u, v) => [u, v], (u, v) => [v, u]]) for (const u of [34, 58, 90]) {
      for (let k = 0; k < 5; k++) { const [x, y] = T(...along(u + k, 10 - 1.5 + k * 0.7)); dab(x, y, 1.1 - k * 0.12); }
      for (let k = 0; k < 5; k++) { const [x, y] = T(...along(u + k, 10 - 1.5 + k * 0.7)); lit(x, y, 1.1 - k * 0.12); }
    }
    for (const [du, dv] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) { const [x, y] = T(10 + du, 10 + dv); dab(x, y, 3.6); }
    for (const [du, dv] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) { const [x, y] = T(10 + du, 10 + dv); lit(x, y, 3.6); }
    for (const k of [1, 2, 3]) { const [x, y] = T(10 + 5 + k * 1.6, 10 + 5 + k * 1.6); dab(x, y, 1.4 - k * 0.2); lit(x, y, 1.4 - k * 0.2); }
    const [cx, cy] = T(10, 10); gemAt(cx, cy, 4);
  };
  heavy((x, y) => [x, y]);
  heavy((x, y) => [N - x, N - y]);
  for (let y = 20; y < S - 20; y++) for (let x = 20; x < S - 20; x++) c.set(x, y, [0, 0, 0, 0]);
  return c;
}

// ---------------- write ----------------
const pieces = {};
for (const side of ['w', 'b']) for (const t of PIECE_ORDER) pieces[side + t] = royalV5(t, side);
for (const [k, c] of Object.entries(pieces)) save(`pieces/${k}.png`, c);
const light = marbleTile();
const dark = velvetTile();
const frame = royalFrame();
if (!holeClear(frame)) throw new Error('frame hole is not transparent');
save('light.png', light);
save('dark.png', dark);
save('frame.png', frame);
const boardImg = carpetBoard();
save('board.png', boardImg);

const preview = new Canvas(180, 180);
// shop preview: the top-left 4x4 of the carpet board (includes the runner on the d file)
for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) preview.set(20 + x, 20 + y, boardImg.get(x, y));
for (const [k, f, r] of [['bk', 0, 0], ['bq', 1, 1], ['wn', 2, 1], ['wp', 1, 2], ['wk', 3, 3]]) preview.blit(pieces[k], 20 + f * 40, 20 + r * 40);
for (let y = 0; y < 180; y++) for (let x = 0; x < 180; x++) if (frame.get(x, y)[3] > 0) preview.set(x, y, frame.get(x, y));
save('preview.png', preview);

const avg = (c) => {
  const s = [0, 0, 0];
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) c.get(x, y).slice(0, 3).forEach((v, i) => (s[i] += v));
  return '#' + s.map((v) => Math.round(v / (c.w * c.h)).toString(16).padStart(2, '0')).join('');
};
const manifest = {
  id: ID,
  rarity: 'rare',
  baseTheme: 'dark',
  pieces: true,
  tiles: true,
  board: {
    '--sq-light': avg(light),
    '--sq-dark': avg(dark),
    '--sq-sel': '#e0b040',
    '--last-light': '#f4dc8a',
    '--last-dark': '#c8902a',
    '--board-frame': `url('/art/skins/${ID}/frame.png')`,
  },
  boardImage: 'board.png',
  boardImageTokens: {
    '--sq-light': 'transparent',
    '--sq-dark': 'transparent',
    '--sq-sel': 'rgba(224, 176, 64, 0.55)',
    '--last-light': 'rgba(244, 220, 138, 0.5)',
    '--last-dark': 'rgba(200, 144, 42, 0.5)',
    '--target-dot': 'rgba(40, 10, 20, 0.45)',
  },
  fx: [],
  preview: 'preview.png',
};
fs.writeFileSync(path.join(dir, 'skin.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('wrote', dir);
