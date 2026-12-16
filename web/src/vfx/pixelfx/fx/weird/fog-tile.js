// WeirdChess Fog of War tile loop: two-perspective Bayer 4x4 pixel cloud mist strictly inside 40x40.
//   thick: enemy view of fogged squares (dense billowing 6-tone cloud sea hiding enemy pieces & empty cells)
//   thin:  owner view of fog (and viewer's own pieces standing in enemy fog): crisp floor haze + border wisps
// The square is x -20..20, y -40..0. Floor base is in drawBack, billowing crests / outer wisps in draw.
import { hex, TAU, clamp } from "../../core/index.js";

export const meta = {
  name: "Fog cloud tile",
  desc: "Two-perspective 4x4 Bayer-dithered pixel cloud mist per square: opaque billowing clouds for opponent, translucent haze with outer wisps for owner.",
  tags: ["weirdchess", "fog", "card", "cloud", "loop"],
  size: [40, 40],
  origin: [20, 40],
  duration: 2,
  loop: true,
  fps: 30,
  bg: "ground",
  options: { mode: "thick", seed: 1 },
};

const P = (a) => a.map(hex);
const FOG = P(["#111827", "#26344a", "#4e6482", "#8da4c2", "#cddced", "#eef6ff"]);
const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16);

const S = 20, TOP = -40;
const STEP_K = TAU / 40;

function sampleCloud(lx, ly, ph, seed) {
  const s = (seed % 4) * 1.17;
  const x = lx + S;
  const y = ly - TOP;
  const driftA = ph * TAU;
  const wave1 = Math.sin(x * STEP_K + driftA + s * 0.4) * Math.cos(y * STEP_K + Math.sin(x * STEP_K + driftA) * 0.7);
  const wave2 = Math.sin(x * STEP_K * 2 - driftA + y * STEP_K + s) * 0.55;
  const puff = Math.cos(x * STEP_K * 3 + driftA - y * STEP_K * 2) * 0.32;
  const val = clamp(0.54 + (wave1 + wave2 + puff) * 0.28);
  const light = Math.cos(y * STEP_K + Math.sin(x * STEP_K + driftA) * 0.6 + 0.4) * 0.5 + 0.5;
  return { val, light };
}

export function drawBack(p, t, o) {
  const ph = t / meta.duration;
  const seed = o.seed ?? 1;
  const thick = o.mode !== "thin";

  for (let py = TOP; py < 0; py += 2) {
    const gy = ((py - TOP) >> 1) & 3;
    for (let px = -S; px < S; px += 2) {
      const gx = ((px + S) >> 1) & 3;
      const bayer = BAYER4[(gy << 2) | gx];
      const { val, light } = sampleCloud(px, py, ph, seed);

      if (thick) {
        let tone = 1;
        if (val > 0.68 && light > 0.54) tone = 4;
        else if (val > 0.52) tone = light > 0.42 ? 3 : 2;
        else if (val > 0.34) tone = bayer < 0.75 ? 1 : 2;
        else tone = bayer < 0.5 ? 1 : 0;
        const c = FOG[tone];
        p.blend(px, py, c, 0.94);
        p.blend(px + 1, py, c, 0.94);
        p.blend(px, py + 1, c, 0.94);
        p.blend(px + 1, py + 1, c, 0.94);
      } else {
        const edge = Math.min(px + S, S - 2 - px, py - TOP, -2 - py);
        const rim = clamp(1 - edge / 10);
        const mist = rim * 0.48 + val * 0.3;
        if (mist < 0.32 + bayer * 0.34) continue;
        const c = val > 0.6 ? FOG[4] : FOG[3];
        const a = rim > 0.35 ? 0.28 : 0.16;
        p.blend(px, py, c, a);
        p.blend(px + 1, py, c, a);
        p.blend(px, py + 1, c, a);
        p.blend(px + 1, py + 1, c, a);
      }
    }
  }
}

export function draw(p, t, o) {
  const ph = t / meta.duration;
  const seed = o.seed ?? 1;
  const thick = o.mode !== "thin";

  for (let py = TOP; py < 0; py += 2) {
    const gy = ((py - TOP) >> 1) & 3;
    for (let px = -S; px < S; px += 2) {
      const gx = ((px + S) >> 1) & 3;
      const bayer = BAYER4[(gy << 2) | gx];
      const { val, light } = sampleCloud(px, py, ph, seed);

      if (thick) {
        // Softer top-right chip pocket so any square tag stays legible; dense silver cloud crests elsewhere
        const inTag = px >= 10 && py <= -30;
        if (inTag || val < 0.52 + bayer * 0.34) continue;
        const c = val > 0.72 && light > 0.55 ? FOG[5] : val > 0.62 ? FOG[4] : FOG[3];
        const a = val > 0.68 ? 0.58 : 0.38;
        p.blend(px, py, c, a);
        p.blend(px + 1, py, c, a);
        p.blend(px, py + 1, c, a);
        p.blend(px + 1, py + 1, c, a);
      } else {
        // Owner / own-piece view: delicate perimeter wisps only so piece body (x -10..10, y -31..-11) stays 100% clear
        const edge = Math.min(px + S, S - 2 - px, py - TOP, -2 - py);
        if (edge > 2) continue;
        if (val < 0.38 + bayer * 0.45) continue;
        const c = val > 0.62 ? FOG[5] : FOG[4];
        p.dot(px, py, c, 0.72);
        p.dot(px + 1, py + 1, c, 0.55);
      }
    }
  }
}
