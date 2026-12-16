// WeirdChess v2 Card & Special Event One-Shot VFX (12 fps <= 1.2s).
// Single-square effects center on [0, -20] (square x -20..20, y -40..0).
// Multi-square effects pass o.cells = [[dx, dy], ...] in square units relative to the first square.
// Option kind selects one of 17 effects:
//   stun | weaken | expose | coolQuench | coolChill | cleanse | shorten | breakTile | shiftTile |
//   fogCast | reinforce | revive | reveal | ghostHit | ghostEnd | bump | revived
import { TAU, WHITE, clamp, ease, hex, rand, rgb } from "../../core/index.js";

export const meta = {
  name: "WeirdChess card effects",
  desc: "17 pixel-art card cast and card-event VFX with dark outlines, category palettes, and multi-square relocation.",
  tags: ["weirdchess", "card", "vfx", "one-shot"],
  size: [128, 144],
  origin: [64, 104],
  duration: 1.2,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { kind: "stun", frames: 12, seed: 1, cells: [] },
};

const P = (a) => a.map(hex);
const BLACK = hex("#100d14");
const AMBER = P(["#4a2504", "#b86a12", "#f5b82e", "#ffd36b", "#fff3c4"]);
const PURPLE = P(["#1e1b4b", "#2e1065", "#4c1d95", "#9333ea", "#b975ff", "#f3e5ff"]);
const BLUE = P(["#0c2d48", "#075985", "#0ea5e9", "#38bdf8", "#baf2ff", "#e8fbff"]);
const EMERALD = P(["#052e16", "#065f46", "#10b981", "#34d399", "#d1fae5", "#fff0b5"]);
const WINE = P(["#1c080d", "#4c0519", "#9f1239", "#e11d48", "#fb7185", "#ffe4e6"]);
const GOLD = P(["#422006", "#8c540e", "#d69422", "#f0c451", "#fff0b5"]);
const SILVER = P(["#1e293b", "#475569", "#94a3b8", "#cfd6e2", "#eef6ff"]);
const FOG = P(["#111827", "#26344a", "#4e6482", "#8da4c2", "#cddced", "#eef6ff"]);
const LAVA_SLAB = P(["#6e1f0e", "#ff8a2a", "#ffd27a"]);

const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16);

const fadeOut = (f, N, from = N - 3) => (f >= N - 1 ? 0 : f < from ? 1 : clamp(1 - (f - from) / Math.max(1, N - 1 - from)));

function outRect(p, x, y, w, h, fill, edge, a = 1) {
  if (a <= 0.02 || w <= 0 || h <= 0) return;
  const rx = Math.round(x), ry = Math.round(y), rw = Math.round(w), rh = Math.round(h);
  p.rect(rx - 1, ry - 1, rw + 2, rh + 2, edge, a);
  p.rect(rx, ry, rw, rh, fill, a);
}

function outBeam(p, x0, y0, x1, y1, w, fill, edge, a = 1) {
  if (a <= 0.02) return;
  p.beam(x0, y0, x1, y1, w + 2, edge, a);
  p.beam(x0, y0, x1, y1, w, fill, a);
}

function ringEll(p, cx, cy, rx, ry, col, steps = 48, a = 1, thick = 2) {
  if (a <= 0.02 || rx <= 0 || ry <= 0) return;
  const off = Math.floor((thick - 1) / 2);
  for (let i = 0; i < steps; i++) {
    const ang = (i / steps) * TAU;
    const px = Math.round(cx + Math.cos(ang) * rx);
    const py = Math.round(cy + Math.sin(ang) * ry);
    p.rect(px - off, py - off, thick, thick, col, a);
  }
}

function boilingRing(p, cx, cy, rx, ry, ph, fill, edge, steps = 96, a = 1) {
  if (a <= 0.02) return;
  for (let i = 0; i < steps; i++) {
    const ang = (i / steps) * TAU;
    const wob = 1 + 0.08 * Math.sin(ang * 6 + ph * 12) + 0.05 * Math.cos(ang * 11 - ph * 17);
    const px = Math.round(cx + Math.cos(ang) * rx * wob);
    const py = Math.round(cy + Math.sin(ang) * ry * wob);
    p.rect(px - 2, py - 2, 5, 5, edge, a * 0.78);
    p.rect(px - 1, py - 1, 3, 3, fill, a);
  }
}

function jag(p, x0, y0, x1, y1, seed, fill, edge, a = 1, w = 3) {
  if (a <= 0.02) return;
  const n = 7;
  const pts = [[x0, y0]];
  const nx = -(y1 - y0), ny = x1 - x0;
  const L = Math.hypot(nx, ny) || 1;
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const off = i < n ? (rand(seed, i, 1) - 0.5) * 14 : 0;
    pts.push([x0 + (x1 - x0) * u + (nx / L) * off, y0 + (y1 - y0) * u + (ny / L) * off]);
  }
  for (let i = 0; i < pts.length - 1; i++) p.beam(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w + 2, edge, a);
  for (let i = 0; i < pts.length - 1; i++) p.beam(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, fill, a);
}

