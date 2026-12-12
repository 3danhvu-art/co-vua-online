// Pet Board skin, a piece lands: a little pet walks into the square. Paw prints stamp in one after another in the
// free corners round the head-shaped piece, top left, top right, then the bottom pair together as it sits, each kicking a puff of dust,
// then wear away pad-first. Board-skin rules: one 40x40 square, opaque pixels only, 2 colours, 6 frames at 12 fps,
// under the piece. The square is x -20..19, y -40..-1.
import { hex } from "../../core/index.js";

export const meta = {
  name: "Pet move",
  desc: "Paw prints stamp into the corners of a square one after another as a pet piece walks in, then wear away.",
  tags: ["weirdchess", "skin", "pet", "move", "paw", "one-shot"],
  size: [40, 40],
  origin: [20, 40],
  duration: 0.5,
  loop: false,
  fps: 12,
  bg: "ground",
  options: {},
};

export const PAL = ["#3f6355", "#fff4d6"].map(hex);
const [INK, DUST] = PAL;

const PAW = [".o..o.", ".o..o.", "o.oo.o", "..oo..", ".oooo.", ".oooo."];
const PAD = ["", "", "..oo..", "..oo..", ".oooo.", ".oooo."];  // toes worn away first
const TOE = [".o..o.", ".o..o.", "o....o"];                   // first frame: toes touch down

// top-left, top-right, bottom-left, bottom-right; the frame each one lands on
const STEPS = [
  [-20, -40, 0],
  [14, -40, 1],
  [-20, -6, 2],
  [14, -6, 2],
];

// drawn at 2x, the pieces' own pixel size
function stamp(p, x, y, shape) {
  shape.forEach((row, j) => [...row].forEach((c, i) => c === "o" && p.px(x + i, y + j, INK)));
}

export function draw(p, t) {
  const f = Math.floor(t * 12 + 1e-6);
  if (f > 5) return;
  for (const [x, y, at] of STEPS) {
    const k = f - at;
    if (k < 0) continue;
    if (k === 0) {
      stamp(p, x, y, TOE);
      // dust kicked out sideways from the landing paw
      for (const [dx, dy] of [[-1, 5], [6, 5], [-1, 3], [6, 3], [2, 6], [3, 6]]) {
        const px = x + dx, py = y + dy;
        if (px >= -20 && px <= 19 && py <= -1) p.px(px, py, DUST);
      }
    } else if (k <= 2) stamp(p, x, y, PAW);
    else if (k === 3) stamp(p, x, y, PAD);
  }
}