function starCross(p, cx, cy, arm, col, core, edge, a = 1) {
  if (a <= 0.02) return;
  const x = Math.round(cx), y = Math.round(cy);
  for (let d = 1; d <= arm + 1; d++) {
    p.rect(x + d - 1, y - 1, 2, 3, edge, a);
    p.rect(x - d, y - 1, 2, 3, edge, a);
    p.rect(x - 1, y + d - 1, 3, 2, edge, a);
    p.rect(x - 1, y - d, 3, 2, edge, a);
  }
  if (arm >= 3) p.rect(x - 2, y - 2, 5, 5, edge, a);
  for (let d = 1; d <= arm; d++) {
    const c = d <= Math.ceil(arm * 0.45) ? core : col;
    p.dot(x + d, y, c, a);
    p.dot(x - d, y, c, a);
    p.dot(x, y + d, c, a);
    p.dot(x, y - d, c, a);
  }
  if (arm >= 3) {
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.dot(x + dx, y + dy, col, a);
    if (arm >= 6) for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) p.dot(x + dx, y + dy, col, a);
  }
  p.dot(x, y, core, a);
}

function chevron(p, cx, cy, dir, col, edge, a = 1) {
  if (a <= 0.02) return;
  const x = Math.round(cx), y = Math.round(cy);
  for (let i = 0; i < 6; i++) {
    for (const sd of [-1, 1]) {
      const px = x + sd * i, py = y + dir * i;
      p.dot(px, py - dir * 2, edge, a);
      p.dot(px, py - dir, col, a);
      p.dot(px, py, col, a);
      p.dot(px, py + dir, col, a);
      p.dot(px, py + dir * 2, edge, a);
    }
  }
}

function diamond(p, cx, cy, r, col, a = 1) {
  if (a <= 0.02 || r <= 0) return;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) + Math.abs(dy) <= r) p.dot(Math.round(cx + dx), Math.round(cy + dy), col, a);
    }
  }
}

function drawSlab(p, cx, cy, half, a = 1) {
  if (a <= 0.02) return;
  const x = Math.round(cx), y = Math.round(cy);
  p.rect(x - half - 1, y - half - 1, half * 2 + 2, half * 2 + 2, WINE[0], a);
  p.rect(x - half, y - half, half * 2, half * 2, LAVA_SLAB[0], a);
  p.rect(x - half + 3, y - 2, half * 2 - 6, 4, LAVA_SLAB[1], a);
  p.rect(x - 2, y - half + 3, 4, half * 2 - 6, LAVA_SLAB[1], a);
  p.rect(x - 3, y - 3, 6, 6, LAVA_SLAB[2], a);
  p.rect(x - 1, y - 1, 2, 2, WHITE, a);
}

const sqPts = (o) => [[0, -20], ...(o.cells ?? []).map(([dx, dy]) => [dx * 40, dy * 40 - 20])];
const frameOf = (t) => Math.round(t * 12);

export function drawBack(p, t, o) {
  const f = frameOf(t), N = o.frames ?? 12, k = o.kind;
  const pts = sqPts(o);
  const tail = fadeOut(f, N);
  if (f >= N - 1) return;

  if (k === "stun") {
    const rf = clamp((f - 1) / 8);
    if (f >= 1 && f <= 9) {
      const rx = 8 + ease.outCubic(rf) * 26;
      ringEll(p, 0, -4, rx, rx * 0.34, f <= 3 ? WHITE : AMBER[0], 48, (1 - rf * 0.8) * tail, 3);
      ringEll(p, 0, -4, rx, rx * 0.34, f <= 3 ? WHITE : AMBER[2], 48, (1 - rf * 0.7) * tail, 2);
    }
  } else if (k === "weaken") {
    const p0 = clamp(f / (N - 2));
    const r = 16 + ease.outCubic(p0) * 185;
    p.glow(0, -20, 32, rgb(147, 51, 234), (1 - p0) * 0.45 * tail);
    boilingRing(p, 0, -20, r, r, p0, PURPLE[4], PURPLE[1], 96, (1 - p0 * 0.85) * tail);
    ringEll(p, 0, -20, Math.max(8, r - 12), Math.max(8, r - 12), PURPLE[5], 72, (1 - p0) * 0.65 * tail, 2);
    const affected = pts.slice(1);
    const lock = Math.sin(clamp((f - 2) / 9) * Math.PI) * tail;
    if (lock > 0.05 && affected.length) {
      for (const [cx, cy] of affected) {
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          const cx0 = cx + sx * 17, cy0 = cy + sy * 17;
          outRect(p, cx0 - (sx > 0 ? 4 : 0), cy0 - 1, 5, 2, PURPLE[4], PURPLE[1], lock);
          outRect(p, cx0 - 1, cy0 - (sy > 0 ? 4 : 0), 2, 5, PURPLE[4], PURPLE[1], lock);
        }
      }
    }
  } else if (k === "expose") {
    const c0 = clamp(f / 4);
    const fade = (1 - f / 12) * tail;
    for (const [cx, cy] of pts) {
      p.glow(cx, cy, 24, rgb(147, 51, 234), 0.45 * fade);
      ringEll(p, cx, cy + 16, 18 - (1 - c0) * 6, 6, PURPLE[1], 40, fade, 3);
      ringEll(p, cx, cy + 16, 18 - (1 - c0) * 6, 6, f <= 3 ? WHITE : PURPLE[4], 40, fade, 2);
    }
  } else if (k === "coolQuench") {
    const p0 = clamp(f / 10);
    p.glow(0, -16, 28, rgb(56, 189, 248), 0.45 * (1 - p0 * 0.7) * tail);
    if (f <= 8) {
      const rx = 24 - p0 * 10;
      ringEll(p, 0, -4, rx, rx * 0.32, BLUE[0], 40, (1 - p0 * 0.6) * tail, 3);
      ringEll(p, 0, -4, rx, rx * 0.32, BLUE[3], 40, (1 - p0 * 0.6) * tail, 2);
    }
  } else if (k === "coolChill") {
    const p0 = clamp(f / 10);
    p.glow(0, -12, 28, rgb(14, 165, 233), 0.45 * (1 - p0 * 0.6) * tail);
    const r = 10 + ease.outCubic(clamp(f / 5)) * 18;
    for (let i = 0; i < 6; i++) {
      const a1 = (i / 6) * TAU, a2 = ((i + 1) / 6) * TAU;
      outBeam(p, Math.cos(a1) * r, -4 + Math.sin(a1) * r * 0.36, Math.cos(a2) * r, -4 + Math.sin(a2) * r * 0.36, 2, f <= 4 ? WHITE : BLUE[3], BLUE[0], (1 - p0 * 0.65) * tail);
    }
  } else if (k === "cleanse") {
    const fade = fadeOut(f, N, 8);
    p.glow(0, -16, 30, rgb(56, 189, 248), 0.45 * fade);
    ringEll(p, 0, -4, 22, 6, BLUE[0], 48, fade, 3);
    ringEll(p, 0, -4, 22, 6, f <= 3 ? WHITE : BLUE[3], 48, fade, 2);
  } else if (k === "shorten") {
    const p0 = clamp(f / 10);
    const R = 21;
    p.glow(0, -20, 28, rgb(16, 185, 129), 0.45 * (1 - p0 * 0.6) * tail);
    ringEll(p, 0, -20, R, R, EMERALD[0], 56, 0.9 * tail, 3);
    ringEll(p, 0, -20, R, R, EMERALD[2], 56, 0.9 * tail, 2);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * TAU - Math.PI / 2;
      const passed = i / 12 <= clamp(p0 * 1.2);
      outRect(p, Math.cos(ang) * R - 1, -20 + Math.sin(ang) * R - 1, 3, 3, passed ? EMERALD[5] : EMERALD[2], EMERALD[0], tail);
    }
  } else if (k === "breakTile") {
    if (f <= 5) {
      for (let b = 0; b < 6; b++) {
        const ang = (b / 6) * TAU + 0.3;
        const len = Math.round((f / 5) * 20);
        outBeam(p, 0, -20, Math.cos(ang) * len, -20 + Math.sin(ang) * len, 2, f === 5 ? WHITE : WINE[3], WINE[1], 1);
      }
    }
  } else if (k === "shiftTile") {
    const [bx, by] = pts[1] ?? pts[0];
    if (f <= 4) {
      const p0 = f / 4;
      p.rect(-16, -36, 32, 32, WINE[0], 0.55);
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        outBeam(p, sx * 16, -20 + sy * 16, sx * 6, -20 + sy * 6, 2, WINE[3], WINE[1], 1 - p0 * 0.4);
      }
    }
    if (f >= 7 && f <= 9) {
      const r = Math.round(((f - 6) / 3) * 20);
      ringEll(p, bx, by, r, r, GOLD[3], 32, 0.95, 3);
      ringEll(p, bx, by, Math.max(2, r - 4), Math.max(2, r - 4), WHITE, 24, 0.85, 2);
    }
    if (f >= 9) {
      const p0 = clamp((f - 9) / 4);
      const sw = Math.round(18 + ease.outCubic(p0) * 18);
      const a = (1 - p0) * tail;
      outRect(p, bx - sw, by - sw, sw * 2, 2, WINE[4], WINE[1], a);
      outRect(p, bx - sw, by + sw - 2, sw * 2, 2, WINE[4], WINE[1], a);
      outRect(p, bx - sw, by - sw, 2, sw * 2, WINE[4], WINE[1], a);
      outRect(p, bx + sw - 2, by - sw, 2, sw * 2, WINE[4], WINE[1], a);
    }
  } else if (k === "fogCast") {
    const x0 = Math.min(0, pts[1]?.[0] ?? 0) - 20;
    const x1 = Math.max(0, pts[1]?.[0] ?? 0) + 20;
    const yBack = -20;
    const yFront = pts[1]?.[1] ?? -20;
    const p0 = clamp(f / (N - 2));
    const curY = yBack + (yFront - yBack) * ease.outCubic(p0);
    const dir = Math.sign(yFront - yBack) || -1;
    for (let px = x0; px < x1; px += 2) {
      const waveY = Math.round(curY + Math.sin(px * 0.08 + f * 0.7) * 5);
      for (let d = 0; d <= 12; d += 2) {
        const py = waveY - dir * d;
        const b = BAYER4[((Math.abs(py) >> 1) & 3) * 4 + ((Math.abs(px) >> 1) & 3)];
        if (d / 12 > 1 - b * 0.75) continue;
        p.blend(px, py, d < 4 ? FOG[4] : FOG[2], (1 - p0 * 0.6) * tail * 0.55);
      }
    }
  } else if (k === "reinforce") {
    const p0 = clamp(f / 10);
    const r = 18 - (f > 7 ? (f - 7) * 2 : 0);
    p.glow(0, -12, 26, rgb(240, 196, 81), 0.45 * (1 - p0 * 0.5) * tail);
    ringEll(p, 0, -4, r, r * 0.32, SILVER[0], 48, (1 - p0 * 0.4) * tail, 3);
    ringEll(p, 0, -4, r, r * 0.32, f === 5 ? WHITE : GOLD[3], 48, (1 - p0 * 0.4) * tail, 2);
  } else if (k === "revive") {
    const p0 = clamp(f / 10);
    const rx = 10 + ease.outCubic(clamp(f / 6)) * 14;
    p.glow(0, -14, 28, rgb(240, 196, 81), 0.5 * (1 - p0 * 0.5) * tail);
    ringEll(p, 0, -4, rx, 5, GOLD[0], 48, (1 - p0 * 0.5) * tail, 3);
    ringEll(p, 0, -4, rx, 5, f <= 4 ? WHITE : GOLD[3], 48, (1 - p0 * 0.5) * tail, 2);
  } else if (k === "reveal") {
    if (f >= 3 && f <= 8) {
      const u0 = (f - 3) / 5;
      p.glow(0, -20, 28, rgb(240, 196, 81), 0.55 * (1 - u0) * tail);
      ringEll(p, 0, -4, 6 + u0 * 22, 6, GOLD[3], 40, (1 - u0 * 0.7) * tail, 3);
    }
  } else if (k === "ghostHit") {
    if (f >= 2 && f <= 7) {
      const u0 = (f - 2) / 5;
      p.glow(0, -20, 24, rgb(185, 117, 255), 0.45 * (1 - u0) * tail);
      ringEll(p, 0, -4, 6 + u0 * 20, 6, f <= 3 ? WHITE : PURPLE[4], 40, (1 - u0) * tail, 3);
    }
  } else if (k === "ghostEnd") {
    const [bx, by] = pts[1] ?? pts[0];
    if (f >= 7) {
      const u0 = clamp((f - 7) / 4);
      p.glow(bx, by + 4, 24, rgb(240, 196, 81), 0.45 * (1 - u0) * tail);
      ringEll(p, bx, by + 16, 8 + u0 * 20, 6, f <= 8 ? WHITE : GOLD[3], 40, (1 - u0) * tail, 3);
    }
  } else if (k === "bump") {
    const [bx, by] = pts[1] ?? [0, -60];
    if (f >= 2) {
      const u0 = clamp((f - 2) / 7);
      ringEll(p, bx, by + 16, 18 + u0 * 6, 5, GOLD[3], 40, (1 - u0) * 0.9 * tail, 3);
    }
  } else if (k === "revived") {
    const r1 = clamp(f / 9);
    ringEll(p, 0, -4, 6 + ease.outCubic(r1) * 24, 6, GOLD[0], 48, (1 - r1) * 0.95 * tail, 3);
    ringEll(p, 0, -4, 6 + ease.outCubic(r1) * 24, 6, f <= 5 ? WHITE : GOLD[3], 48, (1 - r1) * 0.95 * tail, 2);
    if (f >= 4) {
      const r2 = clamp((f - 4) / 9);
      ringEll(p, 0, -4, 8 + ease.outCubic(r2) * 28, 7, GOLD[4], 48, (1 - r2) * 0.9 * tail, 2);
    }
  }
}

export function draw(p, t, o) {
  const f = frameOf(t), N = o.frames ?? 12, k = o.kind;
  const pts = sqPts(o);
  const tail = fadeOut(f, N);
  if (f >= N - 1) return;

  if (k === "stun") {
    if (f <= 5) {
      jag(p, -12, -100, 0, -24, 17 + f, WHITE, AMBER[0], 1, 4);
      jag(p, 16, -86, 2, -32, 31 + f, AMBER[2], AMBER[0], 0.95, 2);
      if (f === 1 || f === 2) {
        p.glow(0, -20, 34, rgb(245, 184, 46), 0.6);
        p.rect(-18, -38, 36, 36, AMBER[4], f === 1 ? 0.5 : 0.25);
      }
    }
    if (f >= 1) {
      const p0 = (f - 1) / Math.max(1, N - 2);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * TAU + p0 * 1.8;
        const r = 10 + p0 * 22;
        starCross(p, Math.cos(ang) * r, -32 + Math.sin(ang) * 7, f <= 5 ? 3 : 2, AMBER[2], WHITE, AMBER[0], (1 - p0 * 0.65) * tail);
      }
      for (let s = 0; s < 14; s++) {
        const ang = rand(s, 4) * TAU;
        const dist = 8 + ease.outCubic(p0) * (18 + rand(s, 7) * 18);
        outRect(p, Math.cos(ang) * dist, -20 + Math.sin(ang) * dist, 2, 2, AMBER[4], AMBER[0], (1 - p0) * tail);
      }
    }
  } else if (k === "weaken") {
    const affected = pts.slice(1);
    const p0 = clamp(f / Math.max(1, N - 2));
    const lock = Math.sin(clamp((f - 2) / 9) * Math.PI) * tail;
    if (lock > 0.05 && affected.length) {
      const sink = Math.round(p0 * 16);
      for (const [cx, cy] of affected) {
        chevron(p, cx - 12, cy - 16 + sink, -1, PURPLE[4], PURPLE[1], lock);
        chevron(p, cx + 12, cy - 10 + sink, -1, PURPLE[5], PURPLE[1], lock);
      }
    }
  } else if (k === "expose") {
    for (const [cx, cy] of pts) {
      if (f >= 1 && f <= 9) {
        const sy = cy - 20 + Math.round(((f - 1) / 8) * 38);
        outRect(p, cx - 20, sy - 1, 40, 3, PURPLE[5], PURPLE[2], 0.95 * tail);
      }
      if (f >= 2 && f <= 10) {
        const open = f <= 5 ? (f - 1) * 1.4 : Math.max(0, (10 - f) * 1.2);
        const ey = cy - 12;
        for (let dx = -12; dx <= 12; dx++) {
          const span = Math.round((1 - (dx / 13) ** 2) * Math.min(5, open));
          for (let dy = -span - 1; dy <= span + 1; dy++) {
            const rim = Math.abs(dy) >= span;
            const iris = Math.hypot(dx, dy) <= 2.6;
            const c = rim ? PURPLE[1] : Math.abs(dy) === span - 1 ? PURPLE[4] : iris ? (Math.hypot(dx, dy) < 1.2 ? BLACK : PURPLE[3]) : WHITE;
            p.dot(cx + dx, ey + dy, c, tail);
          }
        }
      }
      if (f >= 4) {
        const a = (f - 4) / 7;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * TAU;
          const d = 8 + ease.outCubic(a) * 18;
          outRect(p, cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, 3, 2, PURPLE[4], PURPLE[0], (1 - a) * tail);
        }
      }
    }
  } else if (k === "coolQuench") {
    const p0 = clamp(f / Math.max(1, N - 2));
    if (f <= 7) {
      for (let i = 0; i < 2; i++) {
        const ang0 = p0 * 8 + i * Math.PI;
        const ang1 = (p0 - 0.15) * 8 + i * Math.PI;
        outBeam(p, Math.cos(ang1) * 19, -64 + p0 * 54, Math.cos(ang0) * 17, -56 + p0 * 54, 3, BLUE[5], BLUE[1], (1 - p0 * 0.5) * tail);
      }
    }
    if (f === 4 || f === 5) p.glow(0, -20, 24, WHITE, 0.55);
    for (let i = 0; i < 14; i++) {
      const delay = (i % 4) * 0.1;
      const u2 = clamp((p0 - delay) / (1 - delay));
      if (u2 <= 0) continue;
      const sx = Math.round((rand(i, 4) - 0.5) * 34 + Math.sin(u2 * 5 + i) * 4);
      const sy = -6 - Math.round(u2 * 44);
      const sz = u2 < 0.5 ? 5 : 3;
      outRect(p, sx, sy, sz, sz, u2 < 0.45 ? WHITE : BLUE[4], BLUE[0], (1 - u2) * tail);
    }
  } else if (k === "coolChill") {
    const snap = f <= 5 ? 1 - ease.inQuad(f / 5) : 0;
    const dist = 6 + snap * 18;
    const a = (f <= 8 ? 1 : 1 - (f - 8) / Math.max(1, N - 9)) * tail;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const tipX = sx * dist, tipY = -20 + sy * dist;
      outBeam(p, tipX + sx * 12, tipY + sy * 12, tipX, tipY, 3, BLUE[5], BLUE[0], a);
      p.beam(tipX + sx * 10, tipY + sy * 10, tipX, tipY, 2, BLUE[3], a);
    }
    if (f === 5 || f === 6) p.glow(0, -20, 24, WHITE, 0.6);
    if (f >= 5) {
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * TAU + 0.2;
        const d = 10 + (f - 5) * 4;
        outRect(p, Math.cos(ang) * d, -20 + Math.sin(ang) * d, 3, 3, i % 2 ? WHITE : BLUE[3], BLUE[0], a);
      }
    }
  } else if (k === "cleanse") {
    const p0 = clamp(f / Math.max(1, N - 2));
    const fade = fadeOut(f, N, 8);
    if (f >= 1 && f <= 9) {
      const h = Math.round(Math.sin(((f - 1) / 8) * Math.PI) * 68);
      p.rect(-13, -4 - h, 26, h, BLUE[3], 0.32 * fade);
      p.rect(-7, -4 - h, 14, h, WHITE, 0.44 * fade);
      p.rect(-14, -4 - h, 1, h, BLUE[0], 0.5 * fade);
      p.rect(13, -4 - h, 1, h, BLUE[0], 0.5 * fade);
    }
    for (let i = 0; i < 10; i++) {
      const up = (p0 + i * 0.1) % 1;
      const px = Math.round(Math.cos(up * TAU * 1.6 + i) * 18);
      const py = -4 - Math.round(up * 56);
      starCross(p, px, py, i % 2 ? 3 : 2, BLUE[3], WHITE, BLUE[0], fade);
    }
  } else if (k === "shorten") {
    const p0 = clamp(f / Math.max(1, N - 2));
    const handAng = -Math.PI / 2 + p0 * TAU * 2;
    for (let tr = 0; tr < 5; tr++) {
      const a = handAng - tr * 0.28;
      const col = tr === 0 ? WHITE : EMERALD[2];
      outBeam(p, 0, -20, Math.cos(a) * 18, -20 + Math.sin(a) * 18, tr === 0 ? 3 : 2, col, EMERALD[0], (1 - tr * 0.18) * tail);
    }
    outRect(p, -2, -22, 5, 5, WHITE, EMERALD[0], tail);
    if (f >= 4) {
      const k0 = (f - 4) / Math.max(1, N - 5);
      const ty = Math.round(-44 - k0 * 14);
      const a = (1 - Math.max(0, (k0 - 0.6) / 0.4)) * tail;
      p.text("-1", 0, ty, EMERALD[4], { font: "big", align: "center", outline: EMERALD[0], a });
    }
  } else if (k === "breakTile") {
    if (f >= 3 && f <= 7) {
      const p0 = clamp((f - 3) / 2);
      const a = (1 - clamp((f - 5) / 2)) * tail;
      const len = Math.round(p0 * 24);
      outBeam(p, -len, -20 - len, len, -20 + len, 4, f <= 5 ? WHITE : WINE[4], WINE[1], a);
      outBeam(p, len, -20 - len, -len, -20 + len, 4, f <= 5 ? WHITE : WINE[3], WINE[1], a);
      if (f === 5) p.rect(-20, -40, 40, 40, WHITE, 0.55);
    }
    if (f >= 5) {
      const a = (f - 5) / Math.max(1, N - 6);
      for (let i = 0; i < 22; i++) {
        const ang = (i / 22) * TAU + rand(i, 2) * 0.4;
        const d = 6 + ease.outCubic(a) * (16 + rand(i, 5) * 24);
        const px = Math.cos(ang) * d;
        const py = -20 + Math.sin(ang) * d + a * a * 12;
        const sz = i % 3 === 0 ? 4 : 3;
        outRect(p, px, py, sz, sz, i % 2 ? WINE[4] : BLUE[4], WINE[1], (1 - a) * tail);
      }
    }
  } else if (k === "shiftTile") {
    const [bx, by] = pts[1] ?? pts[0];
    if (f <= 4) {
      const p0 = f / 4;
      const lift = Math.round(ease.outCubic(p0) * 16);
      drawSlab(p, 0, -20 - lift, 14, 1);
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        outRect(p, sx * 15 - 2, -20 - lift + sy * 15 - 2, 5, 5, GOLD[3], WINE[1], 1);
      }
    }
    if (f >= 4 && f <= 9) {
      const u0 = clamp((f - 4) / 5);
      const sx0 = 0, sy0 = -36;
      const arc = (t0) => {
        const e = ease.inOutQuad(t0);
        return [Math.round(sx0 + (bx - sx0) * e), Math.round(sy0 + (by - sy0) * e - Math.sin(e * Math.PI) * 28)];
      };
      const head = arc(u0), mid = arc(Math.max(0, u0 - 0.25)), tailPt = arc(Math.max(0, u0 - 0.55));
      jag(p, tailPt[0], tailPt[1], head[0], head[1], 60 + f, WINE[4], WINE[1], 0.95, 4);
      jag(p, mid[0], mid[1], head[0], head[1], 90 + f, WHITE, WINE[3], 1, 2);
      for (let g = 3; g >= 1; g--) {
        const gp = arc(Math.max(0, u0 - g * 0.12));
        const hs = 12 - g * 2;
        p.rect(gp[0] - hs, gp[1] - hs, hs * 2, hs * 2, g === 1 ? GOLD[3] : WINE[3], 0.45 - g * 0.1);
      }
      if (f < 9) {
        drawSlab(p, head[0], head[1], 9, 1);
        ringEll(p, head[0], head[1], 13, 13, GOLD[3], 24, 0.95, 2);
      }
      for (let i = 0; i < 10; i++) {
        outRect(p, head[0] + (rand(f, i, 1) - 0.5) * 26, head[1] + (rand(f, i, 2) - 0.5) * 26, 3, 3, i % 2 ? LAVA_SLAB[2] : WINE[4], WINE[1], 0.9);
      }
    }
    if (f >= 9) {
      const p0 = clamp((f - 9) / Math.max(1, N - 10));
      if (f === 9) {
        p.rect(bx - 22, by - 22, 44, 44, WHITE, 0.7);
        outBeam(p, bx - 26, by, bx + 26, by, 4, WHITE, WINE[1], 1);
        outBeam(p, bx, by - 26, bx, by + 26, 4, WHITE, WINE[1], 1);
      }
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * TAU;
        const d = 10 + ease.outCubic(p0) * (16 + rand(i, 3) * 14);
        outRect(p, bx + Math.cos(ang) * d, by + Math.sin(ang) * d, 3, 3, i % 3 === 0 ? WHITE : i % 2 ? GOLD[3] : WINE[3], WINE[1], (1 - p0) * tail);
      }
    }
  } else if (k === "fogCast") {
    const x0 = Math.min(0, pts[1]?.[0] ?? 0) - 20;
    const x1 = Math.max(0, pts[1]?.[0] ?? 0) + 20;
    const width = Math.max(40, x1 - x0);
    const yBack = -20;
    const yFront = pts[1]?.[1] ?? -20;
    const p0 = clamp(f / Math.max(1, N - 2));
    const curY = yBack + (yFront - yBack) * ease.outCubic(p0);
    for (let i = 0; i < 20; i++) {
      const rx = x0 + ((i * 23 + f * 7) % width);
      const ry = Math.round(curY + Math.sin(i + f) * 5);
      outRect(p, rx, ry, 4, 2, FOG[5], FOG[1], (1 - p0 * 0.55) * tail);
    }
  } else if (k === "reinforce") {
    if (f <= 6) {
      const p0 = clamp(f / 10);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU + p0 * 5;
        const d = (1 - f / 6) * 24;
        outRect(p, Math.cos(ang) * d, -20 + Math.sin(ang) * d, 3, 3, SILVER[3], SILVER[0], 0.95);
      }
    }
    if (f >= 4 && f <= 8) {
      const w = f === 5 ? 18 : 10;
      p.rect(-w / 2, -84, w, 84, GOLD[4], f === 5 ? 0.55 : 0.3);
      p.rect(-2, -84, 4, 84, WHITE, f === 5 ? 0.7 : 0.4);
    }
    if (f >= 5) {
      const a = (f - 5) / Math.max(1, N - 6);
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * TAU;
        starCross(p, Math.cos(ang) * (8 + a * 16), -8 - a * 26, i % 2 ? 2 : 1, GOLD[3], WHITE, SILVER[0], (1 - a) * tail);
      }
    }
  } else if (k === "revive") {
    const crestY = -52 + Math.round(ease.inQuad(clamp(f / 5)) * 26);
    if (f <= 9) {
      starCross(p, 0, crestY, f === 5 ? 9 : 7, GOLD[3], WHITE, GOLD[0], (1 - clamp((f - 5) / 4)) * tail);
    }
    if (f === 5 || f === 6) p.glow(0, -20, 24, rgb(255, 240, 181), 0.5);
    if (f >= 5) {
      const u0 = (f - 5) / Math.max(1, N - 6);
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * TAU;
        outRect(p, Math.cos(ang) * (8 + u0 * 20), -20 + Math.sin(ang) * (6 + u0 * 14) - u0 * 10, 3, 3, i % 2 ? WHITE : GOLD[3], GOLD[0], (1 - u0) * tail);
      }
    }
  } else if (k === "reveal") {
    if (f <= 4) jag(p, 0, -36, 0, -4, 12 + f, WHITE, GOLD[0], 1, 2);
    if (f >= 3 && f <= 8) {
      const u0 = (f - 3) / 5;
      diamond(p, 0, -20, Math.round((1 - Math.abs(u0 - 0.4) * 1.5) * 18), WHITE, 0.7 * tail);
    }
    if (f >= 5) {
      const a = (f - 5) / Math.max(1, N - 6);
      const spread = 6 + ease.outCubic(a) * 22;
      for (const sd of [-1, 1]) {
        for (let j = -3; j <= 3; j++) {
          outRect(p, sd * spread, -20 + j * 4, 3, 3, j % 2 ? SILVER[3] : GOLD[3], SILVER[0], (1 - a) * tail);
        }
      }
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * TAU;
        starCross(p, Math.cos(ang) * (10 + a * 14), -20 + Math.sin(ang) * (10 + a * 14), 2, GOLD[3], WHITE, GOLD[0], (1 - a) * tail);
      }
    }
  } else if (k === "ghostHit") {
    if (f >= 3) {
      const a = (f - 3) / Math.max(1, N - 4);
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * TAU + rand(i, 8) * 0.5;
        const d = 4 + ease.outCubic(a) * (12 + rand(i, 9) * 18);
        outRect(p, Math.cos(ang) * d, -20 - a * 18 + Math.sin(ang) * d, i % 3 === 0 ? 4 : 3, 3, i % 2 ? SILVER[3] : PURPLE[4], PURPLE[0], (1 - a) * tail);
      }
    }
  } else if (k === "ghostEnd") {
    const [bx, by] = pts[1] ?? pts[0];
    const p0 = clamp(f / 7);
    const curX = bx * p0, curY = -20 + (by + 20) * p0;
    const tailP = Math.max(0, p0 - 0.45);
    const tailX = bx * tailP, tailY = -20 + (by + 20) * tailP;
    if (f <= 8) {
      const a = 1 - clamp((f - 6) / 2);
      outBeam(p, tailX, tailY, curX, curY, 4, PURPLE[4], PURPLE[0], a);
      outBeam(p, tailX, tailY, curX, curY, 2, WHITE, PURPLE[4], a);
      for (let i = 0; i < 10; i++) {
        const uk = clamp(p0 - i * 0.06);
        const px = bx * uk + (rand(f, i, 3) - 0.5) * 10;
        const py = -20 + (by + 20) * uk + (rand(i, f, 5) - 0.5) * 8;
        outRect(p, px, py, 2, 2, SILVER[3], PURPLE[0], (1 - i / 10) * a);
      }
    }
    if (f >= 7) {
      const u0 = (f - 7) / Math.max(1, N - 8);
      starCross(p, bx, by - 8, Math.max(2, 5 - Math.round(u0 * 3)), GOLD[3], WHITE, PURPLE[0], (1 - u0) * tail);
    }
  } else if (k === "bump") {
    const [bx, by] = pts[1] ?? [0, -60];
    const ix = bx / 2, iy = (-20 + by) / 2;
    const horizontal = Math.abs(bx) >= Math.abs(by + 20);
    if (f <= 4) {
      const h = 18 - f * 2;
      if (horizontal) outRect(p, ix - 2, iy - h, 4, h * 2, f <= 1 ? WHITE : SILVER[3], SILVER[0], 1 - f * 0.15);
      else outRect(p, ix - h, iy - 2, h * 2, 4, f <= 1 ? WHITE : SILVER[3], SILVER[0], 1 - f * 0.15);
      if (f <= 1) p.glow(ix, iy, 20, WHITE, 0.65);
    }
    const dirX = Math.sign(-bx) || -1, dirY = Math.sign(-20 - by) || 0;
    const p0 = f / Math.max(1, N - 2);
    for (let i = 0; i < 12; i++) {
      const spread = (i - 5.5) * 4.5 * (0.5 + p0);
      const back = 8 + p0 * 22;
      const sx = horizontal ? ix + dirX * back : ix + spread;
      const sy = horizontal ? iy + spread : iy + dirY * back;
      outRect(p, sx, sy, 3, 2, i % 2 ? WHITE : SILVER[3], SILVER[0], (1 - p0) * tail);
    }
  } else if (k === "revived") {
    const fade = fadeOut(f, N, N - 4);
    if (f <= 11) {
      const bw = f === 5 ? 28 : f < 5 ? 8 + f * 3 : Math.max(4, 24 - (f - 5) * 4);
      p.rect(-bw / 2, -104, bw, 100, GOLD[3], 0.3 * fade);
      p.rect(-bw / 4, -104, bw / 2, 100, WHITE, 0.45 * fade);
    }
    if (f === 5 || f === 6) p.glow(0, -20, 32, rgb(255, 240, 181), 0.65);
    if (f >= 5) {
      const u0 = (f - 5) / Math.max(1, N - 6);
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * TAU;
        starCross(p, Math.cos(ang) * (10 + u0 * 18), -10 - u0 * 40 + Math.sin(ang) * 6, i % 2 === 0 ? 3 : 2, GOLD[3], WHITE, GOLD[0], (1 - u0) * tail);
      }
    }
  }
}
